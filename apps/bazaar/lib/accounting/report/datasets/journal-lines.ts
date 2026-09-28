// فاز ۲۴ گام ۳ / کارت ۲۶ — dataset «ردیف‌های سند»: تجمیع debit/credit به‌ازای حساب،
// برای بازهٔ گزارش و مانده‌ی ابتدای دوره (ت۳۵، ت۳۸، ت۴۰).
// spec: docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۵ بند «build» ۴، ت۳۸، ت۴۰)
//
// ت۴۰: 🔴 هیچ where دستی از بیرون نمی‌آید — scopeWhere(scope) همیشه اولین چیزی است که
// در where هر کوئری groupBy این فایل روی JournalLine spread می‌شود. JournalLine سازمان و
// دفتر را دنرمالیزه شده روی خودش دارد (packages/core/database/prisma/bazaar/schema.prisma:۱۷۳۹-۱۷۴۰)
// پس مرز تنانت بدون هیچ join به JournalEntry تضمین می‌شود؛ join به JournalEntry فقط
// برای status و entryDate لازم است.
//
// ت۳۸: مانده‌ی ابتدای دوره «همهٔ ردیف‌های قطعاً پیش از dateFrom، همان (organizationId,
// bookSetId)، همهٔ سال‌های مالی» است — نه سند افتتاحیهٔ یک سال مالی خاص، که هنوز وجود
// ندارد (گام ۸). این فرمول همان‌طور درست می‌ماند وقتی آن سند اضافه شود، چون آن سند هم
// فقط یکی از ردیف‌های پیش از dateFrom می‌شود.
import type { $Enums } from '@prisma/bazaar-client'

import { db } from '@/lib/db'

import { scopeWhere, type ReportScope } from '../scope'
import type { RawAggregateRow } from '../types'

export interface JournalLinesDatasetParams {
  /** 'YYYY-MM-DD' — هرگز از toISOString() نیامده (تلهٔ تاریخ ژوروسی، +۰۳:۳۰ تهران). */
  dateFrom: string
  dateTo: string
  statuses: $Enums.JournalEntryStatus[]
  costCenterId?: string | null
}

/**
 * اعتبارسنجی/تبدیل params خام runner به شکل تایپ‌شدهٔ این dataset. با throw به‌جای type
 * predicate — یک اینترفیس با فیلدهای مشخص همیشه با Record<string, unknown> به شکلی
 * که TS بخواهد predicate بپذیرد جور در نمی‌آید؛ throw صریح‌تر است و همان‌قدر امن.
 */
function toDatasetParams(params: Record<string, unknown>): JournalLinesDatasetParams {
  if (typeof params.dateFrom !== 'string' || typeof params.dateTo !== 'string') {
    throw new Error('پارامترهای dataset «ردیف‌های سند» نامعتبرند — dateFrom/dateTo الزامی‌اند')
  }
  if (!Array.isArray(params.statuses) || !params.statuses.every((s) => typeof s === 'string')) {
    throw new Error('پارامترهای dataset «ردیف‌های سند» نامعتبرند — statuses باید آرایه‌ای از رشته باشد')
  }
  return {
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    statuses: params.statuses as $Enums.JournalEntryStatus[],
    costCenterId: typeof params.costCenterId === 'string' ? params.costCenterId : null,
  }
}

/**
 * دو groupBy روی JournalLine (بازه + ابتدای دوره) به‌علاوهٔ ردیف‌های Account لازم برای
 * کد/نام/سطح/ماهیت/parentId — کل درخت حساب سازمان را می‌خواند، نه فقط حساب‌های
 * لمس‌شده، چون rollup.ts برای بالارفتن از زنجیرهٔ parentId به دادهٔ حساب‌های بی‌حرکت
 * (مثلاً یک گروه/کل بی‌ثبت) هم نیاز دارد. تعداد حساب سازمان چندصدتایی است (فیکسچر
 * ۳۶۵‌تایی)، پس این یک کوئری ارزان است، نه N+1.
 */
export async function journalLinesDataset(scope: ReportScope, rawParams: Record<string, unknown>): Promise<RawAggregateRow[]> {
  const params = toDatasetParams(rawParams)

  const dateFrom = new Date(params.dateFrom)
  const dateTo = new Date(params.dateTo)
  const costCenterFilter = params.costCenterId ? { costCenterId: params.costCenterId } : {}

  const accounts = await db.account.findMany({
    where: { organizationId: scope.organizationId },
    select: { id: true, code: true, name: true, level: true, nature: true, parentId: true },
  })

  const [turnoverGroups, openingGroups] = await Promise.all([
    db.journalLine.groupBy({
      by: ['accountId'],
      where: {
        ...scopeWhere(scope),
        ...costCenterFilter,
        journalEntry: { status: { in: params.statuses }, entryDate: { gte: dateFrom, lte: dateTo } },
      },
      _sum: { debit: true, credit: true },
    }),
    db.journalLine.groupBy({
      by: ['accountId'],
      where: {
        ...scopeWhere(scope),
        ...costCenterFilter,
        journalEntry: { status: { in: params.statuses }, entryDate: { lt: dateFrom } },
      },
      _sum: { debit: true, credit: true },
    }),
  ])

  const turnoverByAccount = new Map(turnoverGroups.map((g) => [g.accountId, g._sum]))
  const openingByAccount = new Map(openingGroups.map((g) => [g.accountId, g._sum]))

  return accounts.map(
    (account): RawAggregateRow => ({
      accountId: account.id,
      code: account.code,
      name: account.name,
      level: account.level,
      parentId: account.parentId,
      nature: account.nature,
      openingDebit: openingByAccount.get(account.id)?.debit ?? BigInt(0),
      openingCredit: openingByAccount.get(account.id)?.credit ?? BigInt(0),
      turnoverDebit: turnoverByAccount.get(account.id)?.debit ?? BigInt(0),
      turnoverCredit: turnoverByAccount.get(account.id)?.credit ?? BigInt(0),
    }),
  )
}
