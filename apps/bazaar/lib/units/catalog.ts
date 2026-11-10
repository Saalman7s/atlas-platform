// فیچر «واحد واقعی اندازه‌گیری» (docs/bazaar/features/real-units.md).
//
// فاز ۲۷ کارت ۰۸ — Q8=ب این تصمیم را برگرداند: واحد دیگر چیز جهانی نیست، جدول
// per-organization `Unit` (کارت ۰۳) منبع واقعی است. آنچه این‌جا می‌ماند
// (`UNIT_CATALOG`) دیگر «کاتالوگ» نیست — تعریف seedی نُه واحد سیستمی (که کارت ۰۳
// در ساخت هر سازمان تازه در `Unit` می‌ریزد) و واحد قهقراییِ بدون نقشه است: وقتی
// صدازننده‌ای نقشهٔ سازمان را پاس نمی‌دهد (کدی که هنوز کارت‌های ۱۲–۲۳ آن را عبور
// نداده‌اند)، همین اعداد ثابت جواب می‌دهند — دقیقاً همان چیزی که امروز تولید می‌کنند.
//
// 🔴 مثقال/سیر/من عمداً نیستند: مثقال صیرفی ۴٫۶۸۷۵ گرم است — ضریب غیرصحیح که کل مزیت
// «واحد پایهٔ صحیح» را از بین می‌برد. اگر روزی لازم شد، بحث جدایی است.
//
// 🔴 «بسته»/«کارتن»/«جعبه» این‌جا نیستند: ضریبشان به‌ازای هر کالا فرق می‌کند (بستهٔ ۶تایی
// در برابر بستهٔ ۱۲تایی). این‌ها COUNT با ضریب ۱ می‌مانند — یعنی صرفاً یک برچسب روی
// Product.unit، دقیقاً مثل امروز. بستهٔ چندتایی جای خودش را دارد: ProductBarcode.packQty.

import { lookupUnitRow, type UnitMap, type UnitRow } from './types'

// 🔴 عمداً بدون تغییر: `Dimension` همین سه مقدار قدیمی می‌ماند، نه چهار. دو مصرف‌کنندهٔ
// بیرونی (`product-form-sheet.tsx`ی کارت ۱۳ و `mass-balance.ts`ی تولید) هرکدام یک
// `Record<Dimension, …>` تمام‌شمار دارند که با افزودن یک عضو تازه به این یونیون
// می‌شکنند — شکستن تایپ‌چک آن دو فایل که مالک این کارت نیستند، دقیقاً همان خرابی که
// «۴۶ فراخوانی را سالم نگه دار» منع کرده. بُعد چهارم «طول» (Q25) واقعی است و روی
// `UnitRow`/`AnyDimension` زیر در دسترس است؛ هر کارتی که یک واحد LENGTH را تا UI یا
// تراز تولید می‌برد، آن‌جا (نه این‌جا) باید آن دو Record را هم به‌روز کند.
export type Dimension = 'WEIGHT' | 'VOLUME' | 'COUNT'

/**
 * چهار بُعد واقعی یک ردیف `Unit` در دیتابیس (Q25=الف) — همان نام‌های
 * `UnitDimension` در schema.prisma. `UNIT_CATALOG` ثابت هرگز LENGTH ندارد، پس
 * `Dimension` بالا دست‌نخورده می‌ماند؛ این تایپ فقط برای `UnitRow`/نقشهٔ سازمان است.
 */
export type AnyDimension = Dimension | 'LENGTH'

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

/**
 * حداکثر رقم اعشار قابل قبول در **ورودی نمایش‌داده‌شده** کاربر، به‌ازای هر بُعد —
 * فقط برای مسیر بدون نقشه (قهقرایی)؛ با نقشه، `decimals` خودِ ردیف `Unit` برنده است
 * (کارت ۰۳ این اعداد را دقیقاً از همین جدول seed کرد، پس برای نُه واحد سیستمی دو
 * مسیر یک جواب می‌دهند). LENGTH این‌جا نیست چون `UNIT_CATALOG` هرگز LENGTH ندارد —
 * مسیر بدون نقشه هیچ‌وقت به آن نمی‌رسد.
 */
export const MAX_DECIMALS: Record<Dimension, number> = {
  WEIGHT: 3,
  VOLUME: 3,
  COUNT: 0,
}

export function isUnitCode(value: string | null | undefined): value is UnitCode {
  return !!value && Object.prototype.hasOwnProperty.call(UNIT_CATALOG, value)
}

