// هلپرها و نوع‌های خالص ترازنامه‌ی رشد — بی هیچ وابستگی سروری.
// این فایل در client bundle ایمن است (بدون db/prisma/pg).
// فایل سروری `balance-sheet-growth.ts` از اینجا re-export می‌کند
// و `getBalanceSheetGrowth` را با db اضافه می‌کند.
import { z } from 'zod'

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

/** سهم حقوق مالکانه از جمع دارایی (٪)؛ اگر دارایی صفر باشد قابل محاسبه نیست. */
export function equitySharePercent(equity: number, assets: number): number | null {
  if (assets === 0) return null
  return (equity / assets) * 100
}

/** نسبت بدهی به حقوق مالکانه؛ اگر حقوق مالکانه صفر باشد قابل محاسبه نیست. */
export function debtToEquityRatio(liabilities: number, equity: number): number | null {
  if (equity === 0) return null
  return liabilities / equity
}
