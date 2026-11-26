import { beforeEach, describe, expect, it, vi } from 'vitest'

// ── mock @/lib/sms/resolve ────────────────────────────────────────────────────
const resolveDevMode = vi.fn()
const resolveTemplateId = vi.fn()
const sendVerify = vi.fn()
const resolveSmsProvider = vi.fn(async () => ({ sendVerify }))
vi.mock('@/lib/sms/resolve', () => ({ resolveDevMode, resolveTemplateId, resolveSmsProvider }))

// ── import module under test ──────────────────────────────────────────────────
const { sendOTPSMS } = await import('./sms')

// ── sendOTPSMS ────────────────────────────────────────────────────────────────

describe('sendOTPSMS — dev mode', () => {
  beforeEach(() => {
    resolveDevMode.mockReset().mockResolvedValue(true)
    resolveTemplateId.mockReset()
    resolveSmsProvider.mockReset()
    sendVerify.mockReset()
  })

  it('در dev mode کد را به کنسول لاگ می‌کند', async () => {
    const spy = vi.spyOn(console, 'log')
    await sendOTPSMS('09123456789', '123456')
    expect(spy).toHaveBeenCalledWith('[sms][dev] OTP for 09123456789: 123456')
    spy.mockRestore()
  })

  it('در dev mode موفق برمی‌گردد', async () => {
    const result = await sendOTPSMS('09123456789', '123456')
    expect(result).toEqual({ success: true, message: 'OTP logged (dev mode)' })
  })

  it('در dev mode پروایدر را صدا نمی‌زند', async () => {
    await sendOTPSMS('09123456789', '123456')
    expect(resolveSmsProvider).not.toHaveBeenCalled()
    expect(sendVerify).not.toHaveBeenCalled()
  })

  it('در dev mode قالب LOGIN_OTP لازم نیست', async () => {
    await sendOTPSMS('09123456789', '123456')
    expect(resolveTemplateId).not.toHaveBeenCalled()
  })
})

describe('sendOTPSMS — prod mode', () => {
  beforeEach(() => {
    resolveDevMode.mockReset().mockResolvedValue(false)
    resolveTemplateId.mockReset().mockResolvedValue('tpl-123')
    resolveSmsProvider.mockReset().mockResolvedValue({ sendVerify })
    sendVerify.mockReset().mockResolvedValue({ success: true })
  })

  it('با موبایل معتبر sendVerify را با پارامتر CODE صدا می‌زند', async () => {
    await sendOTPSMS('09123456789', '654321')
    expect(sendVerify).toHaveBeenCalledWith({
      mobile: '09123456789',
      templateId: 'tpl-123',
      parameters: [{ name: 'CODE', value: '654321' }],
    })
  })

  it('با موبایل نامعتبر خطا برمی‌گرداند و پروایدر صدا نمی‌شود', async () => {
    const result = await sendOTPSMS('1234', '654321')
    expect(result.success).toBe(false)
    expect(sendVerify).not.toHaveBeenCalled()
  })

  it('وقتی قالب تنظیم نشده موفق نمی‌شود', async () => {
    resolveTemplateId.mockResolvedValue(null)
    const result = await sendOTPSMS('09123456789', '654321')
    expect(result.success).toBe(false)
    expect(sendVerify).not.toHaveBeenCalled()
  })

  it('وقتی پروایدر ندارد موفق نمی‌شود', async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolveSmsProvider.mockResolvedValue({ sendVerify: undefined } as any)
    const result = await sendOTPSMS('09123456789', '654321')
    expect(result.success).toBe(false)
  })
})
