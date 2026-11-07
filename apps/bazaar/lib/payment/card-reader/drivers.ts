// درایورهای کارتخوان. هر کدام قرارداد `CardReaderDriver` را رعایت می‌کنند: هرگز throw
// نمی‌کنند، و هر ابهامی را به UNKNOWN تبدیل می‌کنند نه FAILED.
import {
  type CardPaymentRequest,
  type CardPaymentResult,
  type CardReaderConfig,
  type CardReaderDriver,
} from './types'

/**
 * ⚠️ محافظ شبکه. درایورهای واقعی فقط وقتی به شبکه دست می‌زنند که این متغیر صریحاً
 * روشن شده باشد. الگویش از `ENABLE_KALAPIX_WATCHERS` گرفته شده — در کالاپیکس یک بار
 * نبودِ همین محافظ باعث یک اکشن زندهٔ ناخواسته شد.
 *
 * پیش‌فرض: خاموش. برای تست با دستگاه واقعی روی همان ماشین صندوق تنظیم می‌شود.
 */
export function isNetworkEnabled(): boolean {
  return process.env.BAZAAR_CARD_READER_NETWORK === '1'
}

/**
 * بدون اتصال — رفتار امروز. اپراتور مبلغ را روی خود دستگاه می‌زند و شمارهٔ پیگیری را
 * دستی وارد می‌کند. این درایور صرفاً می‌گوید «کاری از من برنمی‌آید»، تا صفحهٔ فروش
 * فرم ورود دستی را نشان دهد.
 */
const manualDriver: CardReaderDriver = {
  name: 'MANUAL',
  async requestPayment() {
    return {
      status: 'UNKNOWN',
      message: 'این ترمینال روی حالت دستی است — مبلغ را روی دستگاه بزنید و شمارهٔ پیگیری را وارد کنید.',
    }
  },
}

/**
 * شبیه‌ساز. فقط برای تست جریان صفحهٔ فروش بدون دستگاه واقعی.
 * عمداً هیچ‌وقت به شبکه نمی‌زند و هیچ پولی جابه‌جا نمی‌کند.
 *
 * برای تست مسیرهای خطا: مبلغی که به ۱۳ ختم شود FAILED، به ۹۹ ختم شود TIMEOUT.
 * (عدد دلخواه است؛ نکته این است که مسیر خطا هم بدون دستگاه قابل تمرین باشد.)
 */
const mockDriver: CardReaderDriver = {
  name: 'MOCK',
  async requestPayment(_config, req) {
    await new Promise((resolve) => setTimeout(resolve, 700))
    const last2 = req.amountRial % 100
    if (last2 === 13) {
      return { status: 'FAILED', message: 'شبیه‌ساز: تراکنش ناموفق (موجودی کافی نیست)' }
    }
    if (last2 === 99) {
      return { status: 'TIMEOUT', message: 'شبیه‌ساز: پاسخی از دستگاه نرسید' }
    }
    return {
      status: 'SUCCESS',
      terminalRef: `MOCK${Date.now().toString().slice(-8)}`,
      cardMask: '4242',
      message: 'شبیه‌ساز: پرداخت موفق — هیچ پول واقعی جابه‌جا نشده است',
      raw: { simulated: true, refId: req.refId },
    }
  },
}

/**
 * درگاه REST/JSON روی شبکهٔ محلی.
 *
 * ⚠️ شکل درخواست/پاسخ زیر یک **حدس معقول** است، نه پروتکل تأییدشدهٔ یک PSP مشخص.
 * قرار است فردا با دستگاه واقعی روی شبکه و مستندات سازنده نهایی شود. تا آن موقع
 * `parseHttpResponse` تنها جایی است که باید عوض شود — بقیهٔ زنجیره مستقل از آن است.
 */
const httpJsonDriver: CardReaderDriver = {
  name: 'HTTP_JSON',
  async requestPayment(config, req) {
    if (!isNetworkEnabled()) {
      return {
        status: 'UNKNOWN',
        message:
          'اتصال شبکه‌ای کارتخوان روی این سرور فعال نیست (BAZAAR_CARD_READER_NETWORK). پرداخت را دستی ثبت کنید.',
      }
    }
    if (!config.host) {
      return { status: 'UNKNOWN', message: 'آدرس شبکهٔ دستگاه تنظیم نشده است.' }
    }

    const url = `http://${config.host}:${config.port ?? 8080}/payment`
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), Math.max(5, config.timeoutSeconds) * 1000)

    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(config.authToken ? { Authorization: `Bearer ${config.authToken}` } : {}),
        },
        body: JSON.stringify({
          // تنها نقطه‌ای که مبلغ به دستگاه می‌رود — کلمپ و گرد کردن همین‌جا، بدون هیچ
          // ×۱۰/÷۱۰ (OQ-11 = ب، دستگاه هم ریال می‌گیرد).
          amount: Math.max(0, Math.round(req.amountRial)),
          currency: 'RIAL',
          terminalId: config.terminalCode,
          merchantId: config.merchantCode,
          referenceId: req.refId,
          invoiceNumber: req.invoiceNumber,
        }),
      })

      const text = await res.text()
      let body: unknown = null
      try {
        body = text ? JSON.parse(text) : null
      } catch {
        // پاسخ غیر-JSON یعنی نمی‌دانیم چه شد — نه «ناموفق»
        return {
          status: 'UNKNOWN',
          message: `پاسخ دستگاه قابل‌خواندن نبود (کد ${res.status}). وضعیت تراکنش را روی خود دستگاه بررسی کنید.`,
          raw: text.slice(0, 2000),
        }
      }

      if (!res.ok) {
        return {
          status: 'UNKNOWN',
          message: `دستگاه خطای ${res.status} داد. وضعیت تراکنش را روی خود دستگاه بررسی کنید.`,
          raw: body,
        }
      }

      return parseHttpResponse(body, config)
    } catch (error) {
      // AbortError یعنی timeout — «نمی‌دانیم»، نه «ناموفق». هرگز خودکار دوباره تلاش نکن.
      const aborted = error instanceof Error && error.name === 'AbortError'
      return {
        status: aborted ? 'TIMEOUT' : 'UNKNOWN',
        message: aborted
          ? `پاسخی از دستگاه در ${config.timeoutSeconds} ثانیه نرسید. ⚠️ ممکن است تراکنش موفق بوده باشد — روی دستگاه بررسی کنید و دوباره نزنید.`
          : 'ارتباط با دستگاه برقرار نشد. وضعیت تراکنش را روی خود دستگاه بررسی کنید.',
        raw: error instanceof Error ? { name: error.name, message: error.message } : String(error),
      }
    } finally {
      clearTimeout(timer)
    }
  },
}

