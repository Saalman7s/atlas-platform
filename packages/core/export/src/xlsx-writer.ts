import * as XLSX from 'xlsx'
import { exportColumnHeader, type ExportColumn, type ExportTable } from './types'

/** الگوی نمایش عدد در سلول‌های مبلغی — جداکنندهٔ هزارگان، بدون رقم اعشار. */
const AMOUNT_NUMBER_FORMAT = '#,##0'

/**
 * یک مقدار رشته‌ای ستون `amount` را دقیقاً یک‌بار به عدد تبدیل می‌کند (ت۴۳) و در صورت
 * خارج‌بودن از محدودهٔ صحیح ایمن جاوااسکریپت خطا می‌دهد — نه اینکه بی‌صدا گرد کند.
 * گرد شدن بی‌صدا در یک خروجی حسابداری همان خطایی است که این قاعده برای جلوگیری از آن
 * وجود دارد.
 */
function toSafeAmount(raw: string, columnKey: string): number {
  const value = Number(raw)
  if (!Number.isFinite(value)) {
    throw new RangeError(`export: ستون «${columnKey}» مقدار عددی معتبر نیست: ${raw}`)
  }
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(
      `export: مقدار ستون «${columnKey}» از محدودهٔ عدد صحیح ایمن (Number.MAX_SAFE_INTEGER) فراتر است: ${raw}`,
    )
  }
  return value
}

function headerRow(columns: ExportColumn[]): string[] {
  return columns.map((column) => exportColumnHeader(column))
}

function dataRow(columns: ExportColumn[], record: Record<string, string | null>): string[] {
  return columns.map((column) => record[column.key] ?? '')
}

/** کاراکترهایی که اکسل در نام شیت مجاز نمی‌داند — نشان آب فراخوان ممکن است هرکدام را داشته باشد. */
const INVALID_SHEET_NAME_CHARS = /[\\/?*[\]:]/g

/** نام پایهٔ شیت — بدون نشان آب، دقیقاً همان چیزی که پیش از این کارت بود. */
const BASE_SHEET_NAME = 'گزارش'

/**
 * نام شیت را می‌سازد — بدون `watermark` دقیقاً `BASE_SHEET_NAME` قبلی (ت۵۴، ردیف ۲: بدون
 * نشان آب هیچ چیز عوض نمی‌شود). با `watermark`، متن به‌عنوان پیشوند اضافه می‌شود؛
 * کاراکترهای غیرمجاز اکسل در نام شیت حذف می‌شوند و نتیجه به سقف ۳۱ کاراکتری اکسل کوتاه
 * می‌شود — بدون این پاک‌سازی یک نشان آب حاوی `/` یا `:` کل نوشتن فایل را می‌شکند، نه فقط
 * نام شیت را.
 */
function xlsxSheetName(table: ExportTable): string {
  if (!table.watermark) return BASE_SHEET_NAME
  const prefix = table.watermark.replace(INVALID_SHEET_NAME_CHARS, ' ').trim()
  const name = prefix ? `${prefix} ${BASE_SHEET_NAME}` : BASE_SHEET_NAME
  return name.slice(0, 31)
}

/**
 * `ExportTable` را به یک workbook تک‌شیتی اکسل تبدیل می‌کند. چیدمان شیت: در صورت وجود
 * `watermark` یک ردیف بنر ادغام‌شده (ت۵۴) روی همهٔ ستون‌ها، سپس عنوان، هر خط `subtitle`
 * (ت۳۹ — بازه، دفتر، مبنای وضعیت، واحد)، سپس سرستون‌ها، ردیف‌های داده و در صورت وجود ردیف
 * جمع. ستون‌های `amount` سلول عددی واقعی می‌گیرند (ت۴۳)؛ ستون‌های `code` و `text` رشته‌ای
 * باقی می‌مانند — دقیقاً همان چیزی که ورودی `Record<string, string | null>` از قبل هست، پس
 * کد حسابی با صفرهای پیشرو در اکسل حذف نمی‌شود.
 */
export function buildXlsxBuffer(table: ExportTable): Uint8Array {
  const aoa: string[][] = []
  const watermarkRowIndex = table.watermark ? aoa.push([table.watermark]) - 1 : null
  aoa.push([table.title])
  for (const line of table.subtitle ?? []) {
    aoa.push([line])
  }
  aoa.push(headerRow(table.columns))
  const firstDataRowIndex = aoa.length
  for (const row of table.rows) {
    aoa.push(dataRow(table.columns, row))
  }
  const footerRowIndex = table.footer ? aoa.length : null
  if (table.footer) {
    aoa.push(dataRow(table.columns, table.footer))
  }

  const worksheet = XLSX.utils.aoa_to_sheet(aoa)

  table.columns.forEach((column, columnIndex) => {
    if (column.type !== 'amount') return

    table.rows.forEach((row, rowOffset) => {
      const raw = row[column.key]
      if (raw == null) return
      const address = XLSX.utils.encode_cell({ r: firstDataRowIndex + rowOffset, c: columnIndex })
      worksheet[address] = { t: 'n', v: toSafeAmount(raw, column.key), z: AMOUNT_NUMBER_FORMAT }
    })

    if (table.footer && footerRowIndex != null) {
      const raw = table.footer[column.key]
      if (raw == null) return
      const address = XLSX.utils.encode_cell({ r: footerRowIndex, c: columnIndex })
      worksheet[address] = { t: 'n', v: toSafeAmount(raw, column.key), z: AMOUNT_NUMBER_FORMAT }
    }
  })

  if (table.columns.some((column) => column.width)) {
    worksheet['!cols'] = table.columns.map((column) => (column.width ? { wch: column.width } : {}))
  }

  if (watermarkRowIndex != null && table.columns.length > 0) {
    // بنر نشان آب یک ردیف ادغام‌شده روی همهٔ ستون‌هاست، بالای سرستون‌ها — هیچ سلولی از آن
    // داخل بازهٔ دادهٔ ستون‌های `amount` نمی‌افتد (ت۴۳)، چون یک ردیف کامل جداست، نه یک
    // مقدار درون یکی از ستون‌های عددی.
    worksheet['!merges'] = [
      ...(worksheet['!merges'] ?? []),
      { s: { r: watermarkRowIndex, c: 0 }, e: { r: watermarkRowIndex, c: table.columns.length - 1 } },
    ]
  }

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, xlsxSheetName(table))

  return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as Uint8Array
}

/** نام فایل امن برای دانلود — بدون کاراکترهای غیرمجاز در نام فایل، با پسوند تاریخ روز. */
export function xlsxFilename(table: ExportTable): string {
  const slug = table.title.trim().replace(/[\\/:*?"<>|\s]+/g, '-') || 'export'
  const isoDate = new Date().toISOString().slice(0, 10)
  return `${slug}-${isoDate}.xlsx`
}
