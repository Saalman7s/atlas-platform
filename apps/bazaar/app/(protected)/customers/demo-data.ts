// 🔴 دادهٔ نمایشی (illustrative) — همهٔ مشتری‌ها، شماره‌ها و فاکتورهای این فایل ساختگی‌اند.
// هیچ‌کدام به آدم یا کسب‌وکار واقعی اشاره نمی‌کنند و هیچ شمارهٔ تلفن واقعی این‌جا نیست
// (همه در قالب `0912 000 xxxx`). این فایل فقط برای دموی مشتری است.
//
// 🔴 دادهٔ واقعی مشتری منتظر تصمیم حریم خصوصی فاز ۸ روادمپ است و تا آن تصمیم گرفته
// نشود جایی ذخیره نمی‌شود: این فایل نه seed است، نه migration، نه API — هیچ ردیفی از
// آن وارد دیتابیس نمی‌شود. به همین دلیل هیچ فیلد شناسایی هویت (شمارهٔ شناسایی،
// تصویر مدارک، تشخیص متن از تصویر) در این‌جا وجود ندارد و اضافه هم نمی‌شود.
//
// Source (الگوی ماژول دادهٔ نمونه): apps/bazaar/lib/sample-data/index.ts
// تفاوت عمدی با آن ماژول: این‌جا عددها «محاسبه‌شده»اند نه تایپ‌شده — مانده هر مشتری
// همیشه Σ(amount − paid) فاکتورهای خودش است، پس عددهای دمو هرگز با هم نمی‌خوانند نشوند.

import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import type {
  CustomerGroup,
  CustomerKind,
  CustomerListResult,
  CustomersKpi,
  DemoCustomer,
  DemoCustomerWithInvoices,
  DemoInvoice,
  DemoInvoiceChannel,
  DemoInvoiceStatus,
} from './types'

/**
 * با `false` شدنِ این مقدار، نشان «داده‌ی نمایشی» از سرصفحهٔ صفحه‌ها برداشته می‌شود.
 * تنها سوئیچ صداقتِ این پوسته — تا وقتی داده ساختگی است، `true` می‌ماند.
 */
export const DEMO_MODE = true

// ─────────────────────────────────────────────────────────────────────────
// ۱. لنگر زمانی — تاریخ‌ها نسبی‌اند تا دمو هیچ‌وقت «کهنه» دیده نشود
// ─────────────────────────────────────────────────────────────────────────

const DAY_MS = 86_400_000
/** تهران = UTC+03:30 (بازار شعبهٔ خارج از ایران ندارد؛ ثابت است) */
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000

/**
 * نیمه‌شب «امروز» به وقت تهران، برحسب میلی‌ثانیهٔ UTC.
 *
 * ⚠️ گرانِ‌بندی عمداً روزانه است، نه لحظه‌ای: اگر لنگر `Date.now()` خام بود، HTML ی که
 * سرور رندر می‌کند و آن‌چه مرورگر در hydration می‌سازد دو عدد مختلف می‌شدند و React
 * خطای hydration mismatch می‌داد. با نیمه‌شب تهران، هر دو سمت در یک شبانه‌روز به یک
 * عدد می‌رسند — و محاسبه با آفست ثابت انجام می‌شود، پس به timezone ماشین سرور هم
 * وابسته نیست.
 */
function tehranMidnightUtc(nowMs: number): number {
  return Math.floor((nowMs + TEHRAN_OFFSET_MS) / DAY_MS) * DAY_MS - TEHRAN_OFFSET_MS
}

const ANCHOR_MS = tehranMidnightUtc(Date.now())

/** `n` روز پیش، ساعت ۱۰ صبح تهران (دور از مرز روز، تا toJalali هیچ‌وقت یک روز نلغزد). */
function daysAgoIso(n: number): string {
  return new Date(ANCHOR_MS - n * DAY_MS + 6.5 * 60 * 60 * 1000).toISOString()
}

// ─────────────────────────────────────────────────────────────────────────
// ۲. مولد قطعی (deterministic) — همان ورودی، همیشه همان خروجی
// ─────────────────────────────────────────────────────────────────────────

