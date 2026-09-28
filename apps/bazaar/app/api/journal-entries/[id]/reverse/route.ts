// فاز ۲۴ گام ۲ / کارت ۱۵ — ساخت سند اصلاحی (ت۲۳، قاعدهٔ ۲ بخش ۴).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (کارت ۱۵)
//
// شکل ردیف‌ها از buildReversalLines کارت ۱۳ می‌آید (apps/bazaar/lib/accounting/journal/reversal.ts)
// — این فایل فقط دادهٔ دیتابیس را به آن شکل تبدیل می‌کند و نتیجه را با id تازه می‌نویسد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { computeEntryTotals } from '@/lib/accounting/journal/balance'
import { buildReversalLines } from '@/lib/accounting/journal/reversal'
import type { JournalLineForReversal } from '@/lib/accounting/journal/types'
import { jsonError, requireAdmin, requireBookSetId, requireOrgId, requireSession } from '@/lib/api-helpers'
import { journalEntryReverseSchema } from '../../validation'
import { ApiValidationError, generateEntryNumber, serializeEntryAmounts, serializeLineAmounts } from '../../shared'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const bookSetId = await requireBookSetId(user)
  if (!bookSetId) return jsonError('این سازمان هنوز هیچ دفتری ندارد', 409)

  const { id } = await params

  let body: unknown = {}
  const rawBody = await req.text()
  if (rawBody) {
    try {
      body = JSON.parse(rawBody)
    } catch {
      return jsonError('بدنهٔ درخواست نامعتبر است', 400)
    }
  }

  const parsed = journalEntryReverseSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const override = parsed.data

  try {
    const created = await db.$transaction(async (tx) => {
      const original = await tx.journalEntry.findFirst({
        where: { id, organizationId, bookSetId },
        include: {
          lines: { orderBy: { lineNumber: 'asc' }, include: { subsidiaries: true } },
        },
      })
      if (!original) throw new ApiValidationError('سند پیدا نشد', 404)

      // قاعدهٔ ۲ بخش ۴: «سند قطعی‌شده فقط با سند اصلاحی برمی‌گردد» — پس سند اصلاحی هم
      // فقط برای سند قطعی‌شده معنا دارد؛ سند DRAFT/REVIEWED/APPROVED مستقیماً ویرایش
      // یا حذف می‌شود (این محکم‌تر از متن صریح کارت است، ولی از همان قاعده مشتق می‌شود).
      if (original.status !== 'FINALIZED') {
        throw new ApiValidationError('فقط سند قطعی‌شده را می‌توان اصلاح (reverse) کرد', 409)
      }

      const fiscalYear = await tx.fiscalYear.findFirst({ where: { id: original.fiscalYearId, organizationId, bookSetId } })
      if (!fiscalYear || fiscalYear.status !== 'OPEN') {
        throw new ApiValidationError('دورهٔ مالی سند اصلی دیگر باز نیست — امکان ساخت سند اصلاحی در آن وجود ندارد', 409)
      }

      const reversalInputLines: JournalLineForReversal[] = original.lines.map((line) => ({
        accountId: line.accountId,
        costCenterId: line.costCenterId,
        debit: line.debit,
        credit: line.credit,
        description: line.description,
        currencyCode: line.currencyCode,
        exchangeRate: line.exchangeRate === null ? null : line.exchangeRate.toString(),
        foreignAmount: line.foreignAmount === null ? null : line.foreignAmount.toString(),
        subsidiaries: line.subsidiaries.map((s) => ({
          subsidiaryTypeId: s.subsidiaryTypeId,
          subsidiaryAccountId: s.subsidiaryAccountId,
        })),
      }))
      const reversalLines = buildReversalLines(reversalInputLines)
      const totals = computeEntryTotals(reversalLines)

      const number = await generateEntryNumber(tx, bookSetId, fiscalYear.id)

      return tx.journalEntry.create({
        data: {
          organizationId,
          bookSetId,
          fiscalYearId: fiscalYear.id,
          number,
          referenceNumber: override.referenceNumber ?? null,
          entryDate: override.entryDate ? new Date(override.entryDate) : new Date(),
          description: override.description ?? `سند اصلاحی سند شمارهٔ ${original.number}`,
          status: 'DRAFT',
          totalDebit: totals.totalDebit,
          totalCredit: totals.totalCredit,
          sourceModule: 'MANUAL',
          sourceRefId: null,
          postingRuleKey: null,
          reversalOfId: original.id,
          createdById: user.id,
          lines: {
            create: reversalLines.map((line) => ({
              organizationId,
              bookSetId,
              lineNumber: line.lineNumber,
              accountId: line.accountId,
              costCenterId: line.costCenterId,
              debit: line.debit,
              credit: line.credit,
              description: line.description,
              currencyCode: line.currencyCode,
              // ت۲۱: گام ۲ منطق تسعیر ندارد، ولی مقدار موجود ردیف اصلی عیناً منتقل می‌شود.
              exchangeRate: line.exchangeRate === null ? null : line.exchangeRate,
              foreignAmount: line.foreignAmount === null ? null : line.foreignAmount,
              subsidiaries: {
                create: line.subsidiaries.map((s) => ({
                  subsidiaryTypeId: s.subsidiaryTypeId,
                  subsidiaryAccountId: s.subsidiaryAccountId,
                })),
              },
            })),
          },
        },
        include: { lines: { orderBy: { lineNumber: 'asc' }, include: { subsidiaries: true } } },
      })
    })

    return NextResponse.json(
      {
        success: true,
        data: {
          ...serializeEntryAmounts(created),
          entryDate: created.entryDate.toISOString(),
          finalizedAt: created.finalizedAt ? created.finalizedAt.toISOString() : null,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
          lines: created.lines.map((line) => ({
            ...serializeLineAmounts(line),
            createdAt: line.createdAt.toISOString(),
          })),
        },
      },
      { status: 201 },
    )
  } catch (error: any) {
    if (error instanceof ApiValidationError) return jsonError(error.message, error.status)
    throw error
  }
}
