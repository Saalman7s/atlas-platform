import * as XLSX from 'xlsx';
import type { ExcelAnalysisResult, DetectedColumn, ColumnType, SheetInfo } from './types';

/**
 * تشخیص نوع داده بر اساس نمونه مقادیر
 */
function detectColumnType(values: any[]): ColumnType {
  const nonEmptyValues = values.filter(v => v !== null && v !== undefined && v !== '');
  
  if (nonEmptyValues.length === 0) return 'string';
  
  // بررسی عدد
  const numericCount = nonEmptyValues.filter(v => !isNaN(Number(v))).length;
  if (numericCount / nonEmptyValues.length > 0.8) return 'number';
  
  // بررسی تاریخ
  const dateCount = nonEmptyValues.filter(v => {
    if (v instanceof Date) return true;
    if (typeof v === 'string') {
      // الگوی تاریخ شمسی: 1403/01/01 یا 1403-01-01
      return /^\d{4}[/-]\d{1,2}[/-]\d{1,2}$/.test(v);
    }
    return false;
  }).length;
  if (dateCount / nonEmptyValues.length > 0.8) return 'date';
  
  // بررسی بولین
  const boolCount = nonEmptyValues.filter(v => {
    const str = String(v).toLowerCase();
    return ['true', 'false', 'yes', 'no', 'بله', 'خیر', '1', '0'].includes(str);
  }).length;
  if (boolCount / nonEmptyValues.length > 0.8) return 'boolean';
  
  return 'string';
}

/**
 * پیدا کردن ردیف هدر (اولین ردیفی که بیشترین ستون‌های پر را دارد)
 */
function findHeaderRow(sheet: XLSX.WorkSheet): number {
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
  let maxFilledColumns = 0;
  let headerRow = 0;
  
  for (let row = range.s.r; row <= Math.min(range.s.r + 10, range.e.r); row++) {
    let filledCount = 0;
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
      const cell = sheet[cellAddress];
      if (cell && cell.v !== null && cell.v !== undefined && cell.v !== '') {
        filledCount++;
      }
    }
    
    if (filledCount > maxFilledColumns) {
      maxFilledColumns = filledCount;
      headerRow = row;
    }
  }
  
  return headerRow;
}

/**
 * تحلیل یک شیت و استخراج اطلاعات
 */
function analyzeSheet(sheet: XLSX.WorkSheet, sheetName: string, sheetIndex: number): SheetInfo {
  if (!sheet['!ref']) {
    return {
      name: sheetName,
      index: sheetIndex,
      totalRows: 0,
      dataStartRow: 0,
      columns: [],
      sampleRows: []
    };
  }
  
  const range = XLSX.utils.decode_range(sheet['!ref']);
  const headerRow = findHeaderRow(sheet);
  const dataStartRow = headerRow + 1;
  
  // استخراج هدرها
  const columns: DetectedColumn[] = [];
  for (let col = range.s.c; col <= range.e.c; col++) {
    const headerCell = sheet[XLSX.utils.encode_cell({ r: headerRow, c: col })];
    if (!headerCell || !headerCell.v) continue;
    
    // جمع‌آوری نمونه مقادیر
    const sampleValues: any[] = [];
    for (let row = dataStartRow; row <= Math.min(dataStartRow + 10, range.e.r); row++) {
      const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];
      if (cell && cell.v !== null && cell.v !== undefined) {
        sampleValues.push(cell.v);
      }
    }
    
    columns.push({
      excelHeader: String(headerCell.v).trim(),
      sheetName,
      sheetIndex,
      columnIndex: col,
      type: detectColumnType(sampleValues),
      sampleValues: sampleValues.slice(0, 3)
    });
  }
  
  // استخراج نمونه ردیف‌ها
  const sampleRows: any[][] = [];
  for (let row = dataStartRow; row <= Math.min(dataStartRow + 4, range.e.r); row++) {
    const rowData: any[] = [];
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];
      rowData.push(cell ? cell.v : null);
    }
    sampleRows.push(rowData);
  }
  
  const totalRows = range.e.r - dataStartRow + 1;
  
  return {
    name: sheetName,
    index: sheetIndex,
    totalRows,
    dataStartRow,
    columns,
    sampleRows
  };
}

