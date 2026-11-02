// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۸) — دادهٔ نمونهٔ دموی حسابداری.
//
// 🔴 قاعدهٔ مطلق: این داده هرگز وارد دیتابیس نمی‌شود — نه seed، نه migration. فقط
// import مستقیم در کامپوننت، همیشه کنار <SampleDataNotice /> یا <ComingSoon />.
// الگو از apps/vakil-yar/lib/sample-data/index.ts گرفته شده.

// ─────────────────────────────────────────────────────────────────────────
// ۱. سرفصل حساب‌ها — کدینگ چهارسطحی نمونه (بخش ۲-۱ سند)
// ─────────────────────────────────────────────────────────────────────────

export type AccountLevel = 'group' | 'kol' | 'moin' | 'tafsili'
export type AccountNature = 'debit' | 'credit'

export interface SampleAccount {
  code: string
  name: string
  level: AccountLevel
  parentCode: string | null
  nature: AccountNature
}

export const sampleChartOfAccounts: SampleAccount[] = [
  // گروه ۱ — دارایی جاری
  { code: '۱', name: 'دارایی جاری', level: 'group', parentCode: null, nature: 'debit' },
  { code: '۱۱', name: 'موجودی نقد و بانک', level: 'kol', parentCode: '۱', nature: 'debit' },
  { code: '۱۱۰۱', name: 'صندوق', level: 'moin', parentCode: '۱۱', nature: 'debit' },
  { code: '۱۱۰۱-۰۰۰۱', name: 'صندوق شعبهٔ مرکزی', level: 'tafsili', parentCode: '۱۱۰۱', nature: 'debit' },
  { code: '۱۱۰۲', name: 'بانک ملت', level: 'moin', parentCode: '۱۱', nature: 'debit' },
  { code: '۱۱۰۲-۰۰۰۱', name: 'بانک ملت — شعبهٔ ولیعصر', level: 'tafsili', parentCode: '۱۱۰۲', nature: 'debit' },
  { code: '۱۲', name: 'حساب‌های دریافتنی', level: 'kol', parentCode: '۱', nature: 'debit' },
  { code: '۱۲۰۱', name: 'مشتریان', level: 'moin', parentCode: '۱۲', nature: 'debit' },
  { code: '۱۲۰۱-۰۰۰۱', name: 'مشتری — فروشگاه رفاه', level: 'tafsili', parentCode: '۱۲۰۱', nature: 'debit' },
  { code: '۱۲۰۲', name: 'چک‌های دریافتنی', level: 'moin', parentCode: '۱۲', nature: 'debit' },
  { code: '۱۳', name: 'موجودی کالا', level: 'kol', parentCode: '۱', nature: 'debit' },
  { code: '۱۳۰۱', name: 'موجودی کالای فروشگاهی', level: 'moin', parentCode: '۱۳', nature: 'debit' },

  // گروه ۲ — دارایی غیرجاری
  { code: '۲', name: 'دارایی غیرجاری', level: 'group', parentCode: null, nature: 'debit' },
  { code: '۲۱', name: 'دارایی ثابت مشهود', level: 'kol', parentCode: '۲', nature: 'debit' },
  { code: '۲۱۰۱', name: 'اثاثه و تجهیزات فروشگاه', level: 'moin', parentCode: '۲۱', nature: 'debit' },
  { code: '۲۱۰۲', name: 'استهلاک انباشتهٔ اثاثه', level: 'moin', parentCode: '۲۱', nature: 'credit' },

  // گروه ۳ — بدهی جاری
  { code: '۳', name: 'بدهی جاری', level: 'group', parentCode: null, nature: 'credit' },
  { code: '۳۱', name: 'حساب‌های پرداختنی', level: 'kol', parentCode: '۳', nature: 'credit' },
  { code: '۳۱۰۱', name: 'تأمین‌کنندگان', level: 'moin', parentCode: '۳۱', nature: 'credit' },
  { code: '۳۱۰۱-۰۰۰۱', name: 'تأمین‌کننده — پخش البرز', level: 'tafsili', parentCode: '۳۱۰۱', nature: 'credit' },
  { code: '۳۱۰۲', name: 'چک‌های پرداختنی', level: 'moin', parentCode: '۳۱', nature: 'credit' },
  { code: '۳۲', name: 'مالیات و عوارض پرداختنی', level: 'kol', parentCode: '۳', nature: 'credit' },
  { code: '۳۲۰۱', name: 'ارزش افزودهٔ پرداختنی', level: 'moin', parentCode: '۳۲', nature: 'credit' },

  // گروه ۴ — بدهی غیرجاری
  { code: '۴', name: 'بدهی غیرجاری', level: 'group', parentCode: null, nature: 'credit' },
  { code: '۴۱', name: 'تسهیلات بلندمدت', level: 'kol', parentCode: '۴', nature: 'credit' },

  // گروه ۵ — حقوق مالکانه
  { code: '۵', name: 'حقوق مالکانه', level: 'group', parentCode: null, nature: 'credit' },
  { code: '۵۱', name: 'سرمایه', level: 'kol', parentCode: '۵', nature: 'credit' },
  { code: '۵۲', name: 'سود (زیان) انباشته', level: 'kol', parentCode: '۵', nature: 'credit' },

  // گروه ۶ — درآمد و هزینه
  { code: '۶', name: 'درآمد و هزینه', level: 'group', parentCode: null, nature: 'credit' },
  { code: '۶۱', name: 'درآمد فروش', level: 'kol', parentCode: '۶', nature: 'credit' },
  { code: '۶۱۰۱', name: 'فروش کالا', level: 'moin', parentCode: '۶۱', nature: 'credit' },
  { code: '۶۲', name: 'بهای تمام‌شدهٔ کالای فروش‌رفته', level: 'kol', parentCode: '۶', nature: 'debit' },
  { code: '۶۳', name: 'هزینه‌های عملیاتی', level: 'kol', parentCode: '۶', nature: 'debit' },
  { code: '۶۳۰۱', name: 'هزینهٔ حقوق و دستمزد', level: 'moin', parentCode: '۶۳', nature: 'debit' },
  { code: '۶۳۰۲', name: 'هزینهٔ اجاره', level: 'moin', parentCode: '۶۳', nature: 'debit' },
]

