// فاز ۲۴ گام ۲ / کارت ۱۵ — API سند حسابداری: نمای یک سند (GET)، ویرایش کامل (PATCH)،
// حذف (DELETE).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (کارت ۱۵)
//
// تلهٔ ۷ / «مهم» ۱: همه‌جا findFirst با هر سه شرط (id + organizationId + bookSetId)،
// هرگز findUnique({where:{id}}) تنها — وگرنه با یک id حدس‌زده سند سازمان دیگر خوانده می‌شود.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { computeEntryTotals, validateEntryBalance } from '@/lib/accounting/journal/balance'
import type { JournalLineBalanceInput } from '@/lib/accounting/journal/types'
import { isDeletable, isEditable } from '@/lib/accounting/journal/status'
import {
  getBookSetFilter,
  jsonError,
  requireAdmin,
  requireBookSetId,
  requireOrgId,
  requireSession,
} from '@/lib/api-helpers'
import { journalEntryApiSchema } from '../validation'
import {
  ApiValidationError,
  checkLinesAgainstNature,
  serializeEntryAmounts,
  serializeLineAmounts,
  validateLineReferences,
} from '../shared'

async function findEntryDetail(id: string, organizationId: string, bookSetId: string) {
  return db.journalEntry.findFirst({
    where: { id, organizationId, bookSetId },
    include: {
      fiscalYear: { select: { id: true, title: true } },
      bookSet: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      reversalOf: { select: { id: true, number: true } },
      reversedBy: { select: { id: true, number: true, status: true } },
      lines: {
        orderBy: { lineNumber: 'asc' },
        include: {
          account: { select: { id: true, code: true, name: true, nature: true } },
          costCenter: { select: { id: true, code: true, name: true } },
          subsidiaries: {
            include: {
              subsidiaryType: { select: { id: true, key: true, name: true } },
              subsidiaryAccount: { select: { id: true, code: true, name: true } },
            },
          },
        },
      },
    },
  })
}

