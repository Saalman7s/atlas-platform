import { analyzeExcelFile, readExcelData } from '@atlas/excel-import'
import type { RawSheet } from './types'

/**
 * همهٔ برگه‌های فایل به شکل سلول‌های خام (ردیف ۰ = اولین ردیف برگه) — هم در مرورگر (wizard) و هم
 * در route سرور. تشخیص سرستون عمداً از `analyzeExcelFile` گرفته نمی‌شود (`detect.ts` → `findHeaderRow`).
 */
export async function readWorkbook(file: File | Buffer): Promise<RawSheet[]> {
  const { sheets } = await analyzeExcelFile(file)
  const result: RawSheet[] = []
  for (const sheet of sheets) {
    const rows = sheet.totalRows > 0 || sheet.columns.length > 0 ? await readExcelData(file, 0, undefined, sheet.name) : []
    result.push({ name: sheet.name, rows })
  }
  return result
}