// ─────────────────────────────────────────────────────────────────────────
// ۲. اسناد حسابداری — ۸ سند نمونه، هر کدام متوازن (بخش ۲-۲ سند)
// ─────────────────────────────────────────────────────────────────────────

export type JournalEntryStatus = 'DRAFT' | 'REVIEWED' | 'APPROVED' | 'FINAL'

export const JOURNAL_STATUS_LABEL: Record<JournalEntryStatus, string> = {
  DRAFT: 'پیش‌نویس',
  REVIEWED: 'بررسی‌شده',
  APPROVED: 'تأییدشده',
  FINAL: 'قطعی‌شده',
}

export interface SampleJournalLine {
  accountCode: string
  accountName: string
  debit: number
  credit: number
  description?: string
}

export interface SampleJournalEntry {
  id: string
  number: number
  date: string // ISO — با toJalali نمایش داده می‌شود
  description: string
  status: JournalEntryStatus
  lines: SampleJournalLine[]
}

function entryTotal(entry: SampleJournalEntry, side: 'debit' | 'credit') {
  return entry.lines.reduce((sum, l) => sum + l[side], 0)
}

// 🔴 ledger samples — already ریال, do not ×10 (OQ-12 exception, PACK §«۲»)
export const sampleJournalEntries: SampleJournalEntry[] = [
  {
    id: 'je-1',
    number: 1,
    date: '2026-08-31T06:00:00.000Z',
    description: 'سند افتتاحیهٔ دورهٔ مالی ۱۴۰۵',
    status: 'FINAL',
    lines: [
      { accountCode: '۱۱۰۱-۰۰۰۱', accountName: 'صندوق شعبهٔ مرکزی', debit: 120_000_000, credit: 0 },
      { accountCode: '۱۱۰۲-۰۰۰۱', accountName: 'بانک ملت — شعبهٔ ولیعصر', debit: 480_000_000, credit: 0 },
      { accountCode: '۱۳۰۱', accountName: 'موجودی کالای فروشگاهی', debit: 950_000_000, credit: 0 },
      { accountCode: '۵۱', accountName: 'سرمایه', debit: 0, credit: 1_550_000_000 },
    ],
  },
  {
    id: 'je-2',
    number: 2,
    date: '2026-09-02T06:00:00.000Z',
    description: 'فروش نقدی روز — پیوست فاکتور شمارهٔ ۱۰۴۲',
    status: 'FINAL',
    lines: [
      { accountCode: '۱۱۰۱-۰۰۰۱', accountName: 'صندوق شعبهٔ مرکزی', debit: 84_500_000, credit: 0 },
      { accountCode: '۶۱۰۱', accountName: 'فروش کالا', debit: 0, credit: 84_500_000 },
    ],
  },
  {
    id: 'je-3',
    number: 3,
    date: '2026-09-03T06:00:00.000Z',
    description: 'بهای تمام‌شدهٔ کالای فروش‌رفته — روز ۱۴۰۵/۰۶/۱۲',
    status: 'FINAL',
    lines: [
      { accountCode: '۶۲', accountName: 'بهای تمام‌شدهٔ کالای فروش‌رفته', debit: 58_000_000, credit: 0 },
      { accountCode: '۱۳۰۱', accountName: 'موجودی کالای فروشگاهی', debit: 0, credit: 58_000_000 },
    ],
  },
  {
    id: 'je-4',
    number: 4,
    date: '2026-09-05T06:00:00.000Z',
    description: 'خرید کالا از تأمین‌کننده — پخش البرز، ۳۰ روزه',
    status: 'APPROVED',
    lines: [
      { accountCode: '۱۳۰۱', accountName: 'موجودی کالای فروشگاهی', debit: 210_000_000, credit: 0 },
      { accountCode: '۳۱۰۱-۰۰۰۱', accountName: 'تأمین‌کننده — پخش البرز', debit: 0, credit: 210_000_000 },
    ],
  },
  {
    id: 'je-5',
    number: 5,
    date: '2026-09-08T06:00:00.000Z',
    description: 'دریافت چک از مشتری فروشگاه رفاه بابت تسویهٔ حساب',
    status: 'APPROVED',
    lines: [
      { accountCode: '۱۲۰۲', accountName: 'چک‌های دریافتنی', debit: 65_000_000, credit: 0 },
      { accountCode: '۱۲۰۱-۰۰۰۱', accountName: 'مشتری — فروشگاه رفاه', debit: 0, credit: 65_000_000 },
    ],
  },
  {
    id: 'je-6',
    number: 6,
    date: '2026-09-10T06:00:00.000Z',
    description: 'پرداخت حقوق شهریور پرسنل فروشگاه',
    status: 'REVIEWED',
    lines: [
      { accountCode: '۶۳۰۱', accountName: 'هزینهٔ حقوق و دستمزد', debit: 145_000_000, credit: 0 },
      { accountCode: '۱۱۰۲-۰۰۰۱', accountName: 'بانک ملت — شعبهٔ ولیعصر', debit: 0, credit: 145_000_000 },
    ],
  },
  {
    id: 'je-7',
    number: 7,
    date: '2026-09-12T06:00:00.000Z',
    description: 'پرداخت اجارهٔ ماهانهٔ شعبه',
    status: 'REVIEWED',
    lines: [
      { accountCode: '۶۳۰۲', accountName: 'هزینهٔ اجاره', debit: 90_000_000, credit: 0 },
      { accountCode: '۱۱۰۲-۰۰۰۱', accountName: 'بانک ملت — شعبهٔ ولیعصر', debit: 0, credit: 90_000_000 },
    ],
  },
  {
    id: 'je-8',
    number: 8,
    date: '2026-09-14T06:00:00.000Z',
    description: 'صدور چک پرداختنی بابت تسویهٔ بخشی از بدهی تأمین‌کننده',
    status: 'DRAFT',
    lines: [
      { accountCode: '۳۱۰۱-۰۰۰۱', accountName: 'تأمین‌کننده — پخش البرز', debit: 120_000_000, credit: 0 },
      { accountCode: '۳۱۰۲', accountName: 'چک‌های پرداختنی', debit: 0, credit: 120_000_000 },
    ],
  },
]