/**
 * mulberry32 — یک PRNG کوچک و قطعی. دلیل استفاده: ۲۵ مشتری × ۳ تا ۱۲ فاکتور حدود
 * ۱۹۰ ردیف می‌شود؛ تایپ دستی‌شان هم خسته‌کننده است هم مستعد ناسازگاری عددی. با seed
 * ثابت، خروجی روی سرور و مرورگر یکی است (شرط لازم hydration) و بین دو اجرا هم عوض
 * نمی‌شود، یعنی دمو هر بار همان اعداد را نشان می‌دهد.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** گرد کردن مبلغ (ریال) به نزدیک‌ترین ضریب — قیمت واقعی فروشگاه رقم خرد ندارد.
 *  کارت ۰۹ ریال (OQ-12 = الف): پلهٔ ۵۰٬۰۰۰ تومانیِ صدازننده‌ها هم ×۱۰ شد؛ اگر پله
 *  سر جای خودش می‌ماند، `roundTo` خروجی را دقیقاً ۱۰ برابرِ امروز تحویل نمی‌داد و
 *  مانده و وضعیت پرداخت هر مشتری دمو با امروز یکی در نمی‌آمد. */
function roundTo(value: number, step: number): number {
  return Math.max(step, Math.round(value / step) * step)
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

/** ارقام فارسی برای شمارهٔ فاکتور و برچسب سال (بدون Intl، تا خروجی قطعی بماند). */
function toFaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)])
}

// ─────────────────────────────────────────────────────────────────────────
// ۳. مشخصات مشتری‌ها — تنها بخش «دست‌چین»؛ بقیه از همین‌ها ساخته می‌شود
// ─────────────────────────────────────────────────────────────────────────

/** رفتار پرداخت مشتری — تعیین می‌کند مانده‌اش بدهکار، بستانکار یا تسویه در بیاید. */
type PaymentBehaviour =
  /** هر فاکتور کامل پرداخت شده → مانده صفر */
  | 'SETTLED'
  /** آخرین فاکتور نیمه‌پرداخت → بدهی کوچک */
  | 'SLOW'
  /** چند فاکتور آخر معوق → بدهی قابل‌توجه */
  | 'DEBTOR'
  /** علی‌الحساب داده → مانده منفی (ما به او بدهکاریم) */
  | 'PREPAID'

interface CustomerSpec {
  id: string
  name: string
  kind: CustomerKind
  group: CustomerGroup
  city: string
  /** فقط رقم‌های `xxxx` انتهای شماره؛ پیشوند ثابت `0912 000` است. */
  phoneSuffix: string
  note?: string
  /** تعداد فاکتور (۳ تا ۱۲ — سقف و کف کارت) */
  invoices: number
  /** میانهٔ سبد خرید به ریال؛ مبلغ هر فاکتور حول آن نوسان می‌کند */
  basket: number
  /** اولین خرید، چند روز پیش */
  firstDaysAgo: number
  /** آخرین خرید، چند روز پیش */
  lastDaysAgo: number
  behaviour: PaymentBehaviour
}

