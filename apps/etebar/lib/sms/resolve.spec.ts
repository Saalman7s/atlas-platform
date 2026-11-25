import { beforeEach, describe, expect, it, vi } from 'vitest'

// ── mock lib/sms/settings (no DB — getSmsSettings returns a stubbed object per test) ───────────
const getSmsSettings = vi.fn()
vi.mock('./settings', () => ({ getSmsSettings }))

// `@atlas/sms` ships unbuilt (no `dist/`, resolved via source only through Next's
// `transpilePackages` — vitest's plain node resolution can't load it). `resolve.ts` imports it at
// module scope even though `resolveTemplateId`/`maskSmsApiKey` never call it; mock it only to let
// the module load, same as `apps/etebar/lib/shares/purchase-sms.spec.ts` already does. No provider
// behaviour is exercised in this file (that is `resolveSmsProvider`, not covered here — DB only).
vi.mock('@atlas/sms', () => ({
  createAppSMSProvider: vi.fn(),
  createSMSProvider: vi.fn(),
}))

// ── import modules under test ───────────────────────────────────────────────────────────────────
const { resolveTemplateId } = await import('./resolve')
const { maskSmsApiKey } = await import('./crypto')

function stubSettings(overrides: Partial<{ templates: Record<string, number>; devMode: boolean | null }>) {
  getSmsSettings.mockResolvedValue({
    id: 'global-1',
    provider: 'sms-ir',
    apiKey: null,
    lineNumber: null,
    templates: {},
    devMode: null,
    ...overrides,
  })
}

// ── resolveTemplateId ────────────────────────────────────────────────────────────────────────────

describe('resolveTemplateId', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
    getSmsSettings.mockReset()
  })

  it('عدد مثبت در DB برنده است، حتی اگر env هم ست باشد', async () => {
    vi.stubEnv('ETEBAR_SMS_TEMPLATE_ID', '111')
    stubSettings({ templates: { LOGIN_OTP: 222 } })
    await expect(resolveTemplateId('LOGIN_OTP')).resolves.toBe(222)
  })

  it('اگر در DB نبود، به متغیر محیطی قدیمی همان purpose برمی‌گردد', async () => {
    vi.stubEnv('ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID', '333')
    stubSettings({ templates: {} })
    await expect(resolveTemplateId('SHARE_PAID')).resolves.toBe(333)
  })

  it('اگر نه در DB و نه در env بود، null برمی‌گرداند', async () => {
    stubSettings({ templates: {} })
    await expect(resolveTemplateId('CAMPAIGN_GENERIC')).resolves.toBeNull()
  })

  it('مقدار غیرمثبت/غیرعدد در DB نادیده گرفته می‌شود و به env برمی‌گردد', async () => {
    vi.stubEnv('ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID', '444')
    stubSettings({ templates: { REGISTRATION_APPROVED: 0 } })
    await expect(resolveTemplateId('REGISTRATION_APPROVED')).resolves.toBe(444)
  })
})

// ── maskSmsApiKey ────────────────────────────────────────────────────────────────────────────────

describe('maskSmsApiKey', () => {
  it('کلید کوتاه (طول ≤ ۱۲) را کامل ماسک می‌کند', () => {
    expect(maskSmsApiKey('abcd1234')).toBe('********')
  })

  it('کلید بلند (طول > ۱۲) را با ۴ کاراکتر اول/آخر و ۸ ستاره وسط ماسک می‌کند', () => {
    expect(maskSmsApiKey('ABCD1234567890WXYZ')).toBe('ABCD********WXYZ')
  })
})