// 🔴 ledger aggregates — derived from sampleJournalEntries (already ریال, no ×10)
export function journalEntryTotals(entry: SampleJournalEntry) {
  return { debit: entryTotal(entry, 'debit'), credit: entryTotal(entry, 'credit') }
}

// دفتر روزنامه: همان اسناد، ردیف به ردیف
export interface SampleJournalRow {
  entryNumber: number
  date: string
  accountCode: string
  accountName: string
  description: string
  debit: number
  credit: number
}

export const sampleJournalBook: SampleJournalRow[] = sampleJournalEntries.flatMap((entry) =>
  entry.lines.map((line) => ({
    entryNumber: entry.number,
    date: entry.date,
    accountCode: line.accountCode,
    accountName: line.accountName,
    description: line.description ?? entry.description,
    debit: line.debit,
    credit: line.credit,
  })),
)

// دفتر کل/معین: تجمیع بر مبنای کد حساب
export interface SampleLedgerRow {
  accountCode: string
  accountName: string
  debit: number
  credit: number
  balance: number
}

export function buildLedger(level: 'kol' | 'moin' | 'tafsili'): SampleLedgerRow[] {
  const codeLength = level === 'kol' ? 2 : level === 'moin' ? 4 : undefined
  const totals = new Map<string, SampleLedgerRow>()
  for (const row of sampleJournalBook) {
    const code = codeLength ? row.accountCode.slice(0, codeLength) : row.accountCode
    const account = sampleChartOfAccounts.find((a) => a.code === code)
    if (!account) continue
    const existing = totals.get(code) ?? { accountCode: code, accountName: account.name, debit: 0, credit: 0, balance: 0 }
    existing.debit += row.debit
    existing.credit += row.credit
    existing.balance = existing.debit - existing.credit
    totals.set(code, existing)
  }
  return Array.from(totals.values()).sort((a, b) => a.accountCode.localeCompare(b.accountCode, 'fa'))
}

