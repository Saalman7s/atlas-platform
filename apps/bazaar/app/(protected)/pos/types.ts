export interface CartItem {
  productId: string
  productName: string
  sku: string
  unitPrice: number
  unit: string | null
  qty: number
  barcodeScanned: string | null
  /** درصد تخفیف دستهٔ این کالا — پیوست ۱ بند ۱-۲: تخفیف روی دسته می‌نشیند، نه روی طرح */
  discountPercent: number
  /**
   * فاز ۱۹ پ۳ (OQ-5 = ب): قلم اشانتیونِ مشتری — روی فاکتور و فیش با برچسب «اشانتیون»
   * و مبلغ ۰ می‌آید، در گزارش فروش جزو **تعداد** و بیرون از **درآمد**.
   *
   * ⚠️ `unitPrice` عمداً همان قیمت کاتالوگ می‌ماند و صفر **نمی‌شود**: قیمت مؤثر از
   * `effectiveUnitPrice` می‌آید. اگر این‌جا صفر می‌شد، برداشتن علامت اشانتیون دیگر قیمت
   * کالا را برنمی‌گرداند (بند تست کارت ۱۸) و اپراتور عدد صفر را به مشتری می‌گفت.
   *
   * ⚠️ علامت‌زدن قلم فقط با نقش مدیر؛ گیت واقعی سمت سرور است (۴۰۳ در
   * `app/api/invoices/route.ts`، `canSubmitFreebieLines`) — پنهان‌کردن کلید در سبد
   * کنترل دسترسی نیست، فقط دعوت‌نکردن اپراتور به کاری که رد می‌شود.
   */
  isFreebie: boolean
  /**
   * فاز ۱۹ پ۳ کارت ۱۸c بند ۲: true وقتی قیمتِ همین قلم از سرور در راه است.
   *
   * فقط یک حالت این را روشن می‌کند: برداشتن علامت اشانتیون از قلمِ «ادامه‌دادهٔ» یک
   * پیش‌فاکتورِ اشانتیونی — سرور وقت ثبت آن پیش‌فاکتور چهار فیلد قیمتی را صفر کرده بود
   * (`resolveFreebieLine`)، پس `unitPrice` همین قلم هم ۰ است و سبد قیمت کاتالوگ واقعی
   * را نمی‌شناسد. تا پاسخ `/api/pos/product-price` برسد، UI باید «در حال دریافت قیمت…»
   * نشان دهد — هرگز خودِ صفر را — و ثبت فاکتور صبر کند.
   */
  priceLoading?: boolean
}

/** پاسخ `GET /api/pos/product-price?productId=` — کارت ۱۸c بند ۲ */
export interface ProductPriceResult {
  productId: string
  unitPrice: number
  discountPercent: number
}

export interface ProductLookupResult {
  productId: string
  name: string
  sku: string
  price: number | null
  unit: string | null
  discountPercent: number
  barcodeScanned: string
  /** اگر بارکد اسکن‌شده از نوع PACK بود، تعداد داخل بسته — باید همین تعداد به سبد اضافه شود */
  packQty: number
}

/**
 * نتیجهٔ جست‌وجوی دستی کالا در صفحهٔ فروش. نامش تاریخی است — تا ۱۴۰۵/۰۶/۰۹ فقط
 * کالاهای `noBarcode=true` را برمی‌گرداند؛ حالا همهٔ کالاهای فعال را.
 */
export interface NoBarcodeProduct {
  id: string
  name: string
  sku: string
  price: number | null
  unit: string | null
  discountPercent: number
  /** «عمداً بدون بارکد» علامت خورده */
  noBarcode: boolean
  /** دست‌کم یک بارکد ثبت‌شده دارد */
  hasBarcode: boolean
}

export type InvoiceStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED'

export interface ActiveSponsorAgreement {
  agreementId: string
  sponsorCompanyId: string
  sponsorCompanyName: string
  companyPercent: number
  ceilingPerPerson: number
}

/** چرا عضو مشمول نیست — تفکیک شده تا کارت مشتری پیام درست بدهد، نه یک پیام کلی. */
export type IneligibleReason = 'INVALID_KEY' | 'NOT_IN_ROSTER'

export interface BeneficiaryMember {
  fullName: string
  group: 'OFFICIAL' | 'DIRECT_CONTRACT' | 'CONTRACTOR'
  groupLabel: string
  matchedBy: 'NATIONAL_ID' | 'PERSONNEL_NO'
  /** کامل، نه پوشیده — اپراتور باید موقع امضای فرم با کارت شخص تطبیق دهد */
  nationalId: string | null
  personnelNo: string | null
}

export interface BeneficiaryLookupResult {
  /** عضو فهرست رسمی پرسنل شرکت هست یا نه — سهم شرکت فقط با true محاسبه می‌شود */
  eligible: boolean
  reason: IneligibleReason | null
  member: BeneficiaryMember | null
  fullName: string | null
  usedCeiling: number
  remainingCeiling: number
  terms: { companyPercent: number; ceilingPerPerson: number }
}

export interface InvoiceItemRow {
  id: string
  productId: string
  productName: string
  barcodeScanned: string | null
  unitPrice: number
  qty: number
  lineTotal: number
  /** تخفیف اسنپ‌شات‌شدهٔ همین قلم — «ادامه خرید» درصدش را از همین برمی‌گرداند */
  discountAmount: number
  /** اسنپ‌شات منبع تخفیف («جشنواره: …» / «تخفیف کالا» / «تخفیف دسته») — فیچر کمپین قیمت جشنواره */
  discountLabel: string | null
  /**
   * فاز ۱۹ پ۳: قلم اشانتیون. از ستون `InvoiceItem.isFreebie` می‌آید و با «قلمی که
   * ۱۰۰٪ تخفیف خورده» یکی نیست — آن `discountLabel` دارد و این ندارد (کارت ۱۷:
   * `resolveFreebieLine` هر چهار فیلد قیمتی را صفر/خالی می‌کند).
   */
  isFreebie: boolean
}

export interface InvoiceRow {
  id: string
  organizationId: string
  exhibitionId: string | null
  number: string
  status: InvoiceStatus
  customerName: string | null
  customerPhone: string | null
  subtotal: number
  discount: number
  total: number
  beneficiaryId: string | null
  sponsorAmount: number
  customerAmount: number
  discountAmount: number
  createdById: string
  /** کد ملی و شرکت پشتیبانِ ثبت‌شده روی فاکتور — فقط در GET تکی می‌آید */
  beneficiary?: { nationalId: string; sponsorCompanyId: string; fullName: string | null } | null
  createdAt: string
  updatedAt: string
  confirmedAt: string | null
  items: InvoiceItemRow[]
}
