import { describe, expect, it } from 'vitest'
import { fromDeviceAmount, toDeviceAmount, type CardReaderConfig } from './types'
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
  amountUnit: 'RIAL',
  timeoutSeconds: 90,
}

describe('تبدیل واحد پول — تلهٔ ۱۰ برابری', () => {
  it('تومان به ریال ×۱۰ می‌شود', () => {
    expect(toDeviceAmount(584_000, 'RIAL')).toBe(5_840_000)
  })

  it('دستگاه تومانی مبلغ را دست‌نخورده می‌گیرد', () => {
    expect(toDeviceAmount(584_000, 'TOMAN')).toBe(584_000)
  })

  it('برگشت از ریال به تومان', () => {
    expect(fromDeviceAmount(5_840_000, 'RIAL')).toBe(584_000)
    expect(fromDeviceAmount(584_000, 'TOMAN')).toBe(584_000)
  })

  it('رفت و برگشت مبلغ را عوض نمی‌کند', () => {
    for (const amount of [0, 1, 999, 584_000, 12_345_678]) {
      expect(fromDeviceAmount(toDeviceAmount(amount, 'RIAL'), 'RIAL')).toBe(amount)
    }
  })

  it('مبلغ منفی به صفر بریده می‌شود — هرگز به دستگاه مبلغ منفی نمی‌رود', () => {
    expect(toDeviceAmount(-100, 'RIAL')).toBe(0)
  })
})

describe('parseHttpResponse', () => {
  it('پاسخ موفق را می‌شناسد و چهار رقم آخر کارت را درمی‌آورد', () => {
    const r = parseHttpResponse(
      { status: 'APPROVED', rrn: '123456789', pan: '6037-9971-1234-5678', amount: 5_840_000 },
      config,
    )
    expect(r.status).toBe('SUCCESS')
    expect(r.terminalRef).toBe('123456789')
    expect(r.cardMask).toBe('5678')
    expect((r.raw as { amountToman: number }).amountToman).toBe(584_000)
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
      { amountToman: 100_000, refId: 'r1', invoiceNumber: '5' },
    )
    expect(r.status).toBe('UNKNOWN')
    expect(r.terminalRef).toBeUndefined()
  })

  it('TCP_RAW صریحاً می‌گوید پیاده‌سازی نشده، به‌جای حدس‌زدن قالب پیام', async () => {
    const r = await requestCardPayment(
      { ...config, driver: 'TCP_RAW' },
      { amountToman: 100_000, refId: 'r1', invoiceNumber: '5' },
    )
    expect(r.status).toBe('UNKNOWN')
    expect(r.message).toContain('پیاده‌سازی نشده')
  })

  it('MOCK موفق می‌شود و شمارهٔ پیگیری می‌دهد', async () => {
    const r = await requestCardPayment(config, {
      amountToman: 584_000,
      refId: 'r1',
      invoiceNumber: '5',
    })
    expect(r.status).toBe('SUCCESS')
    expect(r.terminalRef).toMatch(/^MOCK/)
  })

  it('MOCK مسیرهای خطا را هم قابل تمرین می‌کند', async () => {
    const failed = await requestCardPayment(config, {
      amountToman: 1_013,
      refId: 'r2',
      invoiceNumber: '6',
    })
    expect(failed.status).toBe('FAILED')

    const timeout = await requestCardPayment(config, {
      amountToman: 1_099,
      refId: 'r3',
      invoiceNumber: '7',
    })
    expect(timeout.status).toBe('TIMEOUT')
  })

  it('HTTP_JSON بدون متغیر محیطی به شبکه دست نمی‌زند', async () => {
    delete process.env.BAZAAR_CARD_READER_NETWORK
    const r = await requestCardPayment(
      { ...config, driver: 'HTTP_JSON', host: '192.0.2.1', port: 8080 },
      { amountToman: 100_000, refId: 'r4', invoiceNumber: '8' },
    )
    expect(r.status).toBe('UNKNOWN')
    expect(r.message).toContain('BAZAAR_CARD_READER_NETWORK')
  })
})