// ─────────────────────────────────────────────────────────────────────────
// ۳. تراز آزمایشی — ۴ ستونی و ۶ ستونی (بخش ۲-۲ سند)
// ─────────────────────────────────────────────────────────────────────────

export interface TrialBalanceRow4 {
  accountCode: string
  accountName: string
  debit: number
  credit: number
}

export interface TrialBalanceRow6 extends TrialBalanceRow4 {
  openingDebit: number
  openingCredit: number
  closingDebit: number
  closingCredit: number
}

export const sampleTrialBalance4Col: TrialBalanceRow4[] = buildLedger('kol').map((row) => ({
  accountCode: row.accountCode,
  accountName: row.accountName,
  debit: row.debit,
  credit: row.credit,
}))

export const sampleTrialBalance6Col: TrialBalanceRow6[] = sampleTrialBalance4Col.map((row) => {
  const opening = row.accountCode === '۱۱' || row.accountCode === '۱۳' || row.accountCode === '۵۱'
  const openingAmount = opening ? Math.round((row.debit + row.credit) * 0.3) : 0
  return {
    ...row,
    openingDebit: row.debit >= row.credit ? openingAmount : 0,
    openingCredit: row.debit < row.credit ? openingAmount : 0,
    closingDebit: row.debit - row.credit > 0 ? row.debit - row.credit + openingAmount : 0,
    closingCredit: row.credit - row.debit > 0 ? row.credit - row.debit + openingAmount : 0,
  }
})

// مراکز هزینه (بخش ۲-۲ سند)
export interface SampleCostCenter {
  id: string
  code: string
  name: string
  periodCost: number
}

export const sampleCostCenters: SampleCostCenter[] = [
  { id: 'cc-1', code: '۱۰۱', name: 'صندوق فروش — شعبهٔ مرکزی', periodCost: 1_450_000_000 },
  { id: 'cc-2', code: '۱۰۲', name: 'انبار مرکزی', periodCost: 620_000_000 },
  { id: 'cc-3', code: '۲۰۱', name: 'اداری و مالی', periodCost: 900_000_000 },
]

// دورهٔ مالی (بخش ۲-۲ سند)
export const sampleFiscalYear = {
  title: 'دورهٔ مالی ۱۴۰۵',
  start: '2026-03-21T06:00:00.000Z',
  end: '2027-03-20T06:00:00.000Z',
  status: 'OPEN' as const,
  closingEntriesPosted: false,
}

