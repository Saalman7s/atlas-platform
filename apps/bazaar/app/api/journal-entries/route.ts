// فاز ۲۴ گام ۲ / کارت ۱۵ — API سند حسابداری: فهرست (GET) و ثبت تراکنشی (POST).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (کارت ۱۵)
//
// Source: apps/bazaar/app/api/fiscal-years/route.ts (الگوی requireSession → requireOrgId
// → getBookSetFilter/requireBookSetId → zod → P2002 → پیام فارسی، ت۷) و
// apps/bazaar/app/api/accounts/default-chart/route.ts (تراکنش چندجدولی زنده در این اپ).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { computeEntryTotals, validateEntryBalance } from '@/lib/accounting/journal/balance'
import type { JournalLineBalanceInput } from '@/lib/accounting/journal/types'
import {
  getBookSetFilter,
  jsonError,
  requireAdmin,
  requireBookSetId,
  requireOrgId,
  requireSession,
} from '@/lib/api-helpers'
import { journalEntryApiSchema } from './validation'
import {
  ApiValidationError,
  checkLinesAgainstNature,
  generateEntryNumber,
  serializeEntryAmounts,
  serializeLineAmounts,
  validateLineReferences,
} from './shared'

const VALID_STATUSES = new Set(['DRAFT', 'REVIEWED', 'APPROVED', 'FINALIZED'])

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // «مهم» ۱ کارت ۱۵ / تلهٔ ۷: فهرست همیشه هم organizationId هم bookSetId می‌گذارد.
  const bookSetId = await getBookSetFilter(user)
  if (!bookSetId) {
    return NextResponse.json({ success: true, data: { items: [] } })
  }

  const { searchParams } = req.nextUrl
  const status = searchParams.get('status')
  const fiscalYearId = searchParams.get('fiscalYearId')
  const dateFrom = searchParams.get('dateFrom')
  const dateTo = searchParams.get('dateTo')
  const q = searchParams.get('q')?.trim()

  const where: Record<string, unknown> = { organizationId, bookSetId }
  if (status && VALID_STATUSES.has(status)) where.status = status
  if (fiscalYearId) where.fiscalYearId = fiscalYearId
  if (dateFrom || dateTo) {
    const entryDate: Record<string, Date> = {}
    if (dateFrom) entryDate.gte = new Date(dateFrom)
    if (dateTo) entryDate.lte = new Date(dateTo)
    where.entryDate = entryDate
  }
  if (q) {
    where.OR = [
      { description: { contains: q, mode: 'insensitive' } },
      { number: { contains: q, mode: 'insensitive' } },
      { referenceNumber: { contains: q, mode: 'insensitive' } },
    ]
  }

  const items = await db.journalEntry.findMany({
    where,
    orderBy: [{ entryDate: 'desc' }, { number: 'desc' }],
    select: {
      id: true,
      number: true,
      referenceNumber: true,
      entryDate: true,
      description: true,
      status: true,
      totalDebit: true,
      totalCredit: true,
      sourceModule: true,
      reversalOfId: true,
      finalizedAt: true,
      createdAt: true,
      fiscalYear: { select: { id: true, title: true } },
    },
  })

  const data = items.map((item) => ({
    ...serializeEntryAmounts(item),
    entryDate: item.entryDate.toISOString(),
    finalizedAt: item.finalizedAt ? item.finalizedAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
  }))

  return NextResponse.json({ success: true, data: { items: data } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  // «مهم» ۱ + ۲: مرز تنانت/دفتر همیشه از سشن، هرگز از بدنهٔ درخواست (ت۳ + ت۲۵).
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const bookSetId = await requireBookSetId(user)
  if (!bookSetId) return jsonError('این سازمان هنوز هیچ دفتری ندارد — ابتدا یک دفتر بسازید', 409)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = journalEntryApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // «مهم» ۸: سند فقط در یک FiscalYear باز می‌افتد — «باز» یعنی status=OPEN خوانده
  // می‌شود، هیچ منطق بستن/بازگشایی این‌جا نوشته نمی‌شود (ت۱۰).
  const fiscalYear = await db.fiscalYear.findFirst({
    where: { id: data.fiscalYearId, organizationId, bookSetId },
  })
  if (!fiscalYear) return jsonError('دورهٔ مالی نامعتبر است یا متعلق به این دفتر نیست', 422)
  if (fiscalYear.status !== 'OPEN') return jsonError('این دورهٔ مالی بسته است — سند تازه نمی‌توان در آن ثبت کرد', 422)

  try {
    const result = await db.$transaction(async (tx) => {
      const refCheck = await validateLineReferences(tx, organizationId, data.lines)
      if (!refCheck.ok) throw new ApiValidationError(refCheck.message, 422)

      // «مهم» ۴: جمع‌ها از ردیف‌ها بازمحاسبه می‌شوند، هرگز از بدنهٔ درخواست خوانده نمی‌شوند.
      const balanceInputs: JournalLineBalanceInput[] = data.lines.map((line) => ({ debit: line.debit, credit: line.credit }))
      const balanceCheck = validateEntryBalance(balanceInputs)
      if (!balanceCheck.ok) throw new ApiValidationError(balanceCheck.message, 422)
      const totals = computeEntryTotals(balanceInputs)

      // «مهم» ۶: کنترل ماهیت روی مانده‌ی بعد از این سند، برای هر حساب لمس‌شده.
      const natureCheck = await checkLinesAgainstNature(
        tx,
        organizationId,
        bookSetId,
        data.lines.map((line) => ({ accountId: line.accountId, debit: line.debit, credit: line.credit })),
        refCheck.accountsById,
      )
      if (natureCheck.blocked) throw new ApiValidationError(natureCheck.message, 422)

      const number = await generateEntryNumber(tx, bookSetId, fiscalYear.id)

      const entry = await tx.journalEntry.create({
        data: {
          organizationId,
          bookSetId,
          fiscalYearId: fiscalYear.id,
          number,
          referenceNumber: data.referenceNumber ?? null,
          entryDate: new Date(data.entryDate),
          description: data.description,
          totalDebit: totals.totalDebit,
          totalCredit: totals.totalCredit,
          // «مهم» ۷ / ت۲۲: قاعدهٔ ۴ — همیشه و فقط MANUAL، هرگز از بدنهٔ درخواست.
          sourceModule: 'MANUAL',
          sourceRefId: null,
          postingRuleKey: null,
          createdById: user.id,
          lines: {
            create: data.lines.map((line, index) => ({
              // «مهم» ۲ / ت۲۵: organizationId و bookSetId از header کپی می‌شوند.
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
        include: {
          lines: { orderBy: { lineNumber: 'asc' }, include: { subsidiaries: true } },
        },
      })

      return { entry, warnings: natureCheck.warnings }
    })

    return NextResponse.json(
      {
        success: true,
        data: {
          ...serializeEntryAmounts(result.entry),
          entryDate: result.entry.entryDate.toISOString(),
          finalizedAt: result.entry.finalizedAt ? result.entry.finalizedAt.toISOString() : null,
          createdAt: result.entry.createdAt.toISOString(),
          updatedAt: result.entry.updatedAt.toISOString(),
          lines: result.entry.lines.map((line) => ({
            ...serializeLineAmounts(line),
            createdAt: line.createdAt.toISOString(),
          })),
        },
        warnings: result.warnings,
      },
      { status: 201 },
    )
  } catch (error: any) {
    if (error instanceof ApiValidationError) return jsonError(error.message, error.status)
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target) ? error.meta.target.join(',') : String(error.meta?.target ?? '')
      if (target.includes('referenceNumber')) {
        return jsonError('این شمارهٔ عطف قبلاً برای این دفتر و دوره ثبت شده است', 409)
      }
      return jsonError('برخورد یکتایی هنگام ثبت سند — دوباره تلاش کنید', 409)
    }
    throw error
  }
}