const CUSTOMER_SPECS: CustomerSpec[] = [
  // ── حقوقی ────────────────────────────────────────────────────────────
  { id: 'cu-01', name: 'هایپرمارکت کوشا', kind: 'BUSINESS', group: 'WHOLESALE', city: 'تهران', phoneSuffix: '2001', note: 'تحویل روزهای شنبه و سه‌شنبه، بارگیری از انبار مرکزی.', invoices: 12, basket: 620_000_000, firstDaysAgo: 520, lastDaysAgo: 2, behaviour: 'DEBTOR' },
  { id: 'cu-02', name: 'سوپرمارکت آفتاب شرق', kind: 'BUSINESS', group: 'WHOLESALE', city: 'مشهد', phoneSuffix: '2002', invoices: 9, basket: 380_000_000, firstDaysAgo: 430, lastDaysAgo: 5, behaviour: 'SLOW' },
  { id: 'cu-03', name: 'فروشگاه زنجیره‌ای نگین', kind: 'BUSINESS', group: 'WHOLESALE', city: 'کرج', phoneSuffix: '2003', note: 'سفارش را از دفتر مرکزی می‌دهد؛ فاکتور به نام همان دفتر صادر شود.', invoices: 11, basket: 950_000_000, firstDaysAgo: 610, lastDaysAgo: 1, behaviour: 'DEBTOR' },
  { id: 'cu-04', name: 'بازرگانی پویان', kind: 'BUSINESS', group: 'PARTNER', city: 'اصفهان', phoneSuffix: '2004', invoices: 8, basket: 1_200_000_000, firstDaysAgo: 480, lastDaysAgo: 9, behaviour: 'SETTLED' },
  { id: 'cu-05', name: 'پخش سپهر جنوب', kind: 'BUSINESS', group: 'WHOLESALE', city: 'اهواز', phoneSuffix: '2005', note: 'حمل با باربری طرف قرارداد خودش.', invoices: 7, basket: 740_000_000, firstDaysAgo: 350, lastDaysAgo: 14, behaviour: 'DEBTOR' },
  { id: 'cu-06', name: 'مینی‌مارکت سبز', kind: 'BUSINESS', group: 'RETAIL', city: 'تهران', phoneSuffix: '2006', invoices: 6, basket: 95_000_000, firstDaysAgo: 300, lastDaysAgo: 3, behaviour: 'SETTLED' },
  { id: 'cu-07', name: 'کافه‌رستوران ترنج', kind: 'BUSINESS', group: 'RETAIL', city: 'شیراز', phoneSuffix: '2007', invoices: 10, basket: 140_000_000, firstDaysAgo: 400, lastDaysAgo: 6, behaviour: 'SLOW' },
  { id: 'cu-08', name: 'تعاونی مصرف کارکنان', kind: 'BUSINESS', group: 'PARTNER', city: 'اصفهان', phoneSuffix: '2008', note: 'خرید فصلی با علی‌الحساب؛ تسویه پایان هر فصل.', invoices: 5, basket: 1_800_000_000, firstDaysAgo: 260, lastDaysAgo: 21, behaviour: 'PREPAID' },
  { id: 'cu-09', name: 'فروشگاه اینترنتی آسان‌خرید', kind: 'BUSINESS', group: 'PARTNER', city: 'تهران', phoneSuffix: '2009', note: 'سفارش‌ها از ووکامرس می‌آید.', invoices: 12, basket: 260_000_000, firstDaysAgo: 540, lastDaysAgo: 0, behaviour: 'SETTLED' },
  { id: 'cu-10', name: 'نان فانتزی گندم طلایی', kind: 'BUSINESS', group: 'RETAIL', city: 'قم', phoneSuffix: '2010', invoices: 4, basket: 72_000_000, firstDaysAgo: 150, lastDaysAgo: 11, behaviour: 'SETTLED' },

  // ── حقیقی ────────────────────────────────────────────────────────────
  { id: 'cu-11', name: 'محمد رضایی', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'تهران', phoneSuffix: '1001', invoices: 7, basket: 34_000_000, firstDaysAgo: 280, lastDaysAgo: 4, behaviour: 'SETTLED' },
  { id: 'cu-12', name: 'سارا احمدی', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'کرج', phoneSuffix: '1002', invoices: 5, basket: 21_000_000, firstDaysAgo: 190, lastDaysAgo: 8, behaviour: 'SETTLED' },
  { id: 'cu-13', name: 'علی کریمی', kind: 'INDIVIDUAL', group: 'WHOLESALE', city: 'تبریز', phoneSuffix: '1003', note: 'خرده‌فروشی خودش را دارد؛ با قیمت عمده خرید می‌کند.', invoices: 9, basket: 210_000_000, firstDaysAgo: 420, lastDaysAgo: 7, behaviour: 'SLOW' },
  { id: 'cu-14', name: 'زهرا موسوی', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'تهران', phoneSuffix: '1004', invoices: 3, basket: 14_500_000, firstDaysAgo: 95, lastDaysAgo: 12, behaviour: 'SETTLED' },
  { id: 'cu-15', name: 'حسین نوری', kind: 'INDIVIDUAL', group: 'PARTNER', city: 'رشت', phoneSuffix: '1005', note: 'پیگیری وصول با خودش، نه با همکارش.', invoices: 10, basket: 320_000_000, firstDaysAgo: 500, lastDaysAgo: 2, behaviour: 'DEBTOR' },
  { id: 'cu-16', name: 'فاطمه صادقی', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'یزد', phoneSuffix: '1006', invoices: 6, basket: 28_000_000, firstDaysAgo: 240, lastDaysAgo: 19, behaviour: 'SETTLED' },
  { id: 'cu-17', name: 'رضا جعفری', kind: 'INDIVIDUAL', group: 'WHOLESALE', city: 'کرمان', phoneSuffix: '1007', invoices: 8, basket: 175_000_000, firstDaysAgo: 380, lastDaysAgo: 26, behaviour: 'SLOW' },
  { id: 'cu-18', name: 'مریم حسینی', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'اراک', phoneSuffix: '1008', invoices: 4, basket: 19_000_000, firstDaysAgo: 130, lastDaysAgo: 33, behaviour: 'SETTLED' },
  { id: 'cu-19', name: 'امیر شریفی', kind: 'INDIVIDUAL', group: 'PARTNER', city: 'بندرعباس', phoneSuffix: '1009', note: 'بدهی‌اش از فاکتور نسیهٔ اسفند مانده؛ قرار شد چکی بدهد.', invoices: 11, basket: 440_000_000, firstDaysAgo: 560, lastDaysAgo: 3, behaviour: 'DEBTOR' },
  { id: 'cu-20', name: 'نرگس بیگی', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'ساری', phoneSuffix: '1010', note: 'برای سفارش بعدی علی‌الحساب گذاشته.', invoices: 3, basket: 12_500_000, firstDaysAgo: 70, lastDaysAgo: 40, behaviour: 'PREPAID' },
  { id: 'cu-21', name: 'مهدی قاسمی', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'همدان', phoneSuffix: '1011', invoices: 5, basket: 39_000_000, firstDaysAgo: 210, lastDaysAgo: 15, behaviour: 'SETTLED' },
  { id: 'cu-22', name: 'الهام طاهری', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'تهران', phoneSuffix: '1012', invoices: 6, basket: 56_000_000, firstDaysAgo: 230, lastDaysAgo: 1, behaviour: 'SLOW' },
  { id: 'cu-23', name: 'بهرام یوسفی', kind: 'INDIVIDUAL', group: 'WHOLESALE', city: 'زنجان', phoneSuffix: '1013', invoices: 7, basket: 138_000_000, firstDaysAgo: 330, lastDaysAgo: 58, behaviour: 'SETTLED' },
  { id: 'cu-24', name: 'شیما ملکی', kind: 'INDIVIDUAL', group: 'RETAIL', city: 'قزوین', phoneSuffix: '1014', note: 'سه ماه است خرید نکرده — برای تماس پیگیری علامت خورده.', invoices: 4, basket: 26_000_000, firstDaysAgo: 170, lastDaysAgo: 96, behaviour: 'SETTLED' },
  { id: 'cu-25', name: 'کیوان عباسی', kind: 'INDIVIDUAL', group: 'PARTNER', city: 'تهران', phoneSuffix: '1015', invoices: 9, basket: 285_000_000, firstDaysAgo: 470, lastDaysAgo: 6, behaviour: 'DEBTOR' },
]