// ─────────────────────────────────────────────────────────────────────────
// ۴. خزانه‌داری — چک دریافتنی و پرداختنی (بخش ۲-۴ سند)
// ─────────────────────────────────────────────────────────────────────────

export type ChequeStatus = 'IN_COLLECTION' | 'CLEARED' | 'BOUNCED' | 'ON_HAND' | 'ISSUED' | 'PASSED'

export const CHEQUE_STATUS_LABEL: Record<ChequeStatus, string> = {
  ON_HAND: 'نزد صندوق',
  IN_COLLECTION: 'در جریان وصول',
  CLEARED: 'وصول‌شده',
  BOUNCED: 'برگشتی',
  ISSUED: 'صادرشده',
  PASSED: 'پاس‌شده',
}

export interface SampleCheque {
  id: string
  number: string
  party: string
  bank: string
  amount: number
  dueDate: string
  status: ChequeStatus
}

export const sampleChequesReceivable: SampleCheque[] = [
  { id: 'cr-1', number: '۱۲۳۴۵۶', party: 'فروشگاه رفاه', bank: 'بانک ملی', amount: 650_000_000, dueDate: '2026-09-25T06:00:00.000Z', status: 'IN_COLLECTION' },
  { id: 'cr-2', number: '۱۲۳۴۵۷', party: 'سوپرمارکت آفتاب', bank: 'بانک سپه', amount: 420_000_000, dueDate: '2026-09-30T06:00:00.000Z', status: 'ON_HAND' },
  { id: 'cr-3', number: '۱۲۳۴۵۸', party: 'فروشگاه زنجیره‌ای پیروزی', bank: 'بانک تجارت', amount: 1_180_000_000, dueDate: '2026-10-10T06:00:00.000Z', status: 'ON_HAND' },
  { id: 'cr-4', number: '۱۲۳۴۵۹', party: 'مینی‌مارکت سبز', bank: 'بانک ملت', amount: 275_000_000, dueDate: '2026-09-05T06:00:00.000Z', status: 'CLEARED' },
  { id: 'cr-5', number: '۱۲۳۴۶۰', party: 'فروشگاه نوید', bank: 'بانک صادرات', amount: 330_000_000, dueDate: '2026-08-28T06:00:00.000Z', status: 'BOUNCED' },
]

export const sampleChequesPayable: SampleCheque[] = [
  { id: 'cp-1', number: '۹۸۷۶۵۴', party: 'پخش البرز', bank: 'بانک ملت', amount: 1_200_000_000, dueDate: '2026-10-01T06:00:00.000Z', status: 'ISSUED' },
  { id: 'cp-2', number: '۹۸۷۶۵۵', party: 'شرکت پخش مواد غذایی کوروش', bank: 'بانک ملت', amount: 880_000_000, dueDate: '2026-09-20T06:00:00.000Z', status: 'ISSUED' },
  { id: 'cp-3', number: '۹۸۷۶۵۶', party: 'اجارهٔ ملک شعبه', bank: 'بانک ملت', amount: 900_000_000, dueDate: '2026-09-01T06:00:00.000Z', status: 'PASSED' },
  { id: 'cp-4', number: '۹۸۷۶۵۷', party: 'پخش البرز', bank: 'بانک ملت', amount: 550_000_000, dueDate: '2026-11-01T06:00:00.000Z', status: 'ISSUED' },
]

// ─────────────────────────────────────────────────────────────────────────
// ۵. صورت‌های مالی — خلاصه (بخش ۲-۹ سند)
// ─────────────────────────────────────────────────────────────────────────

export interface FinancialLineItem {
  title: string
  amount: number
}