/**
 * تفسیر پاسخ دستگاه. **این تابع نقطهٔ تطبیق با PSP واقعی است** — فردا با مستندات
 * دستگاه بازنویسی می‌شود. عمداً سخت‌گیر است: هر چیزی که صریحاً موفق یا صریحاً ناموفق
 * نباشد، UNKNOWN می‌شود.
 */
export function parseHttpResponse(body: unknown, config: CardReaderConfig): CardPaymentResult {
  const obj = (body ?? {}) as Record<string, unknown>
  const rawStatus = String(obj.status ?? obj.result ?? obj.resultCode ?? '').toUpperCase()
  const terminalRef =
    (obj.rrn as string) ?? (obj.traceNumber as string) ?? (obj.referenceNumber as string) ?? null
  const pan = String(obj.pan ?? obj.cardNumber ?? '')
  const cardMask = pan ? pan.replace(/\D/g, '').slice(-4) || null : null

  const succeeded = ['SUCCESS', 'OK', 'APPROVED', 'DONE', '0', '00'].includes(rawStatus)
  const failed = ['FAILED', 'FAILURE', 'DECLINED', 'REJECTED', 'ERROR'].includes(rawStatus)
  const cancelled = ['CANCELLED', 'CANCELED', 'ABORTED'].includes(rawStatus)

  if (succeeded) {
    const deviceAmount = Number(obj.amount ?? 0)
    return {
      status: 'SUCCESS',
      terminalRef,
      cardMask,
      message: 'پرداخت با کارتخوان موفق بود.',
      raw: {
        ...obj,
        // مبلغ برگشتی دستگاه، همان ریال — دیگر جایی برای تبدیل نیست (OQ-11 = ب)
        amountRial: deviceAmount ? Math.max(0, Math.round(deviceAmount)) : undefined,
      },
    }
  }
  if (cancelled) {
    return { status: 'CANCELLED', terminalRef, message: 'تراکنش روی دستگاه لغو شد.', raw: obj }
  }
  if (failed) {
    return {
      status: 'FAILED',
      terminalRef,
      message: String(obj.message ?? obj.description ?? 'تراکنش ناموفق بود.'),
      raw: obj,
    }
  }
  return {
    status: 'UNKNOWN',
    terminalRef,
    message: 'پاسخ دستگاه شناخته نشد. وضعیت تراکنش را روی خود دستگاه بررسی کنید.',
    raw: obj,
  }
}

/**
 * سوکت TCP خام. بعضی PSPها فقط همین را دارند.
 *
 * ⚠️ هنوز پیاده‌سازی نشده — قالب پیام هر سازنده فرق دارد و بدون مستندات، حدس‌زدنش
 * روی پول واقعی غیرمسئولانه است. عمداً به‌جای یک پیاده‌سازی حدسی، صریح می‌گوید
 * پشتیبانی نمی‌شود تا اپراتور به مسیر دستی برود.
 */
const tcpRawDriver: CardReaderDriver = {
  name: 'TCP_RAW',
  async requestPayment() {
    return {
      status: 'UNKNOWN',
      message:
        'درایور TCP هنوز پیاده‌سازی نشده (قالب پیام دستگاه لازم است). پرداخت را دستی ثبت کنید.',
    }
  },
}

const DRIVERS: Record<string, CardReaderDriver> = {
  MANUAL: manualDriver,
  MOCK: mockDriver,
  HTTP_JSON: httpJsonDriver,
  TCP_RAW: tcpRawDriver,
}

export function getDriver(name: string): CardReaderDriver {
  return DRIVERS[name] ?? manualDriver
}

export async function requestCardPayment(
  config: CardReaderConfig,
  req: CardPaymentRequest,
): Promise<CardPaymentResult> {
  return getDriver(config.driver).requestPayment(config, req)
}
