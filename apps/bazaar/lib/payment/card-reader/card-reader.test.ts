import { describe, expect, it, vi } from 'vitest'
import { type CardReaderConfig } from './types'
import { getDriver, parseHttpResponse, requestCardPayment } from './drivers'

const config: CardReaderConfig = {
  id: 't1',
  name: 'صندوق ۱',
  driver: 'MOCK',
  host: null,
  port: null,
  terminalCode: null,
  merchantCode: null,
  authToken: null,
  timeoutSeconds: 90,
}

describe('parseHttpResponse', () => {
  it('پاسخ موفق را می‌شناسد و چهار رقم آخر کارت را درمی‌آورد', () => {
    const r = parseHttpResponse(
      { status: 'APPROVED', rrn: '123456789', pan: '6037-9971-1234-5678', amount: 5_840_000 },
      config,
    )
    expect(r.status).toBe('SUCCESS')
    expect(r.terminalRef).toBe('123456789')
    expect(r.cardMask).toBe('5678')
    expect((r.raw as { amountRial: number }).amountRial).toBe(5_840_000)
  })

  it('کد «00» هم موفق است (بعضی PSPها عددی جواب می‌دهند)', () => {
    expect(parseHttpResponse({ resultCode: '00' }, config).status).toBe('SUCCESS')
  })

  it('ناموفق و لغو‌شده از هم جدا می‌مانند', () => {
    expect(parseHttpResponse({ status: 'DECLINED' }, config).status).toBe('FAILED')
    expect(parseHttpResponse({ status: 'CANCELED' }, config).status).toBe('CANCELLED')
  })

  it('⚠️ هر پاسخ ناشناخته UNKNOWN است، نه FAILED — «نمی‌دانیم» با «ناموفق» یکی نیست', () => {
    expect(parseHttpResponse({ status: 'SOMETHING_NEW' }, config).status).toBe('UNKNOWN')
    expect(parseHttpResponse({}, config).status).toBe('UNKNOWN')
    expect(parseHttpResponse(null, config).status).toBe('UNKNOWN')
  })
})

describe('درایورها', () => {
  it('درایور ناشناخته به MANUAL سقوط می‌کند، نه خطا', () => {
    expect(getDriver('NOT_A_DRIVER').name).toBe('MANUAL')
  })

  it('MANUAL هیچ اتصالی برقرار نمی‌کند و UNKNOWN می‌دهد', async () => {
    const r = await requestCardPayment(
      { ...config, driver: 'MANUAL' },
      { amountRial: 100_000, refId: 'r1', invoiceNumber: '5' },
    )
    expect(r.status).toBe('UNKNOWN')
    expect(r.terminalRef).toBeUndefined()
  })

  it('TCP_RAW صریحاً می‌گوید پیاده‌سازی نشده، به‌جای حدس‌زدن قالب پیام', async () => {
    const r = await requestCardPayment(
      { ...config, driver: 'TCP_RAW' },
      { amountRial: 100_000, refId: 'r1', invoiceNumber: '5' },
    )
    expect(r.status).toBe('UNKNOWN')
    expect(r.message).toContain('پیاده‌سازی نشده')
  })

  it('MOCK موفق می‌شود و شمارهٔ پیگیری می‌دهد', async () => {
    const r = await requestCardPayment(config, {
      amountRial: 584_000,
      refId: 'r1',
      invoiceNumber: '5',
    })
    expect(r.status).toBe('SUCCESS')
    expect(r.terminalRef).toMatch(/^MOCK/)
  })

  it('MOCK مسیرهای خطا را هم قابل تمرین می‌کند', async () => {
    const failed = await requestCardPayment(config, {
      amountRial: 1_013,
      refId: 'r2',
      invoiceNumber: '6',
    })
    expect(failed.status).toBe('FAILED')

    const timeout = await requestCardPayment(config, {
      amountRial: 1_099,
      refId: 'r3',
      invoiceNumber: '7',
    })
    expect(timeout.status).toBe('TIMEOUT')
  })

  it('HTTP_JSON بدون متغیر محیطی به شبکه دست نمی‌زند', async () => {
    delete process.env.BAZAAR_CARD_READER_NETWORK
    const r = await requestCardPayment(
      { ...config, driver: 'HTTP_JSON', host: '192.0.2.1', port: 8080 },
      { amountRial: 100_000, refId: 'r4', invoiceNumber: '8' },
    )
    expect(r.status).toBe('UNKNOWN')
    expect(r.message).toContain('BAZAAR_CARD_READER_NETWORK')
  })

  // OQ-11 = ب: دیگر هیچ تبدیلی در این مسیر نیست. زیر کدِ قدیمی، ۱۲٬۳۴۵ یک رفت‌وبرگشت
  // ×۱۰/÷۱۰ را سالم رد نمی‌کرد (۱۲٬۳۴۵ × ۱۰ = ۱۲۳٬۴۵۰، ÷۱۰ = ۱۲٬۳۴۵ — خودش سالم می‌ماند
  // چون عدد صحیح است، پس آزمون مفید باید روی چیزی باشد که کد قبلی به‌هم می‌زد: مبلغی
  // غیرمضرب ۱۰ که اگر دوباره ×۱۰ می‌شد، دیگر هرگز به همین عدد برنمی‌گشت. اینجا مستقیماً
  // بدنهٔ ارسالی به دستگاه را می‌خوانیم تا ثابت کنیم هیچ ×۱۰ رخ نداده.
  it('۱۲٬۳۴۵ ریال (غیرمضرب ۱۰) دست‌نخورده به بدنهٔ درخواست دستگاه می‌رسد', async () => {
    process.env.BAZAAR_CARD_READER_NETWORK = '1'
    const originalFetch = global.fetch
    let sentAmount: number | undefined
    global.fetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body))
      sentAmount = parsed.amount
      return new Response(JSON.stringify({ status: 'APPROVED', amount: 12_345 }), { status: 200 })
    }) as unknown as typeof fetch

    try {
      const r = await requestCardPayment(
        { ...config, driver: 'HTTP_JSON', host: '192.0.2.1', port: 8080 },
        { amountRial: 12_345, refId: 'r5', invoiceNumber: '9' },
      )
      expect(sentAmount).toBe(12_345)
      expect(r.status).toBe('SUCCESS')
      expect((r.raw as { amountRial: number }).amountRial).toBe(12_345)
    } finally {
      global.fetch = originalFetch
      delete process.env.BAZAAR_CARD_READER_NETWORK
    }
  })
})
