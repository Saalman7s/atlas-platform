// فاز ۱۵ — تنظیمات فروشگاه.
//
// چرا وجود دارد: تا امروز «بازار» فقط روی یک نصب (تعاونی) اجرا می‌شد و هرچه مخصوص آن
// فروشگاه بود در کد ثابت نوشته شده بود — نام «بازار» بالای صفحه، منوی «شرکای پشتیبان»
// همیشه پیدا، سربرگ فیش فقط نام سازمان. نصب دوم یک فروشگاه لوازم‌التحریر است که طرح
// شرکت پشتیبان و نمایشگاه ندارد و فقط با تخفیف کالا می‌فروشد؛ بدون این ماژول، آن نصب
// یعنی تغییر کد.
//
// این فایل «فقط داده و توابع خالص» است تا هم route handlerها و هم کامپوننت‌های سرور و
// هم کلاینت بتوانند از آن استفاده کنند.

export interface StoreSettings {
  /** نام سازمان — همیشه هست */
  organizationName: string
  /** نامی که به مشتری نشان داده می‌شود (سربرگ فیش، بالای صفحه). خالی یعنی organizationName */
  storeDisplayName: string | null
  storePhone: string | null
  storeAddress: string | null
  receiptFooter: string | null
  receiptLogoUrl: string | null
  featureSponsor: boolean
  featureExhibition: boolean
  /** گرد کردن مبلغ نقدی به نزدیک‌ترین مضرب، تومان. ۰ = خاموش */
  cashRoundingStep: number
  /**
   * دورهٔ جاری فروش. `null` = فروش عادی بدون شرکت پشتیبان؛ مقدار = آن نمایشگاه روی
   * هر فاکتور پیش‌فرض است و پنل پشتیبان خودکار فعال می‌شود.
   *
   * پیش از این (تا ۱۴۰۵/۰۶/۱۱) اپراتور باید سر **هر فاکتور** نمایشگاه را از کشو
   * انتخاب می‌کرد وگرنه فهرست شرکت‌های پشتیبان خالی می‌ماند — سر صندوق شلوغ نمایشگاه
   * عملاً انجام نمی‌شد و شرکتِ تعریف‌شده هیچ‌وقت دیده نمی‌شد.
   */
  activeExhibitionId: string | null
  /** عنوان نمایشگاه جاری، برای نمایش بدون یک fetch جدا */
  activeExhibitionTitle: string | null
}

/** ستون‌هایی که از Organization خوانده می‌شوند — یک جا تعریف شده تا select‌ها از هم درنروند */
export const STORE_SETTINGS_SELECT = {
  name: true,
  storeDisplayName: true,
  storePhone: true,
  storeAddress: true,
  receiptFooter: true,
  receiptLogoUrl: true,
  featureSponsor: true,
  featureExhibition: true,
  cashRoundingStep: true,
  activeExhibitionId: true,
  activeExhibition: { select: { title: true } },
} as const

type OrganizationSettingsRow = {
  name: string
  storeDisplayName: string | null
  storePhone: string | null
  storeAddress: string | null
  receiptFooter: string | null
  receiptLogoUrl: string | null
  featureSponsor: boolean
  featureExhibition: boolean
  cashRoundingStep: number
  activeExhibitionId: string | null
  activeExhibition: { title: string } | null
}

export function toStoreSettings(org: OrganizationSettingsRow): StoreSettings {
  return {
    organizationName: org.name,
    storeDisplayName: org.storeDisplayName,
    storePhone: org.storePhone,
    storeAddress: org.storeAddress,
    receiptFooter: org.receiptFooter,
    receiptLogoUrl: org.receiptLogoUrl,
    featureSponsor: org.featureSponsor,
    featureExhibition: org.featureExhibition,
    cashRoundingStep: org.cashRoundingStep,
    activeExhibitionId: org.activeExhibitionId,
    activeExhibitionTitle: org.activeExhibition?.title ?? null,
  }
}

/**
 * پیش‌فرض امن وقتی هنوز چیزی از سرور نرسیده. عمداً هر دو ماژول روشن‌اند: نصب موجود
 * (تعاونی) نباید در آن چند صد میلی‌ثانیه‌ی اول منوهایش قِر بخورد.
 */
export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  organizationName: '',
  storeDisplayName: null,
  storePhone: null,
  storeAddress: null,
  receiptFooter: null,
  receiptLogoUrl: null,
  featureSponsor: true,
  featureExhibition: true,
  cashRoundingStep: 0,
  // ⚠️ پیش‌فرض «فروش عادی» است تا در آن چند صد میلی‌ثانیهٔ اول، فاکتوری به‌اشتباه
  // به نمایشگاه بسته نشود. مقدار واقعی به‌محض رسیدن تنظیمات جای این را می‌گیرد.
  activeExhibitionId: null,
  activeExhibitionTitle: null,
}

export function storeTitle(settings: StoreSettings): string {
  return settings.storeDisplayName?.trim() || settings.organizationName || 'بازار'
}

export const DEFAULT_RECEIPT_FOOTER = 'این فیش داخلی است. نگه‌دارید — برای مرجوعی لازم است.'

/**
 * گرد کردن مبلغ نقدی به نزدیک‌ترین مضرب `step`. در ایران عملاً هیچ فروشگاهی زیر
 * ۱۰۰۰ تومان خرد نمی‌دهد، پس مبلغ دریافتی نقدی گرد می‌شود و اختلافش «سرک» است.
 *
 * ⚠️ عمداً «نزدیک‌ترین» است نه «رو به بالا»: گرد کردن همیشه به بالا یعنی گرفتن پول
 * بیشتر از مشتری بدون اطلاعش. step = 0 یعنی خاموش و مبلغ دست‌نخورده برمی‌گردد.
 */
export function roundCash(amount: number, step: number): number {
  if (!Number.isFinite(step) || step <= 1) return amount
  return Math.round(amount / step) * step
}
