import { normalizePersianText } from '@atlas/persian-text'
import { extractInvoiceCells, type InvoiceCell } from './extract-cells'

export interface ParsedInvoiceRow {
  rowIndex: number
  supplierCode: string | null
  rawName: string
  nameNormalized: string
  unit: string | null
  qty: number
  unitPrice: number
  amount: number
  discountAmount: number
  netAmount: number
  /** اگر واحد «بسته» بود و از نام کالا الگوی «بسته N عددی» استخراج شد */
  packQty: number | null
  /** ردیف‌هایی که ستون عددی موردنیاز نداشتند یا رابطهٔ مقدار×قیمت=مبلغ برقرار نبود */
  problem: string | null
}

export interface ParsedInvoice {
  invoiceDate: string | null
  rows: ParsedInvoiceRow[]
}

// نگاشت برچسب دقیق سرستون فارسی -> کلید ستون. «مبلغ» باید دقیقاً همین رشته باشد
// تا با «مبلغ خالص» اشتباه گرفته نشود — برای همین از تطبیق دقیق (نه includes) استفاده می‌شود.
const HEADER_LABEL_TO_KEY: Record<string, string> = {
  'شرح کالا': 'name',
  'ردیف': 'rowNum',
  'مقدار': 'qty',
  'واحد': 'unit',
  'قیمت': 'unitPrice',
  'مبلغ': 'amount',
  'تخفیف مبلغی': 'discountAmount',
  'درصد': 'percent',
  'مبلغ خالص': 'netAmount',
}

const INVOICE_DATE_RE = /^\d{4}\/\d{2}\/\d{2}$/
const PACK_QTY_RE = /بسته\s*(\d+)\s*عددی/
// کل سامانه (Product.purchasePrice، computeSellPrice) ریال ذخیره می‌کند. بیشتر فاکتورهای
// فروشنده هم ریال است؛ بعضی واحد دیگری می‌دهند (فاز ۳ الف-۱) — واحد از فراخوان (کاربر،
// هنگام آپلود) می‌آید، نه حدس زده می‌شود؛ تبدیل همین‌جا و یک‌بار انجام می‌شود، جای دیگری
// آن را دوباره انجام نمی‌دهد.
const RIAL_PER_TOMAN = 10

function toNumber(text: string): number | null {
  const cleaned = text.trim().replace(/,/g, '')
  if (!/^-?\d+$/.test(cleaned)) return null
  return parseInt(cleaned, 10)
}

function buildColumnMap(cells: InvoiceCell[]): Map<number, string> {
  const map = new Map<number, string>()
  for (const cell of cells) {
    const key = HEADER_LABEL_TO_KEY[cell.text]
    if (key) map.set(Math.round(cell.x), key)
  }
  return map
}

function nearestColumnKey(columnMap: Map<number, string>, x: number): string | null {
  let best: string | null = null
  let bestDist = Infinity
  for (const [colX, key] of columnMap) {
    const dist = Math.abs(colX - Math.round(x))
    if (dist < bestDist) {
      bestDist = dist
      best = key
    }
  }
  return bestDist <= 3 ? best : null
}

function parseNameCell(raw: string): { supplierCode: string | null; rawName: string } {
  const idx = raw.indexOf(':')
  let code: string | null = null
  let name = raw
  if (idx !== -1) {
    const left = raw.slice(0, idx).trim()
    // معمولاً کد به‌تنهایی قبل از ':' می‌آید؛ گاهی یک باقیماندهٔ گلیف رمزگشایی‌نشده
    // («-/» و مانند آن) هم بین کد و ':' می‌نشیند — رقم‌های ابتدایی همیشه کد واقعی‌اند
    const leadingDigits = left.match(/^\d+/)
    if (leadingDigits) {
      code = leadingDigits[0]
      name = raw.slice(idx + 1)
    }
  }
  name = name
    .replace(/-\/\/\s*$/, '')
    .replace(/\/\/\s*-\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
  return { supplierCode: code, rawName: name }
}

export type InvoiceCurrency = 'RIAL' | 'TOMAN'

export async function parseInvoicePdf(
  pdfBytes: Uint8Array | Buffer,
  currency: InvoiceCurrency = 'RIAL',
): Promise<ParsedInvoice> {
  const cells = await extractInvoiceCells(pdfBytes)

  let invoiceDate: string | null = null
  for (const cell of cells) {
    if (INVOICE_DATE_RE.test(cell.text)) {
      invoiceDate = cell.text
      break
    }
  }

  const columnMap = buildColumnMap(cells)

  const rowGroups = new Map<string, InvoiceCell[]>()
  const rowOrder: string[] = []
  for (const cell of cells) {
    const key = `${cell.page}:${cell.y.toFixed(1)}`
    let group = rowGroups.get(key)
    if (!group) {
      group = []
      rowGroups.set(key, group)
      rowOrder.push(key)
    }
    group.push(cell)
  }

  const rows: ParsedInvoiceRow[] = []
  let rowIndex = 0

  for (const key of rowOrder) {
    const rowCells = rowGroups.get(key)!
    const byColumn: Record<string, string> = {}
    let hasName = false
    for (const cell of rowCells) {
      const colKey = nearestColumnKey(columnMap, cell.x)
      if (!colKey) continue
      byColumn[colKey] = cell.text
      if (colKey === 'name' && cell.text.includes(':')) hasName = true
    }
    if (!hasName || !('qty' in byColumn)) continue // سرستون یا ردیف غیرکالایی

    const { supplierCode, rawName } = parseNameCell(byColumn.name)
    const qty = toNumber(byColumn.qty ?? '')
    const unitPrice = toNumber(byColumn.unitPrice ?? '')
    const amount = toNumber(byColumn.amount ?? '')
    const discountAmount = toNumber(byColumn.discountAmount ?? '') ?? 0
    const netAmount = toNumber(byColumn.netAmount ?? '') ?? amount ?? 0
    const unit = byColumn.unit?.trim() || null

    let problem: string | null = null
    if (qty === null || unitPrice === null || amount === null) {
      problem = 'ستون عددی این ردیف قابل‌خواندن نبود'
    } else if (qty * unitPrice !== amount) {
      problem = 'رابطهٔ مقدار × قیمت = مبلغ برای این ردیف برقرار نیست'
    }
    if (!rawName) {
      problem = problem ?? 'نام کالا خالی است'
    }

    let packQty: number | null = null
    if (unit === 'بسته') {
      const m = rawName.match(PACK_QTY_RE)
      if (m) packQty = parseInt(m[1], 10)
    }

    // سامانه (Product.purchasePrice، computeSellPrice، پیش‌نمایش) ریال ذخیره می‌کند. اگر فاکتور
    // خودش ریالی بود تبدیلی لازم نیست؛ در غیر این صورت ×۱۰ می‌شود — تبدیل همین‌جا و یک‌بار،
    // تا هیچ مسیر دیگری آن را از یاد نبرد یا دوباره نکند. هر دو حالت دقیق است، رند کردن لازم نیست.
    const toRialAmount = (amountValue: number) =>
      currency === 'RIAL' ? amountValue : amountValue * RIAL_PER_TOMAN

    rowIndex += 1
    rows.push({
      rowIndex,
      supplierCode,
      rawName,
      nameNormalized: normalizePersianText(rawName),
      unit,
      qty: qty ?? 0,
      unitPrice: toRialAmount(unitPrice ?? 0),
      amount: toRialAmount(amount ?? 0),
      discountAmount: toRialAmount(discountAmount),
      netAmount: toRialAmount(netAmount),
      packQty,
      problem,
    })
  }

  return { invoiceDate, rows }
}
