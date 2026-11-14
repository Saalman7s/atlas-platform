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

import { DEFAULT_SELL_PRICING_SETTINGS } from '@/lib/pricing/pricing-settings'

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
  /** فاز ۱۷ — ماژول سرمایه و ذی‌نفعان. خاموش یعنی این فروشگاه شریک/سرمایه‌گذار ندارد */
  featureCapital: boolean
  /**
   * فاز ۲۴ — سامانهٔ جامع حسابداری (دفاتر، سرفصل حساب‌ها، دورهٔ مالی، خزانه‌داری، مالیات).
   * خاموش یعنی این سازمان هنوز این ماژول را نخریده/فعال نکرده — پیش‌فرض `false` تا سه
   * نصب موجود (تعاونی، لوازم‌التحریر نمونه، آوین) یک‌شبه یک ماژول خالی نبینند.
   */
  featureAccounting: boolean
  /**
   * فاز ۲۱ — ماژول دارایی ثابت و استهلاک. خاموش یعنی این سازمان هنوز این ماژول را
   * نخریده/فعال نکرده — پیش‌فرض `false` تا سه نصب موجود یک‌شبه تغییر نبینند.
   */
  featureFixedAssets: boolean
  /**
   * فاز ۲۴ / ت۱۴-ب — **فقط نمایشی**: وقتی `true`، مرکز هزینهٔ هر ردیف سند در بخش
   * «تفصیلی»ها نشان داده می‌شود (ردیف مجازی، نه ردیف واقعی در `JournalLineSubsidiary`).
   * هیچ اثری روی ساختار ذخیره‌سازی ندارد — داده بایت‌به‌بایت یکسان است در هر دو حالت.
   * پیش‌فرض `false`: سه نصب موجود نمایش‌شان یک‌شبه تغییر نمی‌کند.
   */
  showCostCenterAsSubsidiary: boolean
  /**
   * کارت ۰۴ ریال — **فقط نمایشی**: وقتی `true`، مبالغ روی فیش فروش و برگهٔ چاپ لیبل
   * (و در حالت WHOLE_APP همهٔ صفحه‌ها) به‌جای ریال به تومان نشان داده می‌شوند (÷۱۰،
   * با حداکثر یک رقم اعشار). ورودی کاربر در همان صفحه‌ها با ×۱۰ به ریال برمی‌گردد.
   * ذخیره، محاسبه و هر payload API همیشه **ریال** است — داده بایت‌به‌بایت یکسان است
   * در هر دو حالت، عیناً قرارداد showCostCenterAsSubsidiary.
   * پیش‌فرض `false` = ریال (OQ-8): سطح‌های تومان (فیش فروش و برگهٔ چاپ لیبل)
   * `'use client'` کامپوننت‌اند و از `useStoreSettings()` می‌خوانند، گیت شده روی
   * `isSettingsLoading` (کارت ۰۵). پس ریال‌بودن پیش‌فرض روی هیچ سطح نمایشی اثر ندارد.
   */
  displayTomanInsteadOfRial: boolean
  /**
   * دامنهٔ نمایش تومان. فقط وقتی `displayTomanInsteadOfRial = true` خوانده می‌شود.
   * INVOICE_AND_PRINT = فقط فیش فروش و برگهٔ چاپ لیبل (OQ-5 = الف، فهرست بسته است).
   * WHOLE_APP = همهٔ صفحه‌های نرم‌افزار.
   */
  tomanDisplayScope: 'INVOICE_AND_PRINT' | 'WHOLE_APP'
  /** گرد کردن مبلغ نقدی به نزدیک‌ترین مضرب، ریال. ۰ = خاموش */
  cashRoundingStep: number
  /**
   * فاز ۱۷ بخش ج — قاعدهٔ قیمت فروش. تا دیروز این چهار عدد ثابت در کد بودند.
   * پیش‌فرض‌ها **مو به مو** رفتار قبلی‌اند؛ دسته می‌تواند override کند
   * (`lib/pricing/pricing-settings.ts`).
   */
  pricingMarkupPercent: number
  pricingThreshold: number
  pricingStepBelow: number
  pricingStepAtOrAbove: number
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
  /** دسته‌بندی/تأمین‌کنندهٔ پیش‌فرض برای فرم «محصول جدید» — null یعنی بدون پیش‌فرض */
  defaultCategoryId: string | null
  defaultCategoryName: string | null
  defaultSupplierId: string | null
  defaultSupplierName: string | null
  /**
   * کارت ۱۷ فاز ۲۷ (Q35=الف) — ماژول ردیابی پارتی/سریال.
   * خاموش = فقط نمایش پنهان می‌شود؛ داده (ProductBatch، batchId، تاریخچه) دست‌نخورده
   * می‌ماند — Q37=الف.
   * پیش‌فرض `false`: سه نصب موجود یک‌شبه صفحه‌ها و صندوق‌شان تغییر نمی‌کند.
   */
  featureTracing: boolean
  /**
   * کارت ۱۷ / Q30-ب — «سریال در فروش اجباری باشد؟»
   * فقط وقتی `featureTracing = true` خوانده می‌شود.
   * پیش‌فرض `true`: سه نصب موجود (پس از روشن‌شدن ماژول) سریال را اجباری می‌بینند.
   */
  serialMandatoryAtSale: boolean
  /**
   * کارت ۱۷ / Q31-ج=الف — تعداد روز هشدار نزدیک انقضا در صندوق و فهرست کالا.
   * فقط وقتی `featureTracing = true` خوانده می‌شود.
   * پیش‌فرض `30` روز.
   */
  expiryWarnDays: number
  /**
   * کارت ۱۷ / Q18=الف — گروه افزودن سریع هایپرمارکت از تنظیمات سازمان.
   * باید گروه برگ باشد (Q1). null یعنی fallback به جستجوی slug='hypermarket'.
   */
  quickAddCategoryId: string | null
  quickAddCategoryName: string | null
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
  featureCapital: true,
  featureAccounting: true,
  featureFixedAssets: true,
  showCostCenterAsSubsidiary: true,
  displayTomanInsteadOfRial: true,
  tomanDisplayScope: true,
  cashRoundingStep: true,
  pricingMarkupPercent: true,
  pricingThreshold: true,
  pricingStepBelow: true,
  pricingStepAtOrAbove: true,
  activeExhibitionId: true,
  activeExhibition: { select: { title: true } },
  defaultCategoryId: true,
  defaultCategory: { select: { name: true } },
  defaultSupplierId: true,
  defaultSupplier: { select: { name: true } },
  // کارت ۱۷ — چهار کلید جدید (Q35، Q30-ب، Q31-ج، Q18)
  featureTracing: true,
  serialMandatoryAtSale: true,
  expiryWarnDays: true,
  quickAddCategoryId: true,
  quickAddCategory: { select: { name: true } },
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
  featureCapital: boolean
  featureAccounting: boolean
  featureFixedAssets: boolean
  showCostCenterAsSubsidiary: boolean
  displayTomanInsteadOfRial: boolean
  tomanDisplayScope: 'INVOICE_AND_PRINT' | 'WHOLE_APP'
  cashRoundingStep: number
  pricingMarkupPercent: number
  pricingThreshold: number
  pricingStepBelow: number
  pricingStepAtOrAbove: number
  activeExhibitionId: string | null
  activeExhibition: { title: string } | null
  defaultCategoryId: string | null
  defaultCategory: { name: string } | null
  defaultSupplierId: string | null
  defaultSupplier: { name: string } | null
  featureTracing: boolean
  serialMandatoryAtSale: boolean
  expiryWarnDays: number
  quickAddCategoryId: string | null
  quickAddCategory: { name: string } | null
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
    featureCapital: org.featureCapital,
    featureAccounting: org.featureAccounting,
    featureFixedAssets: org.featureFixedAssets,
    showCostCenterAsSubsidiary: org.showCostCenterAsSubsidiary,
    displayTomanInsteadOfRial: org.displayTomanInsteadOfRial,
    tomanDisplayScope: org.tomanDisplayScope,
    cashRoundingStep: org.cashRoundingStep,
    pricingMarkupPercent: org.pricingMarkupPercent,
    pricingThreshold: org.pricingThreshold,
    pricingStepBelow: org.pricingStepBelow,
    pricingStepAtOrAbove: org.pricingStepAtOrAbove,
    activeExhibitionId: org.activeExhibitionId,
    activeExhibitionTitle: org.activeExhibition?.title ?? null,
    defaultCategoryId: org.defaultCategoryId,
    defaultCategoryName: org.defaultCategory?.name ?? null,
    defaultSupplierId: org.defaultSupplierId,
    defaultSupplierName: org.defaultSupplier?.name ?? null,
    featureTracing: org.featureTracing,
    serialMandatoryAtSale: org.serialMandatoryAtSale,
    expiryWarnDays: org.expiryWarnDays,
    quickAddCategoryId: org.quickAddCategoryId,
    quickAddCategoryName: org.quickAddCategory?.name ?? null,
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
  // ⚠️ برخلاف دو ماژول بالا، پیش‌فرض عمداً خاموش است: اکثر نصب‌ها (تعاونی، لوازم‌التحریر
  // نمونه) این ماژول را ندارند و نباید در آن چند صد میلی‌ثانیهٔ اول منوی «ذی‌نفعان و
  // سرمایه» را ببینند و بعد ناپدید شود.
  featureCapital: false,
  // ⚠️ همان استدلال featureCapital بالا («قِر خوردن منو» — ت۷ فاز ۲۴): سه نصب موجود
  // (تعاونی، لوازم‌التحریر نمونه، آوین) هیچ‌کدام ماژول حسابداری را نخریده‌اند و نباید
  // در آن چند صد میلی‌ثانیهٔ اول یک گروه منوی «حسابداری» با درخت حساب خالی ببینند.
  featureAccounting: false,
  // ⚠️ همان استدلال featureAccounting: سه نصب موجود نباید یک‌شبه نمایش‌شان تغییر کند.
  featureFixedAssets: false,
  // ⚠️ همان استدلال featureAccounting: سه نصب موجود نباید یک‌شبه نمایش‌شان تغییر کند.
  showCostCenterAsSubsidiary: false,
  // ⚠️ پیش‌فرض false = ریال، هم‌تراز با پیش‌فرض سرور (OQ-8). اگر این پیش‌فرض کلاینت
  // با پیش‌فرض سرور فرق کنند، در آن چند صد میلی‌ثانیهٔ اول یک واحد **اشتباه** روی
  // صفحه می‌نشیند — کسی POS را می‌خواند و یک قیمت غلط ثبت می‌کند. ولی این flash در
  // عمل اتفاق نمی‌افتد: سطح‌های تومان (فیش و لیبل) server-rendered‌اند و StoreSettings
  // را به‌عنوان prop دریافت می‌کنند، نه از این پیش‌فرض کلاینت — پس false‌بودن پیش‌فرض
  // هیچ‌وقت روی صفحه‌ای که کاربر می‌خواند اثر نمی‌گذارد.
  displayTomanInsteadOfRial: false,
  tomanDisplayScope: 'INVOICE_AND_PRINT' as const,
  cashRoundingStep: 0,
  // ⚠️ همان اعداد تأییدشدهٔ ۱۴۰۵/۰۶/۰۶. اگر این پیش‌فرض کلاینت با پیش‌فرض سرور فرق کند،
  // در آن چند صد میلی‌ثانیهٔ اول یک قیمت پیشنهادی **غلط** روی صفحه می‌نشیند و کاربر
  // ممکن است همان را تأیید کند — پس عمداً از DEFAULT_SELL_PRICING_SETTINGS مشتق می‌شود.
  pricingMarkupPercent: DEFAULT_SELL_PRICING_SETTINGS.markupPercent,
  pricingThreshold: DEFAULT_SELL_PRICING_SETTINGS.threshold,
  pricingStepBelow: DEFAULT_SELL_PRICING_SETTINGS.stepBelow,
  pricingStepAtOrAbove: DEFAULT_SELL_PRICING_SETTINGS.stepAtOrAbove,
  // ⚠️ پیش‌فرض «فروش عادی» است تا در آن چند صد میلی‌ثانیهٔ اول، فاکتوری به‌اشتباه
  // به نمایشگاه بسته نشود. مقدار واقعی به‌محض رسیدن تنظیمات جای این را می‌گیرد.
  activeExhibitionId: null,
  activeExhibitionTitle: null,
  defaultCategoryId: null,
  defaultCategoryName: null,
  defaultSupplierId: null,
  defaultSupplierName: null,
  // ⚠️ پیش‌فرض false = ردیابی خاموش (Q35=الف): سه نصب موجود یک‌شبه صندوق‌شان
  // «پارتی/سریال» نمی‌بیند. مقدار واقعی به‌محض رسیدن تنظیمات جای این را می‌گیرد.
  featureTracing: false,
  // ⚠️ پیش‌فرض true هم‌راستا با پیش‌فرض ستون DB (Q30-ب=۱-الف).
  serialMandatoryAtSale: true,
  // ⚠️ پیش‌فرض ۳۰ روز هم‌راستا با پیش‌فرض ستون DB (Q31-ج=الف).
  expiryWarnDays: 30,
  quickAddCategoryId: null,
  quickAddCategoryName: null,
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
