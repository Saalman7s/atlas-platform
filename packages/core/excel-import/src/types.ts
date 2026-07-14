/**
 * نوع داده‌های ستون‌های اکسل
 */
export type ColumnType = 'string' | 'number' | 'date' | 'boolean';

/**
 * اطلاعات یک ستون شناسایی شده در اکسل
 */
export interface DetectedColumn {
  /** نام ستون در اکسل */
  excelHeader: string;
  /** نام شیت */
  sheetName?: string;
  /** ایندکس شیت (0-based) */
  sheetIndex?: number;
  /** ایندکس ستون (0-based) */
  columnIndex: number;
  /** نوع داده تشخیص داده شده */
  type: ColumnType;
  /** نمونه مقادیر (حداکثر 3 مورد) */
  sampleValues: any[];
}

/**
 * اطلاعات یک شیت در اکسل
 */
export interface SheetInfo {
  name: string;
  index: number;
  totalRows: number;
  dataStartRow: number;
  columns: DetectedColumn[];
  sampleRows: any[][];
}

/**
 * نتیجه تحلیل فایل اکسل
 */
export interface ExcelAnalysisResult {
  /** تعداد کل ردیف‌های داده (بدون هدر) - از اولین شیت */
  totalRows: number;
  /** ردیف شروع داده‌ها (0-based) - از اولین شیت */
  dataStartRow: number;
  /** لیست ستون‌های شناسایی شده - از اولین شیت */
  columns: DetectedColumn[];
  /** نمونه ردیف‌ها برای نمایش (حداکثر 5 ردیف) - از اولین شیت */
  sampleRows: any[][];
  /** لیست تمام شیت‌ها (برای فایل‌های چند شیتی) */
  sheets: SheetInfo[];
}

/**
 * نگاشت ستون اکسل به فیلد دیتابیس
 */
export interface ColumnMapping {
  /** ایندکس ستون در اکسل */
  excelColumnIndex: number;
  /** نام فیلد در دیتابیس */
  dbField: string;
  /** تابع تبدیل (اختیاری) */
  transform?: (value: any) => any;
}

/**
 * تنظیمات وارد کردن داده
 */
export interface ImportConfig {
  /** نگاشت ستون‌ها */
  mappings: ColumnMapping[];
  /** آیا ردیف اول هدر است؟ */
  hasHeader?: boolean;
  /** ردیف شروع داده‌ها (0-based) */
  startRow?: number;
  /** نام شیت (برای فایل‌های چند شیتی) */
  sheetName?: string;
  /** ایندکس شیت (0-based) */
  sheetIndex?: number;
  /** حداکثر تعداد ردیف برای وارد کردن */
  maxRows?: number;
}

/**
 * نتیجه وارد کردن داده‌ها
 */
export interface ImportResult<T = any> {
  /** تعداد ردیف‌های موفق */
  successCount: number;
  /** تعداد ردیف‌های ناموفق */
  failureCount: number;
  /** داده‌های پردازش شده */
  data: T[];
  /**
   * شماره‌ی ردیف واقعی اکسل برای هر عنصر data (هم‌اندیس با data) — چون data فیلترشده است
   * (ردیف‌های ناموفق حذف شدن)، ایندکس آرایه‌ی data دیگر با شماره‌ی ردیف واقعی یکی نیست؛
   * برای گزارش خطای دقیق روی ردیف درست، از rows[i] استفاده کنید نه startRow + i
   */
  rows: number[];
  /** خطاهای رخ داده */
  errors: Array<{
    row: number;
    message: string;
    data?: any;
  }>;
}

/**
 * حالت ورود داده
 */
export type ImportMode = 'CREATE' | 'UPDATE' | 'UPSERT';

/**
 * تنظیمات حالت Update
 */
export interface UpdateConfig {
  /** فیلدهای کلیدی برای یافتن رکورد (مثلاً nationalCode یا personnelCode) */
  keyFields: string[];
  /** آیا فیلدهای پر شده را جایگزین کنیم؟ */
  overwriteExisting?: boolean;
}
