// پوستهٔ نمایشی CRM — کارت ۰۲: صورت‌حساب گردشِ مانده یک مشتری.
//
// 🔴 هیچ دادهٔ تازه‌ای این‌جا ساخته نمی‌شود. تنها ورودی، همان فاکتورهای دمو
// (`DemoCustomerWithInvoices.invoices`) است؛ ردیف‌های «دریافت» از `paid` همان
// فاکتورها مشتق می‌شوند، نه از یک فهرست دست‌نویسِ دوم. دلیلش یک قاعدهٔ ساده است:
// اگر پرداخت‌ها جدا تایپ شوند، مانده پایانی صورت‌حساب روزی با عددِ سرصفحه و
// صفحهٔ فهرست نمی‌خواند — و هیچ‌چیز به اندازهٔ دو عددِ ناسازگار در یک دمو
// بی‌اعتبارکننده نیست.
//
// تضمین حساب‌داری: Σ بدهکار − Σ بستانکار = Σ(amount) − Σ(paid) = `customer.balance`.
// `reconciles` همین را می‌سنجد و کامپوننت، نتیجه‌اش را روی صفحه می‌آورد.
//
// Source (الگوی helper خالصِ کنار صفحه): apps/bazaar/app/(protected)/production/types.ts
// (`inputsTotal` / `outputYield` / `massBalance` — توابع مشتق‌گیر بدون state و بدون I/O)
import type { DemoCustomerWithInvoices, DemoInvoice } from '../../types'

const DAY_MS = 86_400_000
/** تهران = UTC+03:30 */
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000

/**
 * نیمه‌شب «امروز» به وقت تهران.
 *
 * ⚠️ عمداً این‌جا بازنویسی شده و از `demo-data.ts` import نمی‌شود: آن ماژول لنگر
 * زمانی‌اش را export نمی‌کند و مالکیت آن فایل کارت ۰۱ است. دلیل خودِ گرانِ‌بندی
 * روزانه همان دلیل آن‌جاست — اگر سقفِ تاریخ پرداخت `Date.now()` خام بود، HTML
 * سرور و render مرورگر می‌توانستند دو تاریخ مختلف بدهند و hydration بشکند.
 */
function tehranMidnightUtc(nowMs: number): number {
  return Math.floor((nowMs + TEHRAN_OFFSET_MS) / DAY_MS) * DAY_MS - TEHRAN_OFFSET_MS
}

/** سقف تاریخ وصول: امروز، ساعت ۱۳:۰۰ تهران — هیچ پرداختی در آینده ثبت نمی‌شود. */
const PAYMENT_CAP_MS = tehranMidnightUtc(Date.now()) + 9.5 * 60 * 60 * 1000

/** فاصلهٔ ساعتی ردیف دریافت از ردیف فاکتورِ همان روز — تا ترتیب دو ردیف قطعی بماند. */
const SAME_DAY_OFFSET_MS = 3 * 60 * 60 * 1000

export type StatementEntryKind = 'INVOICE' | 'PAYMENT'

export interface StatementEntry {
  id: string
  kind: StatementEntryKind
  /** ISO */
  at: string
  invoiceId: string
  /** شمارهٔ فاکتور مرجع (ارقام فارسی) */
  invoiceNumber: string
  /** تومان — بدهکار شدنِ مشتری (فاکتور) */
  debit: number
  /** تومان — بستانکار شدنِ مشتری (دریافت) */
  credit: number
  /** مانده پس از همین ردیف؛ مثبت = بدهکار، منفی = علی‌الحساب */
  runningBalance: number
  /** شرح کوتاه ردیف — کانال فروش یا نوع وصول */
  detail: string
}

export interface CustomerStatement {
  /** به ترتیب زمانی صعودی — قدیمی‌ترین ردیف اول، مثل دفتر حساب */
  entries: StatementEntry[]
  totalDebit: number
  totalCredit: number
  /** مانده آخرین ردیف (یا صفر، اگر ردیفی نبود) */
  endingBalance: number
  /** مانده پایانی دقیقاً همان عددی است که سرصفحه و فهرست نشان می‌دهند؟ */
  reconciles: boolean
  /** تعداد فاکتورهای بازِ (دارای مانده مثبت) این مشتری */
  openInvoiceCount: number
  /** قدیمی‌ترین فاکتور با مانده مثبت — پایهٔ سنّ بدهی */
  oldestOpenInvoice: DemoInvoice | null
  /** چند روز از تاریخ قدیمی‌ترین فاکتور باز گذشته است (`null` اگر بدهی باز نیست) */
  oldestOpenDays: number | null
}

/**
 * چند روز بعد از فاکتور، پول وصول شده است.
 *
 * قطعی و مشتق از خودِ فاکتور (کانال، وضعیت، تعداد ردیف) — نه تصادفی: دمو باید هر
 * بار همان تاریخ‌ها را نشان بدهد و سرور و مرورگر هم باید به یک عدد برسند.
 * منطقش همان چیزی است که در فروش واقعی هم هست: پای صندوق نقد است، سفارش
 * اینترنتی همان روز تسویه می‌شود، و فروش با بازاریاب چند روز بعد وصول می‌شود.
 */
