import type { ImportConfig, ImportResult, ColumnMapping } from './types';
import { readExcelData } from './analyzer';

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
    errors: []
  };
  
  try {
    const rows = await readExcelData(file, startRow, maxRows, sheetName, sheetIndex);
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = startRow + i;
      
      try {
        const mappedData = mapRowToObject(row, mappings);
        result.data.push(mappedData as T);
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
    errors: [...rawResult.errors]
  };
  
  for (let i = 0; i < rawResult.data.length; i++) {
    const item = rawResult.data[i];
    const rowNumber = config.startRow! + i;
    
    try {
      const validated = schema.parse(item);
      validatedResult.data.push(validated);
      validatedResult.successCount++;
    } catch (error: any) {
      validatedResult.failureCount++;
      const errorMessage = error.errors
        ? error.errors.map((e: any) => `${e.path.join('.')}: ${e.message}`).join(', ')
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
