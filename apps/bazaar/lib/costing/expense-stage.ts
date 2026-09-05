// فاز ۱۷ گام ۳ (اصلاح ۱۴۰۵/۰۶/۱۵، تصمیم سعید): دو بُعد مستقل دستهٔ هزینه.
//
//   • نوع   (سلسله‌مراتبی، `ExpenseCategory.parentId`) — هزینه *چیست*
//   • مرحله (تخت، `ExpenseCategory.stage`)            — *کجای فرایند* رخ داده
//
// چرا قاطی‌کردنشان غلط بود: «حمل و نقل» هم در خرید هست هم در فروش، ولی رفتار
// حسابداری‌شان **متضاد** است — حمل ورودی `PRODUCT_COST` است و وارد بهای تمام‌شده
// می‌شود، حمل فروش `PERIOD_COST` است و مستقیم از سود دوره کم می‌شود (تصمیم ۳ سند).
// پس «حمل و نقل» دستهٔ **مادر** است و «حمل ورودی»/«حمل خروجی» فرزندانش با مرحلهٔ متفاوت.

import type { $Enums } from '@prisma/bazaar-client'

export type ExpenseStage = $Enums.ExpenseStage
export type ExpenseKind = $Enums.ExpenseKind

/**
 * 🔴 تنها جایی که `kind` تعیین می‌شود. `kind` یک **تابع محضِ** `stage` است، نه یک فیلد
 * مستقل — و در دیتابیس هم با CHECK constraint تضمین شده
 * (`ExpenseCategory_kind_matches_stage_check`).
 *
 * با دو فیلد مستقل، روزی کسی «حمل خروجی» را `PRODUCT_COST` می‌گذارد و بهای تمام‌شده
 * بی‌صدا غلط می‌شود. در UI فقط `stage` پرسیده می‌شود.
 */
export function expenseKindForStage(stage: ExpenseStage): ExpenseKind {
  switch (stage) {
    case 'PURCHASE':
    case 'PRODUCTION':
    case 'PACKAGING':
      return 'PRODUCT_COST'
    case 'SALES':
    case 'OVERHEAD':
      return 'PERIOD_COST'
  }
}

export const EXPENSE_STAGE_LABELS: Record<ExpenseStage, string> = {
  PURCHASE: 'خرید',
  PRODUCTION: 'تولید و فرآوری',
  PACKAGING: 'بسته‌بندی',
  SALES: 'فروش',
  OVERHEAD: 'سربار دوره',
}

export const EXPENSE_STAGE_VALUES = [
  'PURCHASE',
  'PRODUCTION',
  'PACKAGING',
  'SALES',
  'OVERHEAD',
] as const satisfies readonly ExpenseStage[]

/**
 * مرحله‌هایی که وارد بهای تمام‌شده می‌شوند — یعنی آن‌هایی که می‌توانند «ردیف هزینهٔ روی
 * سند» باشند. `SALES` و `OVERHEAD` عمداً نیستند: هزینهٔ حمل فروش یا اجارهٔ انبار روی
 * فاکتور خرید نوشته نمی‌شود، مسیر «سند هزینهٔ مستقل» را دارد.
 */
export const PRODUCT_COST_STAGES = ['PURCHASE', 'PRODUCTION', 'PACKAGING'] as const

/**
 * مرحلهٔ پیش‌فرضِ ردیف‌های هزینهٔ هر نوع سند — همان جدول بخش الف تسک، ولی حالا به‌جای
 * فهرست هاردکدِ نام‌ها، از `stage` فیلتر می‌شود. تمیزتر: سازمانی که دستهٔ دلخواه
 * «هزینهٔ سلفون‌کشی» با مرحلهٔ PACKAGING بسازد، خودبه‌خود در فرم بسته‌بندی پیشنهاد می‌شود
 * بدون آنکه کسی فهرست کد را به‌روز کند.
 */
export const DEFAULT_STAGE_FOR_SOURCE = {
  PURCHASE_INVOICE: 'PURCHASE',
  PRODUCTION_ORDER: 'PRODUCTION',
} as const satisfies Record<string, ExpenseStage>

/**
 * مجموعهٔ پیش‌فرض دسته‌های هزینه برای یک سازمان تازه.
 *
 * `parent` نام دستهٔ مادر است (اگر داشته باشد) — پاسخ مستقیم سؤال اول سعید: «حمل و نقل»
 * یک بار به‌عنوان مادر تعریف می‌شود و فرزندانش در مرحله‌های مختلف می‌نشینند.
 */
export interface DefaultExpenseCategory {
  name: string
  stage: ExpenseStage
  parent?: string
}

export const DEFAULT_EXPENSE_CATEGORIES: readonly DefaultExpenseCategory[] = [
  // دستهٔ مادرِ مشترک — خودش هیچ سندی نمی‌گیرد، فقط گروه‌بندی می‌کند.
  // مرحله‌اش PURCHASE است چون باید یک مقدار داشته باشد؛ آنچه معنا دارد مرحلهٔ فرزندهاست.
  { name: 'حمل و نقل', stage: 'PURCHASE' },
  { name: 'حمل ورودی', stage: 'PURCHASE', parent: 'حمل و نقل' },
  { name: 'حمل خروجی', stage: 'SALES', parent: 'حمل و نقل' },

  { name: 'اجرت تولید', stage: 'PRODUCTION' },
  { name: 'انرژی تولید', stage: 'PRODUCTION' },

  { name: 'هزینهٔ بسته‌بندی', stage: 'PACKAGING' },
  { name: 'هزینهٔ ظرف', stage: 'PACKAGING' },
  { name: 'هزینهٔ لیبل', stage: 'PACKAGING' },

  { name: 'اجاره', stage: 'OVERHEAD' },
  { name: 'حقوق', stage: 'OVERHEAD' },
  { name: 'تبلیغات', stage: 'SALES' },
]