function paymentLagDays(invoice: DemoInvoice): number {
  if (invoice.status === 'PREPAID') return 0
  switch (invoice.channel) {
    case 'POS':
      return 0
    case 'ONLINE':
      return invoice.status === 'PAID' ? 0 : 3
    case 'FIELD':
      return invoice.status === 'PAID' ? 2 + (invoice.itemCount % 5) : 7 + (invoice.itemCount % 9)
  }
}

/** شرح ردیف دریافت — «نقد پای صندوق»، «درگاه پرداخت»، … */
function paymentDetail(invoice: DemoInvoice): string {
  if (invoice.status === 'PREPAID') return 'علی‌الحساب برای سفارش بعدی'
  switch (invoice.channel) {
    case 'POS':
      return 'نقد پای صندوق'
    case 'ONLINE':
      return 'درگاه پرداخت'
    case 'FIELD':
      return invoice.status === 'PAID' ? 'وصول توسط بازاریاب' : 'وصول بخشی از فاکتور'
  }
}

function paymentIso(invoice: DemoInvoice): string {
  const issuedMs = new Date(invoice.issuedAt).getTime()
  const wanted = issuedMs + paymentLagDays(invoice) * DAY_MS + SAME_DAY_OFFSET_MS
  // سقف: تاریخ وصول هیچ‌وقت از امروز جلوتر نمی‌رود؛ کف: هرگز قبل از خود فاکتور.
  return new Date(Math.max(issuedMs + SAME_DAY_OFFSET_MS, Math.min(wanted, PAYMENT_CAP_MS))).toISOString()
}

/**
 * صورت‌حساب مشتری — یک ردیف برای هر فاکتور و یک ردیف برای هر دریافت.
 *
 * مانده هر ردیف محاسبه می‌شود (تجمعی، از قدیمی به جدید)، پس ردیف آخر همیشه
 * `customer.balance` در می‌آید. فاکتور پرداخت‌نشده ردیف دریافت ندارد.
 */
export function buildCustomerStatement(customer: DemoCustomerWithInvoices): CustomerStatement {
  const entries: StatementEntry[] = []

  for (const invoice of customer.invoices) {
    entries.push({
      id: `${invoice.id}-debit`,
      kind: 'INVOICE',
      at: invoice.issuedAt,
      invoiceId: invoice.id,
      invoiceNumber: invoice.number,
      debit: invoice.amount,
      credit: 0,
      runningBalance: 0,
      detail: `فاکتور فروش · ${invoice.itemCount.toLocaleString('fa-IR')} ردیف`,
    })

    if (invoice.paid > 0) {
      entries.push({
        id: `${invoice.id}-credit`,
        kind: 'PAYMENT',
        at: paymentIso(invoice),
        invoiceId: invoice.id,
        invoiceNumber: invoice.number,
        debit: 0,
        credit: invoice.paid,
        runningBalance: 0,
        detail: paymentDetail(invoice),
      })
    }
  }

  // صعودی به زمان؛ در تساوی زمان، ابتدا فاکتور و بعد دریافت — تا مانده هیچ‌وقت
  // ردیفِ پرداختی را پیش از بدهیِ متناظرش نشان ندهد.
  entries.sort((a, b) => {
    const byTime = a.at.localeCompare(b.at)
    if (byTime !== 0) return byTime
    if (a.kind !== b.kind) return a.kind === 'INVOICE' ? -1 : 1
    return a.invoiceNumber.localeCompare(b.invoiceNumber)
  })

  let running = 0
  let totalDebit = 0
  let totalCredit = 0
  for (const entry of entries) {
    running += entry.debit - entry.credit
    entry.runningBalance = running
    totalDebit += entry.debit
    totalCredit += entry.credit
  }

  const openInvoices = customer.invoices.filter((invoice) => invoice.balance > 0)
  const oldestOpenInvoice = openInvoices.length
    ? openInvoices.reduce((oldest, invoice) =>
        invoice.issuedAt.localeCompare(oldest.issuedAt) < 0 ? invoice : oldest,
      )
    : null

  return {
    entries,
    totalDebit,
    totalCredit,
    endingBalance: running,
    reconciles: running === customer.balance,
    openInvoiceCount: openInvoices.length,
    oldestOpenInvoice,
    oldestOpenDays: oldestOpenInvoice
      ? Math.max(
          0,
          Math.round((PAYMENT_CAP_MS - new Date(oldestOpenInvoice.issuedAt).getTime()) / DAY_MS),
        )
      : null,
  }
}

/** جمع مبلغ و تعداد فاکتور به تفکیک کانال فروش — ردیف‌های «نمای کلی». */
export function channelBreakdown(invoices: DemoInvoice[]) {
  const map = new Map<DemoInvoice['channel'], { count: number; amount: number }>()
  for (const invoice of invoices) {
    const row = map.get(invoice.channel) ?? { count: 0, amount: 0 }
    row.count += 1
    row.amount += invoice.amount
    map.set(invoice.channel, row)
  }
  return [...map.entries()]
    .map(([channel, row]) => ({ channel, ...row }))
    .sort((a, b) => b.amount - a.amount)
}
