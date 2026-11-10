// فاز ۲۷ کارت ۰۸ — واحد دوم (Q9/Q27): ضریب مؤثر یک قلم، و برندهٔ عدد وقتی بارکد بسته
// اسکن‌شده با ضریب ثبت‌شدهٔ کالا نمی‌خواند. هر دو تابع خالص‌اند — کارت ۱۹ آن‌ها را
// سر ثبت/تأیید فاکتور خرید صدا می‌زند و نتیجه را روی خودِ قلم فاکتور ذخیره می‌کند
// (A6: فاکتورهای گذشته هیچ‌وقت عوض نمی‌شوند، چون ضریب استفاده‌شده دیگر زنده به کالا
// نیست، روی قلم نشسته است).

export interface SecondaryFactorResolution {
  /** ضریب مؤثر همین سند — یا override سطح فاکتور، یا ضریب خود کالا */
  factor: number
  source: 'invoiceOverride' | 'product'
}

/**
 * ضریب واحد دوم را حل می‌کند: override سطح فاکتور (اگر کاربر همین سند تغییرش داده
 * باشد) برنده است؛ وگرنه ضریب ثبت‌شده روی خود کالا. هیچ‌کدام نبود ⟹ `null` — یعنی
 * این کالا واحد دوم ندارد.
 */
export function resolveSecondaryFactor(args: {
  productFactor: number | null | undefined
  invoiceOverrideFactor?: number | null
}): SecondaryFactorResolution | null {
  if (args.invoiceOverrideFactor != null) {
    return { factor: args.invoiceOverrideFactor, source: 'invoiceOverride' }
  }
  if (args.productFactor != null) {
    return { factor: args.productFactor, source: 'product' }
  }
  return null
}

export interface PackBarcodeResolution {
  /** عدد نهایی — همیشه `packQty` خودِ بارکد (Q27-ب: بارکد همیشه برنده است) */
  factor: number
  /** `true` یعنی این عدد با ضریب ثبت‌شدهٔ واحد دوم فرق داشت — UI باید به کاربر بگوید */
  disagreesWithProductFactor: boolean
}

/**
 * Q27-ب: وقتی بارکد بسته‌ای که همین الان اسکن شده `packQty` خودش را دارد و با ضریب
 * واحد دوم کالا نمی‌خواند، عدد بارکد جواب است — نه ضریب ثبت‌شده. پرچم فقط برای
 * نمایش هشدار است؛ وقتی توافق دارند هم همان عدد را برمی‌گرداند، بی هشدار.
 */
export function packBarcodeWins(packQty: number, secondaryFactor: number | null | undefined): PackBarcodeResolution {
  const disagreesWithProductFactor = secondaryFactor != null && secondaryFactor !== packQty
  return { factor: packQty, disagreesWithProductFactor }
}