// ─────────────────────────────────────────────────────────────────────────
// ۴. ساخت فاکتورها از مشخصات
// ─────────────────────────────────────────────────────────────────────────

/** وضعیت فاکتور از عدد مشتق می‌شود؛ هیچ‌جا دستی ست نمی‌شود. */
function deriveStatus(amount: number, paid: number): DemoInvoiceStatus {
  if (paid > amount) return 'PREPAID'
  if (paid <= 0) return 'UNPAID'
  if (paid < amount) return 'PARTIAL'
  return 'PAID'
}

/** مبلغ پرداختی بر اساس رفتار مشتری. `fromNewest` = ۰ یعنی آخرین فاکتور. */
function paidFor(behaviour: PaymentBehaviour, amount: number, fromNewest: number): number {
  switch (behaviour) {
    case 'SETTLED':
      return amount
    case 'SLOW':
      return fromNewest === 0 ? roundTo(amount * 0.4, 500_000) : amount
    case 'DEBTOR':
      if (fromNewest === 0) return 0
      if (fromNewest === 1) return roundTo(amount * 0.35, 500_000)
      if (fromNewest === 2) return roundTo(amount * 0.8, 500_000)
      return amount
    case 'PREPAID':
      return fromNewest === 0 ? amount + roundTo(amount * 0.3, 500_000) : amount
  }
}

function channelFor(spec: CustomerSpec, r: number): DemoInvoiceChannel {
  if (r < 0.12) return 'ONLINE'
  if (spec.group === 'RETAIL') return 'POS'
  return r < 0.55 ? 'FIELD' : 'POS'
}

