// فاز ۱۱ (docs/bazaar/features/card-reader.md) — مرز کارتخوان.
//
// همهٔ منطق دستگاه پشت این اینترفیس می‌ماند. اگر برند دستگاه یا PSP عوض شد، فقط یک
// درایور جدید کنار بقیه اضافه می‌شود؛ صفحهٔ فروش و route handler دست نمی‌خورند.
//
// ⚠️ مشخصات دقیق دستگاه واقعی هنوز تأیید نشده (قرار است روی شبکه با سعید درآورده شود).
// به همین دلیل درایور پیش‌فرض `MANUAL` است: هیچ اتصال شبکه‌ای برقرار نمی‌شود و اپراتور
// شمارهٔ پیگیری را دستی می‌زند — یعنی دقیقاً رفتار امروز، بدون هیچ ریسک جدید.

export type CardReaderDriverName = 'MANUAL' | 'MOCK' | 'HTTP_JSON' | 'TCP_RAW'

export type CardPaymentStatus = 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'TIMEOUT' | 'UNKNOWN'

export interface CardReaderConfig {
  id: string
  name: string
  driver: CardReaderDriverName
  host: string | null
  port: number | null
  terminalCode: string | null
  merchantCode: string | null
  authToken: string | null
  /** واحد پولی که دستگاه می‌فهمد. تلهٔ ۱۰ برابری — پیش‌فرض ریال است چون اکثر PSPهای ایرانی ریالی‌اند. */
  amountUnit: 'RIAL' | 'TOMAN'
  timeoutSeconds: number
}

export interface CardPaymentRequest {
  /** مبلغ به تومان — همیشه. تبدیل به واحد دستگاه داخل درایور انجام می‌شود. */
  amountToman: number
  /** شناسهٔ یکتای این تلاش پرداخت — پیش از تماس با دستگاه ساخته و ذخیره شده */
  refId: string
  /** شمارهٔ فاکتور، فقط برای نمایش روی دستگاه/رسید اگر پشتیبانی شود */
  invoiceNumber: string
}

export interface CardPaymentResult {
  status: CardPaymentStatus
  /** شمارهٔ پیگیری دستگاه */
  terminalRef?: string | null
  /** چهار رقم آخر کارت */
  cardMask?: string | null
  /** پیام قابل‌نمایش به اپراتور — همیشه فارسی */
  message: string
  /** پاسخ خام دستگاه، برای عیب‌یابی */
  raw?: unknown
}

export interface CardReaderDriver {
  readonly name: CardReaderDriverName
  /**
   * دستگاه را برای دریافت مبلغ صدا می‌زند.
   *
   * ⚠️ قرارداد: این تابع هرگز throw نمی‌کند. هر خطای شبکه/زمان‌بندی به یک
   * `CardPaymentResult` با وضعیت `TIMEOUT` یا `UNKNOWN` تبدیل می‌شود — چون «نمی‌دانیم»
   * با «ناموفق» یکی نیست و تصمیمش با آدم است، نه با کد.
   */
  requestPayment(config: CardReaderConfig, req: CardPaymentRequest): Promise<CardPaymentResult>
}

/**
 * تبدیل تومان به واحدی که دستگاه می‌فهمد.
 *
 * این تابع کوچک عمداً جدا و تست‌شده است: تلهٔ ۱۰ برابری ریال/تومان یک بار در همین
 * پروژه سر فاکتورهای import رخ داده و آن‌جا هم راه‌حل، بردن تبدیل به یک نقطهٔ واحد بود.
 */
export function toDeviceAmount(amountToman: number, unit: 'RIAL' | 'TOMAN'): number {
  const toman = Math.max(0, Math.round(amountToman))
  return unit === 'RIAL' ? toman * 10 : toman
}

/** برعکسش — وقتی دستگاه مبلغ تأییدشده را برمی‌گرداند و باید با فاکتور تطبیق شود. */
export function fromDeviceAmount(deviceAmount: number, unit: 'RIAL' | 'TOMAN'): number {
  const value = Math.max(0, Math.round(deviceAmount))
  return unit === 'RIAL' ? Math.round(value / 10) : value
}
