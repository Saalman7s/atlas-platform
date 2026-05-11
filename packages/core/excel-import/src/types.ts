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
  /** ایندکس ستون (0-based) */
  columnIndex: number;
  /** نوع داده تشخیص داده شده */
  type: ColumnType;
  /** نمونه مقادیر (حداکثر 3 مورد) */
  sampleValues: any[];
}

/**
 * نتیجه تحلیل فایل اکسل
 */
export interface ExcelAnalysisResult {
  /** تعداد کل ردیف‌های داده (بدون هدر) */
  totalRows: number;
  /** ردیف شروع داده‌ها (0-based) */
  dataStartRow: number;
  /** لیست ستون‌های شناسایی شده */
  columns: DetectedColumn[];
  /** نمونه ردیف‌ها برای نمایش (حداکثر 5 ردیف) */
  sampleRows: any[][];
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
  /** خطاهای رخ داده */
  errors: Array<{
    row: number;
    message: string;
    data?: any;
  }>;
}