/** روزهای خرید: نزولی و یکتا، با دو سرِ بازه دقیقاً روی firstDaysAgo و lastDaysAgo. */
function purchaseDays(spec: CustomerSpec, rand: () => number): number[] {
  const n = spec.invoices
  if (n === 1) return [spec.lastDaysAgo]
  const span = spec.firstDaysAgo - spec.lastDaysAgo
  const step = span / (n - 1)
  const days: number[] = []
  for (let i = 0; i < n; i++) {
    if (i === 0) {
      days.push(spec.firstDaysAgo)
    } else if (i === n - 1) {
      days.push(spec.lastDaysAgo)
    } else {
      const jitter = (rand() - 0.5) * step * 0.6
      const raw = Math.round(spec.firstDaysAgo - i * step + jitter)
      // داخل بازه نگه داشته می‌شود تا هیچ فاکتوری از دو سرِ بازه بیرون نزند
      days.push(Math.min(spec.firstDaysAgo - i, Math.max(spec.lastDaysAgo + (n - 1 - i), raw)))
    }
  }
  // تضمین نزولی‌بودن اکید (jitter ممکن است دو تاریخ را روی هم بیندازد)؛ هیچ‌وقت
  // زیر صفر نمی‌رود، چون روز منفی یعنی فاکتوری با تاریخ آینده.
  for (let i = 1; i < days.length; i++) {
    if (days[i] >= days[i - 1]) days[i] = Math.max(0, days[i - 1] - 1)
  }
  return days
}

interface BuiltInvoice extends Omit<DemoInvoice, 'number'> {
  customerId: string
  number: string
}

function buildInvoices(spec: CustomerSpec, specIndex: number): BuiltInvoice[] {
  const rand = mulberry32(0x5eed_0000 + specIndex * 7919)
  const days = purchaseDays(spec, rand)
  const n = spec.invoices
  const wholesale = spec.group !== 'RETAIL'

  return days.map((day, i) => {
    const amount = roundTo(spec.basket * (0.55 + rand()), 500_000)
    const itemCount = wholesale ? 6 + Math.floor(rand() * 22) : 1 + Math.floor(rand() * 9)
    const channel = channelFor(spec, rand())
    const paid = paidFor(spec.behaviour, amount, n - 1 - i)
    return {
      id: `${spec.id}-inv-${String(i + 1).padStart(2, '0')}`,
      customerId: spec.id,
      number: '', // در گام بعد، با ترتیب تاریخ بین همهٔ مشتری‌ها، شماره می‌خورد
      issuedAt: daysAgoIso(day),
      itemCount,
      amount,
      paid,
      status: deriveStatus(amount, paid),
      channel,
      balance: amount - paid,
    }
  })
}

// ساخت همهٔ فاکتورها، سپس شماره‌گذاری سراسری به ترتیب تاریخ — مثل دفتر واقعی فروش،
// شمارهٔ فاکتور با زمان بالا می‌رود، نه با مشتری.
const INVOICES_BY_CUSTOMER = new Map<string, DemoInvoice[]>()
{
  const all = CUSTOMER_SPECS.flatMap((spec, index) => buildInvoices(spec, index))
  all.sort((a, b) => a.issuedAt.localeCompare(b.issuedAt))
  all.forEach((inv, index) => {
    inv.number = toFaDigits(1000 + index)
  })
  for (const spec of CUSTOMER_SPECS) {
    const list = all
      .filter((inv) => inv.customerId === spec.id)
      .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)) // جدیدترین اول
      .map(({ customerId: _customerId, ...inv }) => inv)
    INVOICES_BY_CUSTOMER.set(spec.id, list)
  }
}

// ─────────────────────────────────────────────────────────────────────────
// ۵. جمع‌بندی مشتری — همهٔ عددها از فاکتورها
// ─────────────────────────────────────────────────────────────────────────

const PHONE_PREFIX = '0912 000'

