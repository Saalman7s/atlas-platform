// فاز ۲۴ گام ۱ / کارت ۲ — نقطهٔ ورود چهار نسخهٔ کدینگ پیش‌فرض (ت۱۱ + ت۱۲).
//
// ت۱۲: عرض کد پارامتر نسخه است، نه عدد ثابت — هر نسخه `levelWidths` خودش را با
// می‌آورد. سه نسخهٔ دست‌نوشته («کسب‌وکار کوچک»، برگرفته از سند فاز/شایگان) عرض ۱/۲/۴
// دارند؛ «استاندارد ایران» (از خروجی واقعی تدبیر) عرض ۲/۴/۶ دارد.
//
// 🔴 این تابع به دیتابیس دست نمی‌زند (ت۶ بند ۴ کارت ۲) — فقط یک آرایهٔ ساده برمی‌گرداند.
// نوشتنش در دیتابیس (با `organizationId`/`id` واقعی) کار کارت ۵ است، با یک اقدام صریح
// کاربر — نه خودکار در seed/migration (تلهٔ ۶).
import { BUSINESS_LEVEL_WIDTHS, IRAN_STANDARD_LEVEL_WIDTHS } from '../account-code'
import type { ChartVariantKey, DefaultChart } from '../types'
import { iranStandardAccounts } from './iran-standard'
import { manufacturingAccounts } from './manufacturing'
import { retailAccounts } from './retail'
import { tradingAccounts } from './trading'

export { CHART_VARIANT_LABELS } from '../types'
export type { ChartVariantKey, DefaultChart } from '../types'

export function buildDefaultChart(variant: ChartVariantKey): DefaultChart {
  switch (variant) {
    case 'RETAIL':
      return { rows: retailAccounts, levelWidths: BUSINESS_LEVEL_WIDTHS }
    case 'TRADING':
      return { rows: tradingAccounts, levelWidths: BUSINESS_LEVEL_WIDTHS }
    case 'MANUFACTURING':
      return { rows: manufacturingAccounts, levelWidths: BUSINESS_LEVEL_WIDTHS }
    case 'IRAN_STANDARD':
      return { rows: iranStandardAccounts, levelWidths: IRAN_STANDARD_LEVEL_WIDTHS }
    default: {
      // ورودی تایپ‌شده به‌عنوان ChartVariantKey فرض شده — این شاخه فقط برای دادهٔ
      // نامعتبر زمان اجرا (مثلاً مقدار خامی که مستقیم از دیتابیس/کوئری‌استرینگ آمده و
      // typecast شده) است.
      const exhaustiveCheck: never = variant
      throw new Error(`نسخهٔ کدینگ ناشناخته: ${String(exhaustiveCheck)}`)
    }
  }
}