function serializeEntryDetail(entry: NonNullable<Awaited<ReturnType<typeof findEntryDetail>>>) {
  return {
    ...serializeEntryAmounts(entry),
    entryDate: entry.entryDate.toISOString(),
    finalizedAt: entry.finalizedAt ? entry.finalizedAt.toISOString() : null,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    lines: entry.lines.map((line) => ({
      ...serializeLineAmounts(line),
      createdAt: line.createdAt.toISOString(),
    })),
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const bookSetId = await getBookSetFilter(user)
  if (!bookSetId) return jsonError('سند پیدا نشد', 404)

  const { id } = await params
  const entry = await findEntryDetail(id, organizationId, bookSetId)
  if (!entry) return jsonError('سند پیدا نشد', 404)

  return NextResponse.json({ success: true, data: serializeEntryDetail(entry) })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const bookSetId = await requireBookSetId(user)
  if (!bookSetId) return jsonError('این سازمان هنوز هیچ دفتری ندارد', 409)

  const { id } = await params
  const existing = await db.journalEntry.findFirst({ where: { id, organizationId, bookSetId } })
  if (!existing) return jsonError('سند پیدا نشد', 404)

  // ت۲۹/ت۲۳: سند قطعی‌شده هیچ update مستقیمی نمی‌پذیرد — فقط سند اصلاحی.
  if (!isEditable(existing.status)) {
    return jsonError('سند قطعی‌شده قابل ویرایش نیست — از «سند اصلاحی» استفاده کنید', 409)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = journalEntryApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // fiscalYearId قابل تغییر است (ویرایش «کامل» header) ولی باید همچنان متعلق به همین
  // دفتر و باز باشد — bookSetId خودِ سند ثابت می‌ماند (ساختاری، نه بخشی از بدنهٔ ویرایش).
  const fiscalYear = await db.fiscalYear.findFirst({ where: { id: data.fiscalYearId, organizationId, bookSetId } })
  if (!fiscalYear) return jsonError('دورهٔ مالی نامعتبر است یا متعلق به این دفتر نیست', 422)
  if (fiscalYear.status !== 'OPEN') return jsonError('این دورهٔ مالی بسته است', 422)

  try {
    const entry = await db.$transaction(async (tx) => {
      const refCheck = await validateLineReferences(tx, organizationId, data.lines)
      if (!refCheck.ok) throw new ApiValidationError(refCheck.message, 422)

      const balanceInputs: JournalLineBalanceInput[] = data.lines.map((line) => ({ debit: line.debit, credit: line.credit }))
      const balanceCheck = validateEntryBalance(balanceInputs)
      if (!balanceCheck.ok) throw new ApiValidationError(balanceCheck.message, 422)
      const totals = computeEntryTotals(balanceInputs)

      // excludeEntryId: ردیف‌های قدیمی همین سند از «مانده‌ی موجود» کنار گذاشته می‌شوند
      // (چون با ردیف‌های تازه جایگزین می‌شوند)، نه دوبار شمرده می‌شوند.
      const natureCheck = await checkLinesAgainstNature(
        tx,
        organizationId,
        bookSetId,
        data.lines.map((line) => ({ accountId: line.accountId, debit: line.debit, credit: line.credit })),
        refCheck.accountsById,
        existing.id,
      )
      if (natureCheck.blocked) throw new ApiValidationError(natureCheck.message, 422)

      // جایگزینی کامل ردیف‌ها: قدیمی‌ها حذف (cascade تفصیلی‌ها را هم پاک می‌کند)، تازه‌ها ساخته می‌شوند.
      await tx.journalLine.deleteMany({ where: { journalEntryId: existing.id } })

      await tx.journalEntry.update({
        where: { id: existing.id },
        data: {
          fiscalYearId: fiscalYear.id,
          referenceNumber: data.referenceNumber ?? null,
          entryDate: new Date(data.entryDate),
          description: data.description,
          totalDebit: totals.totalDebit,
          totalCredit: totals.totalCredit,
          lines: {
            create: data.lines.map((line, index) => ({
              organizationId,
              bookSetId,
              lineNumber: index + 1,
              accountId: line.accountId,
              costCenterId: line.costCenterId ?? null,
              debit: line.debit,
              credit: line.credit,
              description: line.description ?? null,
              subsidiaries: {
                create: line.subsidiaries.map((s) => ({
                  subsidiaryTypeId: s.subsidiaryTypeId,
                  subsidiaryAccountId: s.subsidiaryAccountId,
                })),
              },
            })),
          },
        },
      })

      return findEntryDetail(existing.id, organizationId, bookSetId)
    })

    if (!entry) throw new Error('سند بعد از ویرایش پیدا نشد — نباید رخ دهد')
    return NextResponse.json({ success: true, data: serializeEntryDetail(entry) })
  } catch (error: any) {
    if (error instanceof ApiValidationError) return jsonError(error.message, error.status)
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target) ? error.meta.target.join(',') : String(error.meta?.target ?? '')
      if (target.includes('referenceNumber')) {
        return jsonError('این شمارهٔ عطف قبلاً برای این دفتر و دوره ثبت شده است', 409)
      }
      return jsonError('برخورد یکتایی هنگام ویرایش سند — دوباره تلاش کنید', 409)
    }
    throw error
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const bookSetId = await requireBookSetId(user)
  if (!bookSetId) return jsonError('این سازمان هنوز هیچ دفتری ندارد', 409)

  const { id } = await params
  const existing = await db.journalEntry.findFirst({ where: { id, organizationId, bookSetId } })
  if (!existing) return jsonError('سند پیدا نشد', 404)

  // ت۳۰: فقط DRAFT حذف واقعی می‌شود — از REVIEWED به بعد ۴۰۹.
  if (!isDeletable(existing.status)) {
    return jsonError('فقط سند پیش‌نویس قابل حذف است', 409)
  }

  await db.journalEntry.delete({ where: { id: existing.id } })
  return NextResponse.json({ success: true, data: { id: existing.id } })
}