function aggregate(spec: CustomerSpec): DemoCustomerWithInvoices {
  const invoices = INVOICES_BY_CUSTOMER.get(spec.id) ?? []
  const totalPurchases = invoices.reduce((sum, inv) => sum + inv.amount, 0)
  const totalPaid = invoices.reduce((sum, inv) => sum + inv.paid, 0)
  const balance = totalPurchases - totalPaid
  const dates = invoices.map((inv) => inv.issuedAt).sort()

  return {
    id: spec.id,
    name: spec.name,
    kind: spec.kind,
    group: spec.group,
    city: spec.city,
    phone: `${PHONE_PREFIX} ${spec.phoneSuffix}`,
    note: spec.note,
    firstPurchaseAt: dates[0] ?? daysAgoIso(spec.firstDaysAgo),
    lastPurchaseAt: dates[dates.length - 1] ?? daysAgoIso(spec.lastDaysAgo),
    invoiceCount: invoices.length,
    totalPurchases,
    totalPaid,
    balance,
    balanceState: balance > 0 ? 'DEBT' : balance < 0 ? 'CREDIT' : 'SETTLED',
    averageInvoice: invoices.length ? Math.round(totalPurchases / invoices.length) : 0,
    invoices,
  }
}

const DEMO_CUSTOMERS_FULL: DemoCustomerWithInvoices[] = CUSTOMER_SPECS.map(aggregate)

/** فهرست مشتریان بدون فاکتورها — خروجی صفحهٔ فهرست. */
export const demoCustomers: DemoCustomer[] = DEMO_CUSTOMERS_FULL.map(
  ({ invoices: _invoices, ...customer }) => customer,
).sort((a, b) => b.lastPurchaseAt.localeCompare(a.lastPurchaseAt))

/** یک مشتری با فاکتورهایش (کارت ۰۲). `undefined` یعنی شناسه ناشناس. */
export function findDemoCustomer(id: string): DemoCustomerWithInvoices | undefined {
  return DEMO_CUSTOMERS_FULL.find((customer) => customer.id === id)
}

// ─────────────────────────────────────────────────────────────────────────
// ۶. KPI — ماه جاری شمسی و جمع‌های فهرست
// ─────────────────────────────────────────────────────────────────────────

const JALALI_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
]

/**
 * ابتدای ماه جاری شمسی، برحسب میلی‌ثانیهٔ UTC.
 *
 * عمداً با عقب‌رفتن روزبه‌روز از لنگر محاسبه می‌شود و نه با `toGregorian`: آن تابع در
 * `@atlas/persian-date` با `require('react-date-object')` کار می‌کند و خروجی‌اش به
 * timezone ماشین وابسته است — هر دو چیزی که در یک ماژول مشترک سرور/کلاینت دردسر است.
 * حداکثر ۳۱ تکرار، یک‌بار در عمر ماژول.
 */
function jalaliMonthStartMs(anchorMs: number): number {
  const month = getJalaliMonth(new Date(anchorMs))
  let cursor = anchorMs
  for (let i = 0; i < 31; i++) {
    const previous = cursor - DAY_MS
    if (getJalaliMonth(new Date(previous)) !== month) break
    cursor = previous
  }
  return cursor
}

const MONTH_START_MS = jalaliMonthStartMs(ANCHOR_MS)

/** برچسب ماه جاری شمسی، مثل «مهر ۱۴۰۵». */
export const currentJalaliMonthLabel = `${
  JALALI_MONTH_NAMES[getJalaliMonth(new Date(ANCHOR_MS)) - 1]
} ${toFaDigits(getJalaliYear(new Date(ANCHOR_MS)))}`

function buildKpi(customers: DemoCustomer[]): CustomersKpi {
  const monthInvoices = DEMO_CUSTOMERS_FULL.flatMap((customer) =>
    customer.invoices.filter((inv) => new Date(inv.issuedAt).getTime() >= MONTH_START_MS),
  )

  return {
    customerCount: customers.length,
    totalReceivables: customers.reduce((sum, c) => (c.balance > 0 ? sum + c.balance : sum), 0),
    totalCredits: customers.reduce((sum, c) => (c.balance < 0 ? sum - c.balance : sum), 0),
    customersWithDebt: customers.filter((c) => c.balance > 0).length,
    purchasesThisMonth: monthInvoices.reduce((sum, inv) => sum + inv.amount, 0),
    invoicesThisMonth: monthInvoices.length,
    currentMonthLabel: currentJalaliMonthLabel,
  }
}

/** پاسخ کامل صفحهٔ فهرست — شکل همان چیزی که فاز ۸ از API برمی‌گرداند. */
export const demoCustomerList: CustomerListResult = {
  customers: demoCustomers,
  kpi: buildKpi(demoCustomers),
}
