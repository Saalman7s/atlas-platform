// داده‌ی ترازنامه‌ی ۳ سال برای کارت «نمودار رشد ترازنامه» در داشبورد اعتبار (ETB-M20 card 1).
// منبع واقعی: `scripts/import-balance-sheet.ts` یک‌بار این را از اکسل می‌خواند و در
// SystemSetting ذخیره می‌کند؛ این فایل فقط می‌خواند/اعتبارسنجی می‌کند — هیچ عددی اینجا
// hardcode نیست. توضیح کامل به‌روزرسانی: `docs/etebar/finance-balance-sheet-growth.md`.
//
// نوع‌ها و هلپرهای خالص (بدون db) در `balance-sheet-growth-shared.ts` هستند؛
// client component‌ها از آنجا import می‌کنند.
import 'server-only'
import { db } from '@/lib/db'
import {
  BALANCE_SHEET_GROWTH_SETTING_KEY,
  balanceSheetGrowthDatasetSchema,
} from './balance-sheet-growth-shared'

export {
  BALANCE_SHEET_GROWTH_SETTING_KEY,
  balanceSheetYearEntrySchema,
  balanceSheetGrowthDatasetSchema,
  type BalanceSheetYearEntry,
  type BalanceSheetGrowthDataset,
  yoyGrowthPercent,
  pickDisplayUnit,
} from './balance-sheet-growth-shared'

/**
 * داده را از SystemSetting می‌خواند. اگر کلید نبود یا JSON آن با schema نمی‌خواند،
 * `null` برمی‌گرداند — کارت دیتا نداشتن را «داده‌ی ترازنامه بارگذاری نشده» نشان می‌دهد،
 * نه خطای ۵۰۰.
 */
export async function getBalanceSheetGrowth() {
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
