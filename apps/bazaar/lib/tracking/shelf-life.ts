// فاز ۲۷ کارت ۰۹ (Q32=الف): انقضای پیش‌فرض خروجی تولید از «مدت ماندگاری (روز)» روی کالا
// (`Product.shelfLifeDays`). کارت ۲۳ این عدد را به‌عنوان پیش‌فرض **قابل ویرایش** نشان
// می‌دهد — این فایل فقط محاسبه می‌کند، چیزی نمی‌نویسد.

export interface ExpiryFromShelfLifeInput {
  producedAt: Date
  /** `Product.shelfLifeDays` — `null`/`undefined` یعنی کالا مدت ماندگاری ندارد */
  shelfLifeDays: number | null | undefined
}

/** کالایی که `shelfLifeDays` ندارد ⇒ `null` (بدون انقضای پیش‌فرض) */
export function expiryFromShelfLife({ producedAt, shelfLifeDays }: ExpiryFromShelfLifeInput): Date | null {
  if (shelfLifeDays === null || shelfLifeDays === undefined) return null
  if (!Number.isInteger(shelfLifeDays) || shelfLifeDays < 0) {
    throw new Error('expiryFromShelfLife: مدت ماندگاری باید عدد صحیح و نامنفی باشد')
  }
  return new Date(producedAt.getTime() + shelfLifeDays * 86_400_000)
}
