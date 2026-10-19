// فاز ۱۷ گام ۸ کارت ۱۸ — بهای تمام‌شدهٔ اسنپ‌شات‌شدهٔ هر قلم فاکتور (purchaseUnitCost).
//
// چرا وجود دارد: تا امروز هر دو نویسندهٔ `purchaseUnitCost` (ثبت فاکتور و autosave)
// مستقیماً `product.purchasePrice ?? 0` می‌نوشتند. کالای **فقط تولیدی** هیچ‌وقت
// `purchasePrice` ندارد (`production-orders/[id]/confirm/route.ts` فقط `currentUnitCost`
// را پر می‌کند)، پس چنین کالایی با بهای صفر می‌فروخت ⟹ COGS کم‌نمایی می‌شد و یک
// RETURN بعدی هم همان صفر را روی `unitCost` حرکت انبار می‌نوشت و ارزش‌گذاری را صفر می‌کرد
// (کارت ۱۳g، تشخیص کارت ۱۶ در HANDOFF).
//
// این تابع همان مبنای واحدی را که `resolveCostBasis` (pricing-settings.ts) تعریف کرده
// به یک عدد قابل‌نوشتن تبدیل می‌کند — `currentUnitCost ?? purchasePrice ?? 0` — و هر دو
// مسیر POS همین یک تابع را صدا می‌زنند، نه یک فرمول دوم.
import { resolveCostBasis } from './pricing-settings'

/**
 * بهای تمام‌شدهٔ قابل‌اسنپ‌شات یک قلم فاکتور — هرگز null، چون ستون DB نیاز به عدد دارد.
 * صفرِ صریح (کالای اهدایی) از صفرِ «بهای نامعلوم» توسط خودِ resolveCostBasis تفکیک می‌شود؛
 * اینجا فقط «نامعلوم» به ۰ اسنپ‌شات می‌شود، نه این‌که صفرِ معتبر دستکاری شود.
 */
export function resolveInvoiceItemCost(
  product: { currentUnitCost?: number | null; purchasePrice?: number | null } | null,
): number {
  return resolveCostBasis(product) ?? 0
}
