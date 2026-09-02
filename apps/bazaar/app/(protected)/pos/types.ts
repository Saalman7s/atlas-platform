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

export interface BeneficiaryLookupResult {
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
