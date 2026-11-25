import { beforeEach, describe, expect, it, vi } from 'vitest'

// ── mock @/lib/sms/resolve (ETB-M28 کارت ۰۴ — شناسهٔ قالب/پروایدر از resolver می‌آیند، نه env
// مستقیم؛ ترتیب حل DB→env خودش در `lib/sms/resolve.spec.ts` پوشش دارد، این‌جا فقط رفتار فرستنده‌ها
// روی خروجی resolver را می‌سنجیم) ──────────────────────────────────────────────────────────────
const sendVerify = vi.fn()
const resolveTemplateId = vi.fn()
const resolveSmsProvider = vi.fn(async () => ({ sendVerify }))
vi.mock('@/lib/sms/resolve', () => ({ resolveTemplateId, resolveSmsProvider }))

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
    sendVerify.mockReset()
    resolveTemplateId.mockReset()
    resolveSmsProvider.mockReset().mockImplementation(async () => ({ sendVerify }))
  })

  it('اگر شماره موبایل خالی باشد، هیچ کاری نمی‌کند', async () => {
    resolveTemplateId.mockResolvedValue(12345)
    await sendSharePaidSMS('', 'علی', 2_000_000, 20)
    expect(sendVerify).not.toHaveBeenCalled()
    expect(resolveTemplateId).not.toHaveBeenCalled()
  })

  it('اگر resolver شناسهٔ قالبی برنگرداند (نه DB نه env)، یک خط لاگ می‌نویسد و خارج می‌شود', async () => {
    resolveTemplateId.mockResolvedValue(null)
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    await sendSharePaidSMS('09120000001', 'علی', 2_000_000, 20)
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('unset'))
    expect(sendVerify).not.toHaveBeenCalled()
    logSpy.mockRestore()
  })

  it('وقتی قالب تنظیم شده، sendVerify را با پارامترهای صحیح صدا می‌زند', async () => {
    resolveTemplateId.mockResolvedValue(99001)
    sendVerify.mockResolvedValue({ success: true })
    await sendSharePaidSMS('09120000001', 'مریم حسینی', 1_000_000, 10)
    expect(resolveTemplateId).toHaveBeenCalledWith('SHARE_PAID')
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
    resolveTemplateId.mockResolvedValue(99001)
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
    sendVerify.mockReset()
    resolveTemplateId.mockReset()
    resolveSmsProvider.mockReset().mockImplementation(async () => ({ sendVerify }))
  })

  it('اگر شماره موبایل خالی باشد، هیچ کاری نمی‌کند', async () => {
    resolveTemplateId.mockResolvedValue(12345)
    await sendShareApprovedSMS('', 'حسن', 20, 40, '00001')
    expect(sendVerify).not.toHaveBeenCalled()
    expect(resolveTemplateId).not.toHaveBeenCalled()
  })

  it('اگر resolver شناسهٔ قالبی برنگرداند (نه DB نه env)، یک خط لاگ می‌نویسد و خارج می‌شود', async () => {
    resolveTemplateId.mockResolvedValue(null)
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    await sendShareApprovedSMS('09120000001', 'حسن', 20, 40, '00001')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('unset'))
    expect(sendVerify).not.toHaveBeenCalled()
    logSpy.mockRestore()
  })

  it('وقتی قالب تنظیم شده، sendVerify را با پارامترهای صحیح صدا می‌زند', async () => {
    resolveTemplateId.mockResolvedValue(99002)
    sendVerify.mockResolvedValue({ success: true })
    await sendShareApprovedSMS('09120000001', 'حسن احمدی', 20, 40, '00123')
    expect(resolveTemplateId).toHaveBeenCalledWith('SHARE_APPROVED')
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
    resolveTemplateId.mockResolvedValue(99002)
    sendVerify.mockRejectedValue(new Error('timeout'))
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(sendShareApprovedSMS('09120000001', 'حسن', 20, 40, '00001')).resolves.toBeUndefined()
    expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('approved SMS failed'), expect.any(Error))
    errSpy.mockRestore()
  })
})
