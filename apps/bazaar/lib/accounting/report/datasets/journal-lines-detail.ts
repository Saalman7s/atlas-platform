// فاز ۲۴ گام ۳ / کارت ۳۲ — dataset «جزئیات ردیف سند»: ردیف‌به‌ردیف برای دفتر روزنامه.
// spec: docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۴۸، ت۵۰، ت۴۰)
//
// ت۵۰: این dataset خطی است (line-level) و می‌تواند میلیون‌ها ردیف برگرداند. definition
// باید maxRows اعلام کند؛ runner آن را پس از fetch اعمال می‌کند. علاوه بر آن، اینجا یک
// سقف DB-level نیز هست تا درصورت بار سنگین، کوئری قبل از materialization قطع شود.
//
// ت۴۰: 🔴 scope تنها راه رسیدن به تنانت است — scopeWhere(scope) اولین چیزی است که
// در where این کوئری spread می‌شود. JournalLine سازمان و دفتر را denormalize کرده
// دارد (schema:۱۷۳۴)، پس مرز تنانت بدون join به JournalEntry تضمین است.
//
// ⚠️ انتقال به RawAggregateRow: هر ردیف سند به یک «حساب» مجازی با accountId یکتا
// (line.id) نگاشته می‌شود. از آنجا که parentId = null است و level = TAFSILI، تابع
// rollupToLevel هیچ تجمیعی انجام نمی‌دهد — هر ردیف جداگانه باقی می‌ماند.
//
// کارت ۳۶ (Finding ۲، بسته‌شده): code/name اینجا واقعاً کد/نام «حساب» هستند (نه یک
// ترکیب اضطراری) — شمارهٔ سند، تاریخ و شرح در RawAggregateRow.line حمل می‌شوند، شکلی
// که این کارت به types.ts اضافه کرد. هیچ فیلدی دیگر overload نمی‌شود.
import type { $Enums } from '@prisma/bazaar-client'

import { db } from '@/lib/db'
import { toJalali } from '@atlas/persian-date'

import { scopeWhere, type ReportScope } from '../scope'
import type { RawAggregateRow } from '../types'

/** سقف اضافی در سطح DB — مانع از materializing میلیون‌ها ردیف قبل از trim در runner. */
const DB_SAFETY_CAP = 12000

export interface JournalLinesDetailDatasetParams {
  /** 'YYYY-MM-DD' — هرگز از toISOString() نیامده (تلهٔ تاریخ ژوروسی، +۰۳:۳۰ تهران). */
  dateFrom: string
  dateTo: string
  statuses: $Enums.JournalEntryStatus[]
  costCenterId?: string | null
}

/**
 * اعتبارسنجی/تبدیل params خام runner به شکل تایپ‌شدهٔ این dataset.
 */
function toDatasetParams(params: Record<string, unknown>): JournalLinesDetailDatasetParams {
  if (typeof params.dateFrom !== 'string' || typeof params.dateTo !== 'string') {
    throw new Error('پارامترهای dataset «جزئیات ردیف» نامعتبرند — dateFrom/dateTo الزامی‌اند')
  }
  if (!Array.isArray(params.statuses) || !params.statuses.every((s) => typeof s === 'string')) {
    throw new Error('پارامترهای dataset «جزئیات ردیف» نامعتبرند — statuses باید آرایه‌ای از رشته باشد')
  }
  return {
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    statuses: params.statuses as $Enums.JournalEntryStatus[],
    costCenterId: typeof params.costCenterId === 'string' ? params.costCenterId : null,
  }
}

/**
 * ردیف‌های سند به‌ترتیب تاریخ ← شمارهٔ سند ← شمارهٔ ردیف (tuple یکتا ← مانده
 * تجمعی deterministic). یکی به‌ازای هر JournalLine، با join به JournalEntry و Account.
 *
 * ت۴۰: scopeWhere(scope) اولین filter است. هیچ where دلخواه از بیرون نمی‌آید.
 */
export async function journalLinesDetailDataset(
  scope: ReportScope,
  rawParams: Record<string, unknown>,
): Promise<RawAggregateRow[]> {
  const params = toDatasetParams(rawParams)

  const dateFrom = new Date(params.dateFrom)
  const dateTo = new Date(params.dateTo)
  const costCenterFilter = params.costCenterId ? { costCenterId: params.costCenterId } : {}

  const lines = await db.journalLine.findMany({
    where: {
      ...scopeWhere(scope),
      ...costCenterFilter,
      journalEntry: {
        status: { in: params.statuses },
        entryDate: { gte: dateFrom, lte: dateTo },
      },
    },
    select: {
      id: true,
      debit: true,
      credit: true,
      journalEntry: {
        select: {
          number: true,
          entryDate: true,
          description: true,
        },
      },
      account: {
        select: {
          code: true,
          name: true,
          level: true,
          nature: true,
          parentId: true,
        },
      },
    },
    orderBy: [
      { journalEntry: { entryDate: 'asc' } },
      { journalEntry: { number: 'asc' } },
      { lineNumber: 'asc' },
    ],
    take: DB_SAFETY_CAP,
  })

  // هر ردیف به یک «حساب مجازی» با accountId = line.id نگاشته می‌شود.
  // parentId = null → rollupToLevel نمی‌تواند بالا برود → هر ردیف جداگانه می‌ماند.
  // code/name اینجا کد/نام واقعی «حساب» می‌مانند؛ شمارهٔ سند/تاریخ/شرح در line حمل
  // می‌شوند (کارت ۳۶) — هیچ فیلدی دیگر دو معنا نمی‌گیرد.
  return lines.map(
    (line): RawAggregateRow => ({
      accountId: line.id,
      code: line.account.code,
      name: line.account.name,
      level: 'TAFSILI',
      parentId: null,
      nature: line.account.nature,
      openingDebit: BigInt(0),
      openingCredit: BigInt(0),
      turnoverDebit: line.debit,
      turnoverCredit: line.credit,
      line: {
        documentNumber: line.journalEntry.number,
        entryDate: line.journalEntry.entryDate,
        description: line.journalEntry.description ?? '',
      },
    }),
  )
}