/**
 * تحلیل فایل اکسل و استخراج اطلاعات تمام شیت‌ها
 */
export function analyzeExcelFile(file: File | Buffer): Promise<ExcelAnalysisResult> {
  return new Promise((resolve, reject) => {
    const isBrowser = typeof window !== 'undefined' && typeof FileReader !== 'undefined';
    
    const processBuffer = (buffer: ArrayBuffer | Buffer) => {
      try {
        const workbook = XLSX.read(buffer, { type: 'array' });
        
        if (workbook.SheetNames.length === 0) {
          reject(new Error('فایل اکسل خالی است'));
          return;
        }
        
        // تحلیل تمام شیت‌ها
        const sheets: SheetInfo[] = workbook.SheetNames.map((name, index) => {
          const sheet = workbook.Sheets[name];
          return analyzeSheet(sheet, name, index);
        });
        
        // اطلاعات اولین شیت برای سازگاری با کد قبلی
        const firstSheet = sheets[0];
        
        resolve({
          totalRows: firstSheet.totalRows,
          dataStartRow: firstSheet.dataStartRow,
          columns: firstSheet.columns,
          sampleRows: firstSheet.sampleRows,
          sheets
        });
      } catch (error) {
        reject(error);
      }
    };
    
    if (isBrowser && file instanceof File) {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        processBuffer(e.target?.result as ArrayBuffer);
      };
      reader.onerror = () => reject(new Error('خطا در خواندن فایل'));
      reader.readAsArrayBuffer(file);
    } else {
      processBuffer(file as Buffer);
    }
  });
}

/**
 * خواندن تمام داده‌های اکسل بر اساس تنظیمات
 */
export function readExcelData(
  file: File | Buffer,
  startRow: number = 1,
  maxRows?: number,
  sheetName?: string,
  sheetIndex?: number
): Promise<any[][]> {
  return new Promise((resolve, reject) => {
    const isBrowser = typeof window !== 'undefined' && typeof FileReader !== 'undefined';
    
    const processBuffer = (buffer: ArrayBuffer | Buffer) => {
      try {
        const workbook = XLSX.read(buffer, { type: 'array' });
        
        // انتخاب شیت
        let sheet: XLSX.WorkSheet;
        if (sheetName) {
          sheet = workbook.Sheets[sheetName];
          if (!sheet) {
            reject(new Error(`شیت "${sheetName}" یافت نشد`));
            return;
          }
        } else if (sheetIndex !== undefined) {
          const name = workbook.SheetNames[sheetIndex];
          if (!name) {
            reject(new Error(`شیت با ایندکس ${sheetIndex} یافت نشد`));
            return;
          }
          sheet = workbook.Sheets[name];
        } else {
          sheet = workbook.Sheets[workbook.SheetNames[0]];
        }
        
        if (!sheet['!ref']) {
          reject(new Error('شیت خالی است'));
          return;
        }
        
        const range = XLSX.utils.decode_range(sheet['!ref']);
        const endRow = maxRows ? Math.min(startRow + maxRows - 1, range.e.r) : range.e.r;
        
        const data: any[][] = [];
        for (let row = startRow; row <= endRow; row++) {
          const rowData: any[] = [];
          for (let col = range.s.c; col <= range.e.c; col++) {
            const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];
            rowData.push(cell ? cell.v : null);
          }
          data.push(rowData);
        }
        
        resolve(data);
      } catch (error) {
        reject(error);
      }
    };
    
    if (isBrowser && file instanceof File) {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        processBuffer(e.target?.result as ArrayBuffer);
      };
      reader.onerror = () => reject(new Error('خطا در خواندن فایل'));
      reader.readAsArrayBuffer(file);
    } else {
      processBuffer(file as Buffer);
    }
  });
}
