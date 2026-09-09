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
