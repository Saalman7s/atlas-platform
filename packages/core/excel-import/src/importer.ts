import { z } from 'zod';
import type { ImportConfig, ImportResult, ColumnMapping } from './types';
import { readExcelData } from './analyzer';

// پیام‌های پیش‌فرض Zod (وقتی schema پیام سفارشی نداده) به فارسی — روی instance مشترک
// zod در کل پروسه اعمال می‌شه (هر جای دیگه‌ی اپ هم که zod استفاده بشه، همین اثر رو داره)
z.config(z.locales.fa());

/**
 * آیا این ردیف اکسل کاملاً خالیه؟ (همه‌ی سلول‌ها null/undefined/رشته‌ی خالی) — این ردیف‌ها
 * معمولاً فرمت‌بندی اضافیِ بدون داده‌ی واقعی هستن، نه خطای کاربر، پس بی‌سروصدا رد می‌شن
 */
function isRowEmpty(row: any[]): boolean {
  return row.every((cell) => cell == null || String(cell).trim() === '');
}

/**
 * اعمال نگاشت و تبدیل داده‌ها
 */
function mapRowToObject(
  row: any[],
  mappings: ColumnMapping[]
): Record<string, any> {
  const obj: Record<string, any> = {};

  for (const mapping of mappings) {
    const value = row[mapping.excelColumnIndex];
    const transformedValue = mapping.transform ? mapping.transform(value) : value;
    obj[mapping.dbField] = transformedValue;
  }

  return obj;
}

/**
 * وارد کردن داده‌ها از اکسل با اعمال نگاشت
 */
export async function importExcelData<T = any>(
  file: File | Buffer,
  config: ImportConfig
): Promise<ImportResult<T>> {
  const {
    mappings,
    startRow = 1,
    maxRows,
    sheetName,
    sheetIndex
  } = config;
  
  const result: ImportResult<T> = {
    successCount: 0,
    failureCount: 0,
    data: [],
    rows: [],
    errors: []
  };

  try {
    const rows = await readExcelData(file, startRow, maxRows, sheetName, sheetIndex);

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = startRow + i;

      if (isRowEmpty(row)) continue;

      try {
        const mappedData = mapRowToObject(row, mappings);
        result.data.push(mappedData as T);
        result.rows.push(rowNumber);
        result.successCount++;
      } catch (error) {
        result.failureCount++;
        result.errors.push({
          row: rowNumber,
          message: error instanceof Error ? error.message : 'خطای نامشخص',
          data: row
        });
      }
    }
  } catch (error) {
    throw new Error(`خطا در خواندن فایل اکسل: ${error instanceof Error ? error.message : 'خطای نامشخص'}`);
  }
  
  return result;
}

/**
 * اعتبارسنجی داده‌های وارد شده با zod schema
 */
export async function importAndValidateExcelData<T = any>(
  file: File | Buffer,
  config: ImportConfig,
  schema: any // zod schema
): Promise<ImportResult<T>> {
  const rawResult = await importExcelData<T>(file, config);

  const validatedResult: ImportResult<T> = {
    successCount: 0,
    failureCount: 0,
    data: [],
    rows: [],
    errors: [...rawResult.errors]
  };

  for (let i = 0; i < rawResult.data.length; i++) {
    const item = rawResult.data[i];
    const rowNumber = rawResult.rows[i];

    try {
      const validated = schema.parse(item);
      validatedResult.data.push(validated);
      validatedResult.rows.push(rowNumber);
      validatedResult.successCount++;
    } catch (error: any) {
      validatedResult.failureCount++;
      // Zod v4 نام پراپرتی issues رو از errors به issues تغییر داد — error.errors همیشه
      // undefined هست، پس قبلاً همه‌ی خطاهای اعتبارسنجی بی‌جزئیات به «خطای اعتبارسنجی» می‌افتاد
      const issues = error.issues ?? error.errors
      const errorMessage = issues
        ? issues.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ')
        : 'خطای اعتبارسنجی';

      validatedResult.errors.push({
        row: rowNumber,
        message: errorMessage,
        data: item
      });
    }
  }
  
  return validatedResult;
}
