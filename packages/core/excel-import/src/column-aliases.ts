import * as XLSX from 'xlsx';
import { normalizePersianText } from '@atlas/persian-text';

/**
 * نام‌های ممکن ستون‌های اکسل (فارسی/انگلیسی) — پورت مستقیم COLUMN_ALIASES از
 * kalapix/config.py. مصرف‌کننده‌ی اول: پردازش اکسل‌های کاتالوگ کالاپیکس
 * (barcode/name/category/...)؛ سایر appهای وارد‌کننده‌ی اکسل فارسی هم می‌توانند
 * کلیدهای خودشان را اضافه کنند بدون تغییر رفتار موجود.
 */
export const COLUMN_ALIASES: Record<string, string[]> = {
  barcode: ['بارکد', 'barcode', 'کد', 'کدمحصول', 'بار کد', 'Barcode', 'نام اختصاری / بارکد'],
  name: ['نام محصول', 'نام', 'name', 'محصول', 'عنوان', 'نام کالا'],
  category: ['دسته', 'دسته بندی', 'category', 'گروه', 'دسته‌بندی', 'کد گروه کالا'],
  subcategory: ['زیر دسته', 'زیردسته', 'subcategory', 'زیرگروه', 'زیر دسته بندی'],
  brand: ['برند', 'brand', 'نام تجاری'],
  sku: ['کد کالا', 'sku', 'SKU', 'کد پیامکی'],
  image1: ['تصویر 1', 'تصویر1', 'image1', 'عکس 1', 'تصویر اول'],
  image2: ['تصویر 2', 'تصویر2', 'image2', 'عکس 2', 'تصویر دوم'],
  image3: ['تصویر 3', 'تصویر3', 'image3', 'عکس 3', 'تصویر سوم'],
  // کلیدهای زیر مختص اکسل کاتالوگ نیستند — از site_manager.py's import_store_excel
  // (اکسل فروشگاه: SKU/بارکد/قیمت/زمان ایجاد و تغییر) پورت شدند.
  price: ['نقدی', 'قیمت', 'price', 'سطوح قیمتی فروش|نقدی'],
  created: ['زمان ایجاد', 'تاریخ ایجاد', 'created'],
  modified: ['زمان تغییر', 'تاریخ تغییر', 'modified'],
};

/**
 * تشخیص خودکار نام ستون از روی لیست هدرهای واقعی اکسل — پورت `_detect_column`
 * از excel_processor.py. تطابق دقیق یا شمول (هدر شامل نام مستعار) پس از
 * نرمال‌سازی فارسی؛ اولین هدری که مطابقت داشته باشد برگردانده می‌شود.
 */
export function detectColumn(headers: string[], target: string, aliases: string[] = COLUMN_ALIASES[target] ?? []): string | undefined {
  for (const header of headers) {
    const clean = normalizePersianText(String(header)).trim();
    for (const alias of aliases) {
      if (clean === alias || clean.includes(alias)) return header;
    }
  }
  return undefined;
}

/**
 * تشخیص دقیق نام ستون — پورت `_find_col` از site_manager.py. برخلاف
 * detectColumn (که containment می‌پذیرد و برای excel_processor.py's
 * `_detect_column` درست است)، این تابع فقط تطابق دقیق (case-insensitive)
 * می‌پذیرد. تفاوت مهم است: در اکسل فروشگاه ستون «کد کالا» (sku) و «بارکد»
 * (barcode) هر دو حضور دارند، و چون «کد» یکی از الیاس‌های barcode است و
 * زیررشته‌ی «کد کالا» هم هست، تشخیص containment-محور اشتباهاً «کد کالا» را
 * به‌عنوان ستون بارکد برمی‌گرداند — دقیقاً همین باگ در پورت اولیه پیدا و با
 * جایگزینی این تابع (به‌جای detectColumn) در import-store-excel.ts رفع شد.
 */
export function findColumnExact(headers: string[], candidates: string[]): string | undefined {
  const headersLower = headers.map((h) => h.toLowerCase().trim());
  for (const candidate of candidates) {
    if (headers.includes(candidate)) return candidate;
    const idx = headersLower.indexOf(candidate.toLowerCase().trim());
    if (idx !== -1) return headers[idx];
  }
  return undefined;
}

/**
 * نرمال‌سازی بارکد خام از سلول اکسل — پورت `normalize_barcode` از
 * kalapix/normalizer.py. برخلاف @atlas/persian-text's normalizeBarcode (که
 * برای جستجو/تطبیق طراحی شده و ارقام غیرعددی را نگه می‌دارد)، این تابع
 * مخصوص artifact معروف pandas/Excel است که بارکد عددی را به‌صورت اعشاری
 * ذخیره می‌کند (مثلاً "6260001234567.0")، و در نهایت هر کاراکتر غیرعددی را
 * حذف می‌کند تا فقط رشته‌ی رقمی خالص بماند. دو مصرف‌کننده: پردازش اکسل
 * کاتالوگ (kalapix-worker) و اکسل فروشگاه (kalapix-api).
 */
export function normalizeExcelBarcode(value: unknown): string {
  if (value === null || value === undefined) return '';
  let s = String(value).trim();
  if (s.includes('.')) {
    const asFloat = Number(s);
    if (Number.isFinite(asFloat)) s = String(Math.trunc(asFloat));
  }
  return s.replace(/\D/g, '');
}

/**
 * خواندن یک شیت اکسل به‌صورت آرایه‌ای از رکوردهای هدر-کلید (ردیف اول = هدر) —
 * معادل TS برای الگوی `_read_excel`/`openpyxl.iter_rows(values_only=True)`
 * پایتون که در excel_processor.py و site_manager.py هر دو استفاده می‌شد.
 * برخلاف readExcelData (که آرایه‌ی خام برمی‌گرداند و به ایندکس ستون از پیش
 * نیاز دارد)، این تابع برای فرمت‌های اکسل با ستون‌های نامعلوم/متغیر مناسب است
 * که باید با COLUMN_ALIASES کشف شوند.
 */
export function readExcelRowsAsObjects(file: Buffer, sheetIndex = 0): Record<string, unknown>[] {
  const workbook = XLSX.read(file, { type: 'buffer' });
  const sheetName = workbook.SheetNames[sheetIndex];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet || !sheet['!ref']) return [];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });
  return rows;
}
