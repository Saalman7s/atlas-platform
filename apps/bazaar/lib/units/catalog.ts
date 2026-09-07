// فیچر «واحد واقعی اندازه‌گیری» (docs/bazaar/features/real-units.md).
//
// کاتالوگ واحدها **در کد** است، نه جدول دیتابیس — واحد چیز جهانی است (کیلوگرم همیشه
// ۱۰۰۰ گرم)؛ جدول per-organization فقط seed و مهاجرت و واگرایی بین مستأجرها می‌آورد،
// بدون هیچ سودی.
//
// 🔴 مثقال/سیر/من عمداً نیستند: مثقال صیرفی ۴٫۶۸۷۵ گرم است — ضریب غیرصحیح که کل مزیت
// «واحد پایهٔ صحیح» را از بین می‌برد. اگر روزی لازم شد، بحث جدایی است.
//
// 🔴 «بسته»/«کارتن»/«جعبه» این‌جا نیستند: ضریبشان به‌ازای هر کالا فرق می‌کند (بستهٔ ۶تایی
// در برابر بستهٔ ۱۲تایی). این‌ها COUNT با ضریب ۱ می‌مانند — یعنی صرفاً یک برچسب روی
// Product.unit، دقیقاً مثل امروز. بستهٔ چندتایی جای خودش را دارد: ProductBarcode.packQty.

export type Dimension = 'WEIGHT' | 'VOLUME' | 'COUNT'

export interface UnitDef {
  code: string
  dimension: Dimension
  /** برچسب فارسی — همان چیزی که کنار فیلد ورودی و در نمایش می‌آید */
  label: string
  /** ضریب تبدیل به واحد پایهٔ همان بُعد (گرم / میلی‌لیتر / عدد) */
  factor: number
}

export const UNIT_CATALOG = {
  GRAM: { code: 'GRAM', dimension: 'WEIGHT', label: 'گرم', factor: 1 },
  KILOGRAM: { code: 'KILOGRAM', dimension: 'WEIGHT', label: 'کیلوگرم', factor: 1_000 },
  TON: { code: 'TON', dimension: 'WEIGHT', label: 'تن', factor: 1_000_000 },

  ML: { code: 'ML', dimension: 'VOLUME', label: 'میلی‌لیتر', factor: 1 },
  CC: { code: 'CC', dimension: 'VOLUME', label: 'سی‌سی', factor: 1 },
  LITER: { code: 'LITER', dimension: 'VOLUME', label: 'لیتر', factor: 1_000 },

  PIECE: { code: 'PIECE', dimension: 'COUNT', label: 'عدد', factor: 1 },
  PAIR: { code: 'PAIR', dimension: 'COUNT', label: 'جفت', factor: 2 },
  DOZEN: { code: 'DOZEN', dimension: 'COUNT', label: 'دوجین', factor: 12 },
} as const satisfies Record<string, UnitDef>

export type UnitCode = keyof typeof UNIT_CATALOG

/**
 * واحد پیش‌فرض/قهقرایی: هر کالای بدون `unitCode` — یعنی همهٔ ۲۱۰ محصول موجود امروز،
 * صرف نظر از برچسب متنی `Product.unit` — دقیقاً همین رفتار را می‌گیرد: COUNT، ضریب ۱،
 * یعنی مقدار ذخیره‌شده همان عدد خام قبلی می‌ماند، بدون هیچ تبدیلی.
 */
export const DEFAULT_UNIT: UnitDef = UNIT_CATALOG.PIECE

/** حداکثر رقم اعشار قابل قبول در **ورودی نمایش‌داده‌شده** کاربر، به‌ازای هر بُعد. */
export const MAX_DECIMALS: Record<Dimension, number> = {
  WEIGHT: 3,
  VOLUME: 3,
  COUNT: 0,
}

export function isUnitCode(value: string | null | undefined): value is UnitCode {
  return !!value && Object.prototype.hasOwnProperty.call(UNIT_CATALOG, value)
}

/** `null`/کد ناشناس ⟹ واحد قهقرایی (COUNT، ضریب ۱) — هرگز پرتاب نمی‌کند. */
export function getUnit(unitCode: string | null | undefined): UnitDef {
  if (isUnitCode(unitCode)) return UNIT_CATALOG[unitCode]
  return DEFAULT_UNIT
}

export function unitsForDimension(dimension: Dimension): UnitDef[] {
  return Object.values(UNIT_CATALOG).filter((u) => u.dimension === dimension)
}

export function sameDimension(codeA: string | null | undefined, codeB: string | null | undefined): boolean {
  return getUnit(codeA).dimension === getUnit(codeB).dimension
}

/** برچسب واحد **پایه** هر بُعد — برای نمایش جمع‌های خام (مثلاً «بررسی تراز تولید») */
export const BASE_UNIT_LABEL: Record<Dimension, string> = {
  WEIGHT: 'گرم',
  VOLUME: 'میلی‌لیتر',
  COUNT: 'عدد',
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

function toPersianDigits(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

/**
 * مقدار نمایشی (اعشاری، در واحد `unitCode`) را به مقدار پایهٔ صحیح تبدیل می‌کند.
 *
 * `Math.round` اجباری است: `14.235 * 1000` در JS به‌خاطر ممیز شناور می‌تواند
 * `14234.999999999998` بدهد — بدون گرد کردن این عدد ناقص در ستون `Int` می‌نشیند.
 */
export function toBaseQty(displayQty: number, unitCode: string | null | undefined): number {
  return Math.round(displayQty * getUnit(unitCode).factor)
}

export function fromBaseQty(baseQty: number, unitCode: string | null | undefined): number {
  return baseQty / getUnit(unitCode).factor
}

/**
 * بررسی می‌کند مقدار نمایشی وارد‌شده بیش از حد رقم اعشار مجاز این بُعد را ندارد.
 *
 * چرا روی خودِ عدد و نه رشتهٔ خام: مرز API یک JSON عددی می‌گیرد، نه رشته. `14.235` و
 * `14.2350` از این نقطه به بعد یک عدد یکسان‌اند، پس تنها راه تشخیص «بیش از حد اعشار
 * داشت» مقایسهٔ عدد با نزدیک‌ترین مقدار گرد‌شده به تعداد رقم مجاز است.
 */
export function validateQtyPrecision(displayQty: number, unitCode: string | null | undefined): string | null {
  const dimension = getUnit(unitCode).dimension
  const maxDecimals = MAX_DECIMALS[dimension]
  const scale = 10 ** maxDecimals
  const rounded = Math.round(displayQty * scale) / scale
  // اپسیلون برای خطای ممیز شناور، نه برای پذیرفتن رقم اعشار اضافه
  if (Math.abs(rounded - displayQty) > 1e-9) {
    return maxDecimals === 0
      ? 'مقدار این واحد باید عدد صحیح باشد'
      : `مقدار حداکثر ${toPersianDigits(maxDecimals)} رقم اعشار می‌پذیرد`
  }
  return null
}

/** «۱۴٫۲۳۵ کیلوگرم» — عدد فارسی + برچسب واحد، برای نمایش در فهرست/کاردکس/فاکتور. */
export function formatQty(baseQty: number, unitCode: string | null | undefined): string {
  const unit = getUnit(unitCode)
  const display = fromBaseQty(baseQty, unitCode)
  const maxDecimals = MAX_DECIMALS[unit.dimension]
  const numberPart = display.toLocaleString('fa-IR', { maximumFractionDigits: maxDecimals })
  return `${numberPart} ${unit.label}`
}
