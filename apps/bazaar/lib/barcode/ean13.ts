// بارکد محلی — فاز ۴ بند ۳ (docs/bazaar/features/suppliers-and-settlement.md).
// تصمیم قبلی («بارکد محلی = SKU روی Code128») باطل شد چون SKU فارسی است و Code128 فقط
// ASCII را رمزگذاری می‌کند. فرمت جدید: EAN-13 با پیشوند ۲ (GS1 «مصرف داخلی فروشگاه»)،
// فقط عددی: 2 │ CC(کد عددی دسته، ۲رقم) │ SSSSSSSSS(شمارنده، ۹رقم) │ D(رقم کنترلی)
import type { Tx } from '@/lib/db'
import { resolveCodingAncestor } from '@/lib/products/resolve-coding-ancestor.server'

export const LOCAL_BARCODE_GS1_PREFIX = '2'

/**
 * رقم کنترلی EAN-13: مجموع ارقام با ضریب متناوب ۱ و ۳ از چپ، سپس متمم به نزدیک‌ترین
 * مضرب ۱۰. ورودی باید دقیقاً ۱۲ رقم باشد (بدون خودِ رقم کنترلی).
 */
export function computeEan13CheckDigit(digits12: string): number {
  if (!/^\d{12}$/.test(digits12)) {
    throw new Error('computeEan13CheckDigit: ورودی باید دقیقاً ۱۲ رقم باشد')
  }
  const sum = digits12
    .split('')
    .reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0)
  return (10 - (sum % 10)) % 10
}

export function isValidEan13(barcode: string): boolean {
  if (!/^\d{13}$/.test(barcode)) return false
  return computeEan13CheckDigit(barcode.slice(0, 12)) === Number(barcode[12])
}

/** ساخت رشتهٔ ۱۳رقمی از کد عددی دسته + شمارنده، بدون نوشتن در دیتابیس (تابع خالص، تست‌پذیر) */
export function buildLocalBarcode(categoryNumericCode: number, seq: number): string {
  if (categoryNumericCode < 0 || categoryNumericCode > 99) {
    throw new Error('buildLocalBarcode: کد عددی دسته باید بین ۰۰ و ۹۹ باشد')
  }
  if (seq < 0 || seq > 999_999_999) {
    throw new Error('buildLocalBarcode: شمارنده باید بین ۰ و ۹۹۹۹۹۹۹۹۹ باشد')
  }
  const cc = String(categoryNumericCode).padStart(2, '0')
  const seqStr = String(seq).padStart(9, '0')
  const digits12 = LOCAL_BARCODE_GS1_PREFIX + cc + seqStr
  const checkDigit = computeEan13CheckDigit(digits12)
  return digits12 + String(checkDigit)
}

/**
 * باید داخل یک $transaction صدا زده شود. شمارنده با UPDATE اتمیک (col = col + 1) افزایش
 * می‌یابد — این نوع افزایش خودش با قفل ردیف پستگرس سریالایز می‌شود، برخلاف الگوی
 * MAX+۱ (تولید SKU/شمارهٔ فاکتور)، پس نیازی به pg_advisory_xact_lock جداگانه ندارد.
 *
 * فاز ۲۷ کارت ۰۷ (Q6=الف+ب) 🔴: `categoryId` ورودی همچنان دستهٔ خودِ کالاست (معمولاً
 * برگ، Q1=الف) — ولی شمارنده دیگر روی ردیف خودش بالا نمی‌رود. `numericCode` کنار
 * `localBarcodeSeq` می‌نشیند و هر دو روی **نیای کددار** زنده‌اند، نه برگ. اگر شمارندهٔ
 * برگ را بالا می‌بردیم ولی CC را از نیای کددار می‌گرفتیم، دو برگِ خواهر که همان نیا را
 * به ارث می‌برند می‌توانستند همان `2│CC│seq│D` را دوبار بسازند — بارکد تکراری، که از
 * خطا هم بدتر است چون اسکنر بی‌صدا کالای غلط را پیدا می‌کند. پس اول نیای کددار
 * resolve می‌شود، بعد UPDATE اتمیک روی **id همان نیا** می‌نشیند — `buildLocalBarcode`
 * دست‌نخورده و خالص می‌ماند.
 */
export async function generateLocalBarcode(tx: Tx, organizationId: string, categoryId: string): Promise<string> {
  const { numericCode } = await resolveCodingAncestor(organizationId, categoryId)
  if (!numericCode.ok) throw new Error(numericCode.error)

  const rows = await tx.$queryRaw<{ numericCode: number; localBarcodeSeq: number }[]>`
    UPDATE "Category"
    SET "localBarcodeSeq" = "localBarcodeSeq" + 1
    WHERE "id" = ${numericCode.categoryId} AND "organizationId" = ${organizationId}
    RETURNING "numericCode", "localBarcodeSeq"
  `
  const category = rows[0]
  if (!category) throw new Error('generateLocalBarcode: دسته یافت نشد')

  return buildLocalBarcode(category.numericCode, category.localBarcodeSeq)
}
