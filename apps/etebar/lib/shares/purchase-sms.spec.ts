import { beforeEach, describe, expect, it, vi } from 'vitest'

// ── mock @atlas/sms ────────────────────────────────────────────────────────────
const sendVerify = vi.fn()
vi.mock('@atlas/sms', () => ({
  createAppSMSProvider: vi.fn(() => ({ sendVerify })),
}))

// ── import module under test ────────────────────────────────────────────────────
const { buildSharePaidParams, buildShareApprovedParams, sendSharePaidSMS, sendShareApprovedSMS } =
  await import('./purchase-sms')

// ── pure param builders ─────────────────────────────────────────────────────────

describe('buildSharePaidParams', () => {
  it('پارامترهای صحیح قالب ۱ می‌سازد', () => {
    expect(buildSharePaidParams('علی رضایی', '2000000', '20')).toEqual([
      { name: 'NAME', value: 'علی رضایی' },
      { name: 'AMOUNT', value: '2000000' },
      { name: 'QUANTITY', value: '20' },
    ])
  })

  it('مقادیر عددی را به رشته تبدیل می‌کند', () => {
    const params = buildSharePaidParams('تست', '1000000', '10')
    expect(params.every((p) => typeof p.value === 'string')).toBe(true)
  })
})

describe('buildShareApprovedParams', () => {
  it('پارامترهای صحیح قالب ۲ می‌سازد', () => {
    expect(buildShareApprovedParams('حسن احمدی', '20', '40', '00123')).toEqual([
      { name: 'NAME', value: 'حسن احمدی' },
      { name: 'QUANTITY', value: '20' },
      { name: 'TOTAL', value: '40' },
      { name: 'MEMBERSHIP', value: '00123' },
    ])
  })
})

// ── sendSharePaidSMS ────────────────────────────────────────────────────────────

describe('sendSharePaidSMS', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
    sendVerify.mockReset()
  })

  it('اگر شماره موبایل خالی باشد، هیچ کاری نمی‌کند', async () => {
    vi.stubEnv('ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID', '12345')
    await sendSharePaidSMS('', 'علی', 2_000_000, 20)
    expect(sendVerify).not.toHaveBeenCalled()
  })

  it('اگر PAID_TEMPLATE_ID تنظیم نشده باشد، یک خط لاگ می‌نویسد و خارج می‌شود', async () => {
    // env var not set → template is empty string after vi.unstubAllEnvs
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    await sendSharePaidSMS('09120000001', 'علی', 2_000_000, 20)
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('unset'))
    expect(sendVerify).not.toHaveBeenCalled()
    logSpy.mockRestore()
  })

  it('وقتی قالب تنظیم شده، sendVerify را با پارامترهای صحیح صدا می‌زند', async () => {
    vi.stubEnv('ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID', '99001')
    sendVerify.mockResolvedValue({ success: true })
    await sendSharePaidSMS('09120000001', 'مریم حسینی', 1_000_000, 10)
    expect(sendVerify).toHaveBeenCalledOnce()
    expect(sendVerify).toHaveBeenCalledWith({
      mobile: '09120000001',
      templateId: 99001,
      parameters: [
        { name: 'NAME', value: 'مریم حسینی' },
        { name: 'AMOUNT', value: '1000000' },
        { name: 'QUANTITY', value: '10' },
      ],
    })
  })

  it('خطای پروایدر را می‌گیرد (catch) و رخ نمی‌دهد (no throw)', async () => {
    vi.stubEnv('ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID', '99001')
    sendVerify.mockRejectedValue(new Error('network failure'))
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(sendSharePaidSMS('09120000001', 'علی', 2_000_000, 20)).resolves.toBeUndefined()
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('paid SMS failed'), expect.any(Error))
    errSpy.mockRestore()
  })
})

// ── sendShareApprovedSMS ────────────────────────────────────────────────────────

describe('sendShareApprovedSMS', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
    sendVerify.mockReset()
  })

  it('اگر شماره موبایل خالی باشد، هیچ کاری نمی‌کند', async () => {
    vi.stubEnv('ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID', '12345')
    await sendShareApprovedSMS('', 'حسن', 20, 40, '00001')
    expect(sendVerify).not.toHaveBeenCalled()
  })

  it('اگر APPROVED_TEMPLATE_ID تنظیم نشده باشد، یک خط لاگ می‌نویسد و خارج می‌شود', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    await sendShareApprovedSMS('09120000001', 'حسن', 20, 40, '00001')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('unset'))
    expect(sendVerify).not.toHaveBeenCalled()
    logSpy.mockRestore()
  })

  it('وقتی قالب تنظیم شده، sendVerify را با پارامترهای صحیح صدا می‌زند', async () => {
    vi.stubEnv('ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID', '99002')
    sendVerify.mockResolvedValue({ success: true })
    await sendShareApprovedSMS('09120000001', 'حسن احمدی', 20, 40, '00123')
    expect(sendVerify).toHaveBeenCalledOnce()
    expect(sendVerify).toHaveBeenCalledWith({
      mobile: '09120000001',
      templateId: 99002,
      parameters: [
        { name: 'NAME', value: 'حسن احمدی' },
        { name: 'QUANTITY', value: '20' },
        { name: 'TOTAL', value: '40' },
        { name: 'MEMBERSHIP', value: '00123' },
      ],
    })
  })

  it('خطای پروایدر را می‌گیرد (catch) و رخ نمی‌دهد (no throw)', async () => {
    vi.stubEnv('ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID', '99002')
    sendVerify.mockRejectedValue(new Error('timeout'))
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(sendShareApprovedSMS('09120000001', 'حسن', 20, 40, '00001')).resolves.toBeUndefined()
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('approved SMS failed'), expect.any(Error))
    errSpy.mockRestore()
  })
})
