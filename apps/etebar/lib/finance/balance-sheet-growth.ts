// داده‌ی ترازنامه‌ی ۳ سال برای کارت «نمودار رشد ترازنامه» در داشبورد اعتبار (ETB-M20 card 1).
// منبع واقعی: `scripts/import-balance-sheet.ts` یک‌بار این را از اکسل می‌خواند و در
// SystemSetting ذخیره می‌کند؛ این فایل فقط می‌خواند/اعتبارسنجی می‌کند — هیچ عددی اینجا
// hardcode نیست. توضیح کامل به‌روزرسانی: `docs/etebar/finance-balance-sheet-growth.md`.
import { z } from 'zod'
import { db } from '@/lib/db'

/** کلید SystemSetting — عمداً در `lib/constants/settings.ts` نیست: آن فایل برای
 * تنظیمات toggle/متنیِ صفحه‌ی تنظیمات عمومی است؛ UI آن صفحه گروه‌ها را دستی لیست می‌کند
 * (`settings-tabs.tsx`) و گروه `finance` را نشان نمی‌دهد — یعنی این بلوب JSON هرگز از
 * فرم عمومی تنظیمات قابل ویرایش/بازنویسی نیست. */
export const BALANCE_SHEET_GROWTH_SETTING_KEY = 'finance.balanceSheetGrowth'

export const balanceSheetYearEntrySchema = z.object({
  year: z.number().int(),
  totalAssets: z.number(),
  currentAssets: z.number(),
  nonCurrentAssets: z.number(),
  totalLiabilities: z.number(),
  totalEquity: z.number(),
  capital: z.number(),
  retainedEarnings: z.number(),
  cash: z.number(),
  /** سلول منبع هر فیلد، برای ردگیری — مثلاً `{ totalAssets: 'B33' }` */
  sourceCells: z.record(z.string(), z.string()),
  sourceSheet: z.string(),
})

export const balanceSheetGrowthDatasetSchema = z.object({
  /** واحد مبلغ همه‌ی فیلدهای عددی. منبع: `scripts/import-balance-sheet.ts` آن را از
   * سربرگ ستون «ارزش تقریبی(ریال)» شیت پایه می‌خواند. */
  unit: z.enum(['IRR', 'UNKNOWN']),
  unitSource: z.string(),
  sourceFile: z.string(),
  generatedAt: z.string(),
  years: z.array(balanceSheetYearEntrySchema).min(1),
})

export type BalanceSheetYearEntry = z.infer<typeof balanceSheetYearEntrySchema>
export type BalanceSheetGrowthDataset = z.infer<typeof balanceSheetGrowthDatasetSchema>

/**
 * داده را از SystemSetting می‌خواند. اگر کلید نبود یا JSON آن با schema نمی‌خواند،
 * `null` برمی‌گرداند — کارت دیتا نداشتن را «داده‌ی ترازنامه بارگذاری نشده» نشان می‌دهد،
 * نه خطای ۵۰۰.
 */
export async function getBalanceSheetGrowth(): Promise<BalanceSheetGrowthDataset | null> {
  const row = await db.systemSetting.findUnique({ where: { key: BALANCE_SHEET_GROWTH_SETTING_KEY } })
  if (!row) return null
  try {
    const parsed = JSON.parse(row.value)
    return balanceSheetGrowthDatasetSchema.parse(parsed)
  } catch (error) {
    console.error('[balance-sheet-growth] مقدار ذخیره‌شده در SystemSetting نامعتبر است', error)
    return null
  }
}

/** درصد رشد سال به سال؛ اگر مقدار پایه صفر باشد قابل محاسبه نیست. */
export function yoyGrowthPercent(from: number, to: number): number | null {
  if (from === 0) return null
  return ((to - from) / Math.abs(from)) * 100
}

/** واحد نمایش خوانا (میلیارد/میلیون ریال) بر اساس بزرگی مقادیر — مطابق مقیاس بزرگ‌ترین مقدار. */
export function pickDisplayUnit(values: number[]): { divisor: number; label: string } {
  const max = Math.max(0, ...values.map((v) => Math.abs(v)))
  if (max >= 1_000_000_000) return { divisor: 1_000_000_000, label: 'میلیارد ریال' }
  if (max >= 1_000_000) return { divisor: 1_000_000, label: 'میلیون ریال' }
  return { divisor: 1, label: 'ریال' }
}