/**
 * شکل یکپارچهٔ حل‌شدهٔ یک واحد — چه از نقشهٔ سازمان (`Unit` در دیتابیس) بیاید چه از
 * کاتالوگ ثابت قهقرایی. `decimals` اینجاست تا `validateQtyPrecision`/`formatQty`
 * یک منبع واحد داشته باشند، نه دو مسیر جدا که فقط تصادفاً برای نُه واحد سیستمی یک
 * جواب می‌دهند — با این ساخت، «یکسانی با/بدون نقشه» یک ضمانت ساختاری است.
 */
interface ResolvedUnit {
  code: string
  label: string
  dimension: AnyDimension
  factor: number
  decimals: number
}

function staticResolve(unitRef: string | null | undefined): ResolvedUnit {
  const unit = isUnitCode(unitRef) ? UNIT_CATALOG[unitRef] : DEFAULT_UNIT
  return { code: unit.code, label: unit.label, dimension: unit.dimension, factor: unit.factor, decimals: MAX_DECIMALS[unit.dimension] }
}

function fromRow(row: UnitRow): ResolvedUnit {
  return { code: row.code, label: row.name, dimension: row.dimension, factor: row.factorToBase, decimals: row.decimals }
}

/**
 * `unitRef` می‌تواند `unitId` (uuid، کالاهای تازه)، `unitCode` قدیمی، یا کد سیستمی
 * کاتالوگ ثابت باشد. `map` دادی ⟹ اول در آن جست‌وجو می‌شود (هم `id` هم `code`)؛ پیدا
 * نشد یا `map` ندادی ⟹ کاتالوگ ثابت (همان رفتار قهقراییِ همیشگی، COUNT/ضریب ۱ اگر
 * `unitRef` هم ناشناس بود) — هرگز پرتاب نمی‌کند.
 */
function resolveUnit(unitRef: string | null | undefined, map?: UnitMap): ResolvedUnit {
  if (map) {
    const row = lookupUnitRow(unitRef, map)
    if (row) return fromRow(row)
  }
  return staticResolve(unitRef)
}

/** `null`/کد ناشناس ⟹ واحد قهقرایی (COUNT، ضریب ۱) — هرگز پرتاب نمی‌کند. */
export function getUnit(unitRef: string | null | undefined, map?: UnitMap): UnitDef {
  const resolved = resolveUnit(unitRef, map)
  // `UnitDef.dimension` قدیمی فقط سه بُعد می‌شناسد (بالا را ببین چرا). با نقشه، یک
  // واحد LENGTH سازمانی نظری ممکن است این‌جا برسد؛ تا وقتی مصرف‌کننده‌ای LENGTH را
  // نیاز ندارد (هیچ‌کدام از ۴۶ تماس امروز)، این فقط یک تبدیل تایپ امن است، نه گم‌شدن
  // داده — برای دیدن بُعد واقعی یک واحد سازمانی از `UnitRow`/`lookupUnitRow` مستقیم
  // استفاده کن.
  return { code: resolved.code, dimension: resolved.dimension as Dimension, label: resolved.label, factor: resolved.factor }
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
export function toBaseQty(displayQty: number, unitRef: string | null | undefined, map?: UnitMap): number {
  return Math.round(displayQty * resolveUnit(unitRef, map).factor)
}

export function fromBaseQty(baseQty: number, unitRef: string | null | undefined, map?: UnitMap): number {
  return baseQty / resolveUnit(unitRef, map).factor
}

/**
 * بررسی می‌کند مقدار نمایشی وارد‌شده بیش از حد رقم اعشار مجاز این بُعد را ندارد.
 *
 * چرا روی خودِ عدد و نه رشتهٔ خام: مرز API یک JSON عددی می‌گیرد، نه رشته. `14.235` و
 * `14.2350` از این نقطه به بعد یک عدد یکسان‌اند، پس تنها راه تشخیص «بیش از حد اعشار
 * داشت» مقایسهٔ عدد با نزدیک‌ترین مقدار گرد‌شده به تعداد رقم مجاز است.
 */
export function validateQtyPrecision(displayQty: number, unitRef: string | null | undefined, map?: UnitMap): string | null {
  const maxDecimals = resolveUnit(unitRef, map).decimals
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
export function formatQty(baseQty: number, unitRef: string | null | undefined, map?: UnitMap): string {
  const resolved = resolveUnit(unitRef, map)
  const display = baseQty / resolved.factor
  const numberPart = display.toLocaleString('fa-IR', { maximumFractionDigits: resolved.decimals })
  return `${numberPart} ${resolved.label}`
}