export const sampleBalanceSheet = {
  asOf: '2026-09-16T06:00:00.000Z',
  assets: [
    { title: 'موجودی نقد و بانک', amount: 6_150_000_000 },
    { title: 'حساب‌های دریافتنی', amount: 1_720_000_000 },
    { title: 'موجودی کالا', amount: 11_020_000_000 },
    { title: 'دارایی ثابت (خالص)', amount: 2_400_000_000 },
  ] as FinancialLineItem[],
  liabilities: [
    { title: 'حساب‌های پرداختنی', amount: 3_300_000_000 },
    { title: 'مالیات و عوارض پرداختنی', amount: 450_000_000 },
  ] as FinancialLineItem[],
  equity: [
    { title: 'سرمایه', amount: 15_500_000_000 },
    { title: 'سود انباشتهٔ دوره', amount: 2_040_000_000 },
  ] as FinancialLineItem[],
}

export const sampleIncomeStatement = {
  period: { from: '2026-08-23T06:00:00.000Z', to: '2026-09-16T06:00:00.000Z' },
  revenue: [{ title: 'فروش کالا', amount: 845_000_000 * 24 }] as FinancialLineItem[],
  costOfGoodsSold: [{ title: 'بهای تمام‌شدهٔ کالای فروش‌رفته', amount: 580_000_000 * 24 }] as FinancialLineItem[],
  operatingExpenses: [
    { title: 'هزینهٔ حقوق و دستمزد', amount: 1_450_000_000 },
    { title: 'هزینهٔ اجاره', amount: 900_000_000 },
  ] as FinancialLineItem[],
}

// ─────────────────────────────────────────────────────────────────────────
// ۶. سامانهٔ مؤدیان — صف ارسال (بخش ۲-۳ سند)
// ─────────────────────────────────────────────────────────────────────────

export type TaxInvoiceStatus = 'SENT' | 'CONFIRMED' | 'ERROR'

export const TAX_INVOICE_STATUS_LABEL: Record<TaxInvoiceStatus, string> = {
  SENT: 'ارسال‌شده',
  CONFIRMED: 'تأییدشده',
  ERROR: 'خطا',
}

export interface SampleTaxInvoice {
  id: string
  invoiceNumber: string
  uniqueTaxId: string
  buyer: string
  amount: number
  submittedAt: string
  status: TaxInvoiceStatus
  errorMessage?: string
}

export const sampleTaxQueue: SampleTaxInvoice[] = [
  { id: 'tq-1', invoiceNumber: '۱۰۴۲', uniqueTaxId: '۱-۴۰۵۰۶۱۲۳۴۵۶۷۸۹۱۲۳۴۵۶۷۸۹', buyer: 'مشتری نقدی', amount: 845_000_000, submittedAt: '2026-09-02T07:00:00.000Z', status: 'CONFIRMED' },
  { id: 'tq-2', invoiceNumber: '۱۰۴۳', uniqueTaxId: '۱-۴۰۵۰۶۱۲۳۴۵۶۷۸۹۱۲۳۴۵۶۷۹۰', buyer: 'فروشگاه رفاه', amount: 650_000_000, submittedAt: '2026-09-03T07:00:00.000Z', status: 'CONFIRMED' },
  { id: 'tq-3', invoiceNumber: '۱۰۴۴', uniqueTaxId: '۱-۴۰۵۰۶۱۲۳۴۵۶۷۸۹۱۲۳۴۵۶۷۹۱', buyer: 'مشتری نقدی', amount: 123_000_000, submittedAt: '2026-09-05T07:00:00.000Z', status: 'SENT' },
  { id: 'tq-4', invoiceNumber: '۱۰۴۵', uniqueTaxId: '—', buyer: 'سوپرمارکت آفتاب', amount: 420_000_000, submittedAt: '2026-09-06T07:00:00.000Z', status: 'ERROR', errorMessage: 'شناسهٔ ملی خریدار نامعتبر است' },
  { id: 'tq-5', invoiceNumber: '۱۰۴۶', uniqueTaxId: '۱-۴۰۵۰۶۱۲۳۴۵۶۷۸۹۱۲۳۴۵۶۷۹۲', buyer: 'مشتری نقدی', amount: 87_500_000, submittedAt: '2026-09-08T07:00:00.000Z', status: 'CONFIRMED' },
]

// معاملات فصلی — مادهٔ ۱۶۹
export interface SampleQuarterlyRow {
  id: string
  party: string
  economicCode: string
  type: 'خرید' | 'فروش'
  amount: number
  date: string
}

