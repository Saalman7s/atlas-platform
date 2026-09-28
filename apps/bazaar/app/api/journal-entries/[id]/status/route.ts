// فاز ۲۴ گام ۲ / کارت ۱۵ — گذار وضعیت سند حسابداری (ت۲۹).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (کارت ۱۵)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { canTransition } from '@/lib/accounting/journal/status'
import { getBookSetFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { journalEntryStatusSchema } from '../../validation'
import { ApiValidationError, checkLinesAgainstNature, serializeEntryAmounts } from '../../shared'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // «مهم» ۱: مرز دفتر — همیشه از دفتر فعال، نه از بدنهٔ درخواست.
  const bookSetId = await getBookSetFilter(user)
  if (!bookSetId) return jsonError('سند پیدا نشد', 404)

  const { id } = await params

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = journalEntryStatusSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const { to } = parsed.data

  try {
    const entry = await db.$transaction(async (tx) => {
      const existing = await tx.journalEntry.findFirst({
        where: { id, organizationId, bookSetId },
        include: { lines: { include: { account: { select: { id: true, code: true, name: true, nature: true } } } } },
      })
      if (!existing) throw new ApiValidationError('سند پیدا نشد', 404)

      if (!canTransition(existing.status, to)) {
        throw new ApiValidationError(`گذار از «${existing.status}» به «${to}» مجاز نیست`, 409)
      }

      // «مهم» ۶: کنترل ماهیت دوباره در گذار به FINALIZED اعمال می‌شود — ماهیت حساب یا
      // مانده‌اش می‌تواند بین ثبت DRAFT و قطعی‌شدن عوض شده باشد.
      if (to === 'FINALIZED') {
        const accountsById = new Map(existing.lines.map((line) => [line.accountId, line.account]))
        const natureCheck = await checkLinesAgainstNature(
          tx,
          organizationId,
          bookSetId,
          existing.lines.map((line) => ({ accountId: line.accountId, debit: line.debit, credit: line.credit })),
          accountsById,
          existing.id,
        )
        if (natureCheck.blocked) throw new ApiValidationError(natureCheck.message, 422)
      }

      return tx.journalEntry.update({
        where: { id: existing.id },
        data: { status: to, finalizedAt: to === 'FINALIZED' ? new Date() : existing.finalizedAt },
      })
    })

    return NextResponse.json({
      success: true,
      data: {
        ...serializeEntryAmounts(entry),
        entryDate: entry.entryDate.toISOString(),
        finalizedAt: entry.finalizedAt ? entry.finalizedAt.toISOString() : null,
        createdAt: entry.createdAt.toISOString(),
        updatedAt: entry.updatedAt.toISOString(),
      },
    })
  } catch (error: any) {
    if (error instanceof ApiValidationError) return jsonError(error.message, error.status)
    throw error
  }
}
