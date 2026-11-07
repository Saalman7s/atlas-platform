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
  timeoutSeconds: number
}

export interface CardPaymentRequest {
  /** مبلغ به **ریال** — همیشه. دستگاه هم ریال می‌گیرد، هیچ تبدیلی در مسیر نیست. */
  amountRial: number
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

// ۰۴ · ۱۴۰۵/۰۸/۱۰ · OQ-11 = ب — این‌جا قبلاً `toDeviceAmount`/`fromDeviceAmount` بود: تبدیل
// بین ریال و واحد پول قدیمی دستگاه. دستگاه هم همیشه ریال می‌گیرد؛ چیزی برای تبدیل نمانده
// و دیگر هم نباید بمانَد. یک ×۱۰ یا ÷۱۰ هر جای این درخت از این به بعد یعنی تلهٔ قدیمی
// واحد پول دوباره برگشته — باگ است، نه «بازگردانی» یک رفتار قدیمی.