export const sampleQuarterlyTransactions: SampleQuarterlyRow[] = [
  { id: 'q-1', party: 'پخش البرز', economicCode: '۱۴۱۲۳۴۵۶۷۸۹۱', type: 'خرید', amount: 2_100_000_000, date: '2026-09-05T06:00:00.000Z' },
  { id: 'q-2', party: 'شرکت پخش مواد غذایی کوروش', economicCode: '۱۴۱۲۳۴۵۶۷۸۹۲', type: 'خرید', amount: 880_000_000, date: '2026-08-27T06:00:00.000Z' },
  { id: 'q-3', party: 'فروشگاه رفاه', economicCode: '۱۴۱۲۳۴۵۶۷۸۹۳', type: 'فروش', amount: 650_000_000, date: '2026-09-08T06:00:00.000Z' },
  { id: 'q-4', party: 'فروشگاه زنجیره‌ای پیروزی', economicCode: '۱۴۱۲۳۴۵۶۷۸۹۴', type: 'فروش', amount: 1_180_000_000, date: '2026-09-01T06:00:00.000Z' },
]

// ─────────────────────────────────────────────────────────────────────────
// ۷. دارایی ثابت (بخش ۲-۷ سند)
// ─────────────────────────────────────────────────────────────────────────

export interface SampleFixedAsset {
  id: string
  name: string
  group: string
  purchaseDate: string
  cost: number
  method: 'خط مستقیم' | 'نزولی'
  usefulLifeYears: number
  monthlyDepreciation: number
  bookValue: number
}

export const sampleFixedAssets: SampleFixedAsset[] = [
  { id: 'fa-1', name: 'یخچال ویترینی صنعتی', group: 'تجهیزات فروشگاهی', purchaseDate: '2025-03-15T06:00:00.000Z', cost: 1_800_000_000, method: 'خط مستقیم', usefulLifeYears: 5, monthlyDepreciation: 30_000_000, bookValue: 1_440_000_000 },
  { id: 'fa-2', name: 'دستگاه کارتخوان و صندوق فروش', group: 'تجهیزات اداری', purchaseDate: '2025-06-01T06:00:00.000Z', cost: 420_000_000, method: 'خط مستقیم', usefulLifeYears: 3, monthlyDepreciation: 11_666_670, bookValue: 280_000_000 },
  { id: 'fa-3', name: 'قفسه‌بندی و ویترین', group: 'اثاثه و دکوراسیون', purchaseDate: '2024-11-10T06:00:00.000Z', cost: 950_000_000, method: 'نزولی', usefulLifeYears: 7, monthlyDepreciation: 15_833_330, bookValue: 680_000_000 },
]

// ─────────────────────────────────────────────────────────────────────────
// ۸. حقوق و دستمزد (بخش ۲-۸ سند)
// ─────────────────────────────────────────────────────────────────────────

export interface SamplePayslip {
  id: string
  name: string
  role: string
  base: number
  bonus: number
  insuranceDeduction: number
  taxDeduction: number
}

export const samplePayroll: SamplePayslip[] = [
  { id: 'ps-1', name: 'محمد رضایی', role: 'مدیر فروشگاه', base: 180_000_000, bonus: 35_000_000, insuranceDeduction: 21_000_000, taxDeduction: 9_000_000 },
  { id: 'ps-2', name: 'سارا احمدی', role: 'صندوق‌دار', base: 96_000_000, bonus: 12_000_000, insuranceDeduction: 11_200_000, taxDeduction: 0 },
  { id: 'ps-3', name: 'علی کریمی', role: 'انباردار', base: 104_000_000, bonus: 15_000_000, insuranceDeduction: 12_100_000, taxDeduction: 0 },
  { id: 'ps-4', name: 'زهرا موسوی', role: 'صندوق‌دار', base: 96_000_000, bonus: 9_000_000, insuranceDeduction: 11_200_000, taxDeduction: 0 },
]

// ─────────────────────────────────────────────────────────────────────────
// ۹. مشتریان (فاز ۸)
// ─────────────────────────────────────────────────────────────────────────

export interface SampleCustomer {
  id: string
  name: string
  phone: string
  totalPurchases: number
  openBalance: number
  lastPurchaseAt: string
}

