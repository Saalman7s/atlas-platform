// پوستهٔ نمایشی CRM (کارت ۰۱ — docs/bazaar/tasks/crm-demo/PACK.md).
//
// 🔴 این شکل‌ها «قرارداد نمایش» صفحهٔ مشتریان‌اند، نه مدل دیتابیس. فاز ۸ روادمپ
// (پروندهٔ مشتری) هنوز تعریف‌نشده است چون تصمیم حریم خصوصی‌اش گرفته نشده؛ پس
// این‌جا هیچ فیلد شناسایی هویت (شمارهٔ شناسایی، تصویر مدارک، …) تعریف نمی‌شود و
// نباید بشود.
// وقتی فاز ۸ باز شد، همین شکل‌ها به پاسخ API نگاشت می‌شوند و فقط بدنهٔ hookها
// عوض می‌شود — کامپوننت‌ها دست‌نخورده می‌مانند.
//
// Source (الگوی فایل types کنار صفحه): apps/bazaar/app/(protected)/invoices/types.ts

/** حقیقی / حقوقی — همان تفکیکی که فاکتور رسمی و مالیات به آن نیاز دارد. */
export type CustomerKind = 'INDIVIDUAL' | 'BUSINESS'

/** گروه قیمتی مشتری — عمده / خرده / همکار. */
export type CustomerGroup = 'WHOLESALE' | 'RETAIL' | 'PARTNER'

/** وضعیت مانده حساب؛ از عدد مانده مشتق می‌شود، دستی نوشته نمی‌شود. */
export type BalanceState = 'DEBT' | 'CREDIT' | 'SETTLED'

/**
 * وضعیت پرداخت فاکتور — از `amount` و `paid` مشتق می‌شود (هیچ‌جا دستی ست نمی‌شود)،
 * تا عددها و برچسب‌های دمو هرگز با هم نخوانند نشوند.
 */
export type DemoInvoiceStatus = 'PAID' | 'PARTIAL' | 'UNPAID' | 'PREPAID'

/** کانال فروش فاکتور — صندوق، فروشگاه اینترنتی، بازاریاب. */
export type DemoInvoiceChannel = 'POS' | 'ONLINE' | 'FIELD'

export interface DemoInvoice {
  id: string
  /** شمارهٔ خوانا (ارقام فارسی) — در دمو با ترتیب تاریخ بین همهٔ مشتری‌ها یکتاست. */
  number: string
  /** ISO؛ نمایش همیشه با toJalali از @atlas/persian-date. */
  issuedAt: string
  itemCount: number
  /** تومان */
  amount: number
  /** تومان — بیشتر از `amount` یعنی علی‌الحساب (مشتری بستانکار می‌شود). */
  paid: number
  status: DemoInvoiceStatus
  channel: DemoInvoiceChannel
  /** مانده همین فاکتور = amount − paid */
  balance: number
}

export interface DemoCustomer {
  id: string
  name: string
  kind: CustomerKind
  group: CustomerGroup
  city: string
  /** شمارهٔ ساختگی، سبک `0912 000 xxxx` — عدد واقعی هیچ‌کس نیست. */
  phone: string
  /** یادداشت فروش — در صفحهٔ جزئیات (کارت ۰۲) دیده می‌شود. */
  note?: string
  /** ISO — تاریخ اولین فاکتور این مشتری (محاسبه‌شده) */
  firstPurchaseAt: string
  /** ISO — تاریخ آخرین فاکتور این مشتری (محاسبه‌شده) */
  lastPurchaseAt: string
  /** تعداد فاکتور (محاسبه‌شده) */
  invoiceCount: number
  /** Σ amount (محاسبه‌شده) */
  totalPurchases: number
  /** Σ paid (محاسبه‌شده) */
  totalPaid: number
  /** Σ (amount − paid) — مثبت: بدهکار، منفی: بستانکار، صفر: تسویه (محاسبه‌شده) */
  balance: number
  balanceState: BalanceState
  /** میانگین مبلغ فاکتور (محاسبه‌شده) */
  averageInvoice: number
}

/** مشتری + فاکتورهایش — خروجی hook جزئیات (کارت ۰۲ همین را می‌خواند). */
export interface DemoCustomerWithInvoices extends DemoCustomer {
  invoices: DemoInvoice[]
}

/** ردیف KPI بالای فهرست — همه از خودِ دادهٔ نمونه محاسبه می‌شوند. */
export interface CustomersKpi {
  customerCount: number
  /** Σ مانده‌های مثبت — مطالبات ما از مشتریان */
  totalReceivables: number
  /** Σ مانده‌های منفی (عدد مثبت گزارش می‌شود) — علی‌الحساب مشتریان نزد ما */
  totalCredits: number
  customersWithDebt: number
  /** Σ مبلغ فاکتورهای ماه جاری شمسی */
  purchasesThisMonth: number
  invoicesThisMonth: number
  /** برچسب ماه جاری شمسی، مثل «مهر ۱۴۰۵» */
  currentMonthLabel: string
}

/** خروجی hook فهرست — شکل پاسخ یک API آیندهٔ فاز ۸ را از قبل دارد. */
export interface CustomerListResult {
  customers: DemoCustomer[]
  kpi: CustomersKpi
}

/** فیلترهای تولبار فهرست. */
export type CustomerGroupFilter = CustomerGroup | 'ALL'
export type BalanceStateFilter = BalanceState | 'ALL'

export interface CustomerListFilters {
  search: string
  group: CustomerGroupFilter
  balance: BalanceStateFilter
}
