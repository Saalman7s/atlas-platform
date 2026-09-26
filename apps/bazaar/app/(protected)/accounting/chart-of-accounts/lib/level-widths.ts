// فاز ۲۴ گام ۱ / کارت ۵ — نگاشت نسخهٔ کدینگ سازمان (Organization.chartVariant) به
// عرض کد (LevelWidths) — ت۱۲: عرض کد پارامتر نسخه است، نه عدد ثابت در UI/API.
//
// این تابع تنها نقطه‌ای است که «چه عرضی برای کدام نسخه» را می‌داند؛ همه‌جای دیگر
// (فرم، API) از این‌جا می‌گیرند و خودشان تصمیم نمی‌گیرند — وگرنه با اضافه‌شدن نسخهٔ
// پنجم باید چند جا هم‌زمان عوض شود.
import {
  BUSINESS_LEVEL_WIDTHS,
  IRAN_STANDARD_LEVEL_WIDTHS,
} from '@/lib/accounting/account-code'
import type { LevelWidths } from '@/lib/accounting/types'

/**
 * `chartVariant` هنوز `String?` نال است تا وقتی سازمان کدینگ پیش‌فرض نساخته — برای آن
 * حالت (و برای نسخه‌های دست‌نوشتهٔ RETAIL/TRADING/MANUFACTURING) عرض «کسب‌وکار کوچک»
 * (۱/۲/۴) پیش‌فرض معقولی است؛ فقط IRAN_STANDARD عرض متفاوت (۲/۴/۶) دارد.
 */
export function levelWidthsForVariant(chartVariant: string | null | undefined): LevelWidths {
  if (chartVariant === 'IRAN_STANDARD') return IRAN_STANDARD_LEVEL_WIDTHS
  return BUSINESS_LEVEL_WIDTHS
}