export const sampleCustomers: SampleCustomer[] = [
  { id: 'cu-1', name: 'فروشگاه رفاه', phone: '021-88451200', totalPurchases: 4_120_000_000, openBalance: 650_000_000, lastPurchaseAt: '2026-09-08T06:00:00.000Z' },
  { id: 'cu-2', name: 'سوپرمارکت آفتاب', phone: '021-77123456', totalPurchases: 2_100_000_000, openBalance: 420_000_000, lastPurchaseAt: '2026-09-06T06:00:00.000Z' },
  { id: 'cu-3', name: 'فروشگاه زنجیره‌ای پیروزی', phone: '021-66908800', totalPurchases: 8_900_000_000, openBalance: 1_180_000_000, lastPurchaseAt: '2026-09-01T06:00:00.000Z' },
  { id: 'cu-4', name: 'مینی‌مارکت سبز', phone: '021-22334455', totalPurchases: 1_450_000_000, openBalance: 0, lastPurchaseAt: '2026-09-05T06:00:00.000Z' },
]

// ─────────────────────────────────────────────────────────────────────────
// ۱۰. ووکامرس — لاگ همگام‌سازی (بخش ۶ سند)
// ─────────────────────────────────────────────────────────────────────────

export type SyncStatus = 'OK' | 'ERROR'

export interface SampleSyncLogRow {
  id: string
  at: string
  direction: 'ورود سفارش' | 'خروج موجودی' | 'خروج قیمت'
  entity: string
  status: SyncStatus
  message: string
}

export const sampleWooCommerceSyncLog: SampleSyncLogRow[] = [
  { id: 'sl-1', at: '2026-09-16T05:40:00.000Z', direction: 'خروج موجودی', entity: 'شامپو بدن گلرنگ ۴۰۰ میلی', status: 'OK', message: 'موجودی به ۱۲ عدد به‌روزرسانی شد' },
  { id: 'sl-2', at: '2026-09-16T05:38:00.000Z', direction: 'ورود سفارش', entity: 'سفارش #WC-2231', status: 'OK', message: 'فاکتور در بازار ساخته شد' },
  { id: 'sl-3', at: '2026-09-16T05:20:00.000Z', direction: 'خروج قیمت', entity: 'برنج طارم درجه‌یک ۱۰ کیلویی', status: 'ERROR', message: 'SKU در سایت ووکامرس یافت نشد' },
  { id: 'sl-4', at: '2026-09-16T04:55:00.000Z', direction: 'ورود سفارش', entity: 'سفارش #WC-2230', status: 'OK', message: 'فاکتور در بازار ساخته شد' },
]

// ─────────────────────────────────────────────────────────────────────────
// ۱۱. داشبورد مالی — سری‌های نموداری برای کارت‌های بدون بک‌اند
// ─────────────────────────────────────────────────────────────────────────

export const sampleFinancialRatios = [
  { label: 'نسبت جاری', value: '۱٫۸۵', hint: 'دارایی جاری / بدهی جاری' },
  { label: 'نسبت آنی', value: '۰٫۶۲', hint: 'بدون احتساب موجودی کالا' },
  { label: 'حاشیهٔ سود ناخالص', value: '٪۳۱', hint: 'سود ناخالص / فروش' },
  { label: 'گردش موجودی کالا', value: '۴٫۲', hint: 'بار در سال' },
]

export const sampleCashFlowForecast = [
  { label: 'هفتهٔ جاری', inflow: 3_400_000_000, outflow: 2_100_000_000 },
  { label: 'هفتهٔ آینده', inflow: 2_900_000_000, outflow: 2_600_000_000 },
  { label: '۳۰ روز', inflow: 11_500_000_000, outflow: 9_400_000_000 },
  { label: '۶۰ روز', inflow: 20_500_000_000, outflow: 17_800_000_000 },
]

export const sampleTopDebtors = sampleCustomers
  .filter((c) => c.openBalance > 0)
  .sort((a, b) => b.openBalance - a.openBalance)

export const sampleUpcomingCheques = [...sampleChequesReceivable, ...sampleChequesPayable]
  .filter((c) => c.status === 'ON_HAND' || c.status === 'IN_COLLECTION' || c.status === 'ISSUED')
  .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
