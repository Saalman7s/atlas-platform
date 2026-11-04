// تست‌های خالص (pure) برای ماژول enrollment-deadline — بدون دیتابیس و بدون NextResponse
import { describe, expect, it, vi } from 'vitest'

// NextResponse را mock می‌کنیم تا نیازی به محیط next نداشته باشیم
vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: ResponseInit) => ({ body, status: init?.status ?? 200 }),
  },
}))

// db را mock می‌کنیم (getEnrollmentSettings از آن استفاده می‌کند)
vi.mock('@/lib/db', () => ({ db: { systemSetting: { findMany: vi.fn() } } }))

const { deadlineCutoff, isRegistrationClosed, isPurchaseClosed, enrollmentClosedMessage, enrollmentClosedResponse } =
  await import('./enrollment-deadline')

// ── deadlineCutoff ─────────────────────────────────────────────────────────

describe('deadlineCutoff', () => {
  it('پایان روز تهران = ۲۰:۲۹:۵۹ UTC برای تاریخ میلادی داده‌شده', () => {
    // 2026-10-21: end of day Tehran = 2026-10-21T20:29:59Z
    const cutoff = deadlineCutoff('2026-10-21')
    expect(cutoff.toISOString()).toBe('2026-10-21T20:29:59.000Z')
  })

  it('۱ فروردین ۱۴۰۵ = 2026-03-21 میلادی → cutoff = 2026-03-21T20:29:59Z', () => {
    const cutoff = deadlineCutoff('2026-03-21')
    expect(cutoff.toISOString()).toBe('2026-03-21T20:29:59.000Z')
  })

  it('آخر اسفند = 2027-03-20 → cutoff صحیح', () => {
    const cutoff = deadlineCutoff('2027-03-20')
    expect(cutoff.toISOString()).toBe('2027-03-20T20:29:59.000Z')
  })

  it('TZ-ایمن: مستقل از TZ محیط — نتیجه با process.env.TZ=UTC یکسان است', () => {
    // این تست همیشه UTC پیکربندی vitest را دارد — عمداً صریح می‌نویسیم
    const cutoff = deadlineCutoff('2026-07-30')
    // 2026-07-30T20:29:59Z = درست برای هر TZ محیطی چون از Date.UTC استفاده شده
    expect(cutoff.getTime()).toBe(Date.UTC(2026, 6, 30, 20, 29, 59))
  })

  it('رشته‌ی نامعتبر → exception پرتاب می‌کند', () => {
    expect(() => deadlineCutoff('invalid')).toThrow()
  })
})

// ── isRegistrationClosed ───────────────────────────────────────────────────

describe('isRegistrationClosed', () => {
  const BEFORE_CUTOFF = new Date('2026-10-21T20:00:00Z') // قبل از ۲۳:۵۹ تهران
  const AT_CUTOFF    = new Date('2026-10-21T20:29:59Z') // دقیقاً روی ۲۳:۵۹:۵۹ تهران (باز است)
  const AFTER_CUTOFF = new Date('2026-10-21T20:30:00Z') // یک ثانیه بعد (بسته است)

  const baseSettings: Record<string, string> = {
    'enrollment.deadlineDate': '2026-10-21',
    'enrollment.closeRegistration': 'true',
    'enrollment.closePurchase': 'true',
    'enrollment.closedMessage': 'مهلت گذشت',
  }

  it('تاریخ خالی → همیشه باز', () => {
    expect(isRegistrationClosed({ ...baseSettings, 'enrollment.deadlineDate': '' })).toBe(false)
  })

  it('تیک خاموش → همیشه باز (حتی اگر تاریخ گذشته باشد)', () => {
    expect(isRegistrationClosed({ ...baseSettings, 'enrollment.closeRegistration': 'false' }, AFTER_CUTOFF)).toBe(false)
  })

  it('قبل از مهلت → باز', () => {
    expect(isRegistrationClosed(baseSettings, BEFORE_CUTOFF)).toBe(false)
  })

  it('دقیقاً روی ۲۳:۵۹:۵۹ تهران → هنوز باز (now > cutoff باید false باشد)', () => {
    expect(isRegistrationClosed(baseSettings, AT_CUTOFF)).toBe(false)
  })

  it('یک ثانیه پس از ۲۳:۵۹:۵۹ تهران → بسته', () => {
    expect(isRegistrationClosed(baseSettings, AFTER_CUTOFF)).toBe(true)
  })

  it('تیک خرید روشن ولی تیک ثبت‌نام خاموش → ثبت‌نام باز', () => {
    const s = { ...baseSettings, 'enrollment.closeRegistration': 'false' }
    expect(isRegistrationClosed(s, AFTER_CUTOFF)).toBe(false)
  })

  it('تاریخ امروز (now = BEFORE_CUTOFF) → هنوز باز', () => {
    expect(isRegistrationClosed(baseSettings, BEFORE_CUTOFF)).toBe(false)
  })
})

// ── isPurchaseClosed ───────────────────────────────────────────────────────

describe('isPurchaseClosed', () => {
  const AFTER = new Date('2026-10-21T20:30:00Z')

  const baseSettings: Record<string, string> = {
    'enrollment.deadlineDate': '2026-10-21',
    'enrollment.closeRegistration': 'true',
    'enrollment.closePurchase': 'true',
    'enrollment.closedMessage': 'مهلت گذشت',
  }

  it('تاریخ خالی → همیشه باز', () => {
    expect(isPurchaseClosed({ ...baseSettings, 'enrollment.deadlineDate': '' }, AFTER)).toBe(false)
  })

  it('تیک خاموش → همیشه باز', () => {
    expect(isPurchaseClosed({ ...baseSettings, 'enrollment.closePurchase': 'false' }, AFTER)).toBe(false)
  })

  it('پس از مهلت + تیک روشن → بسته', () => {
    expect(isPurchaseClosed(baseSettings, AFTER)).toBe(true)
  })

  it('تیک ثبت‌نام روشن ولی تیک خرید خاموش → خرید باز', () => {
    const s = { ...baseSettings, 'enrollment.closePurchase': 'false' }
    expect(isPurchaseClosed(s, AFTER)).toBe(false)
  })

  it('هر دو تیک روشن + تاریخ فردا → امروز باز است', () => {
    const tomorrow = new Date(Date.UTC(2026, 9, 22)) // 2026-10-22 midnight UTC
    // today = 2026-10-21, cutoff = 2026-10-21T20:29:59Z
    // now (faked at yesterday relative to date 2026-10-22) = 2026-10-21T00:00:00Z → باز است
    expect(isPurchaseClosed({ ...baseSettings, 'enrollment.deadlineDate': '2026-10-22' }, tomorrow)).toBe(false)
  })
})

// ── enrollmentClosedMessage ────────────────────────────────────────────────

describe('enrollmentClosedMessage', () => {
  it('مقدار پیکربندی‌شده → همان مقدار', () => {
    expect(enrollmentClosedMessage({ 'enrollment.closedMessage': 'متن سفارشی' })).toBe('متن سفارشی')
  })

  it('مقدار خالی → پیش‌فرض فارسی', () => {
    expect(enrollmentClosedMessage({ 'enrollment.closedMessage': '' })).toBe('مهلت ثبت‌نام/خرید سهام به پایان رسیده است.')
  })

  it('کلید موجود نیست → پیش‌فرض فارسی', () => {
    expect(enrollmentClosedMessage({})).toBe('مهلت ثبت‌نام/خرید سهام به پایان رسیده است.')
  })
})

// ── enrollmentClosedResponse ───────────────────────────────────────────────

describe('enrollmentClosedResponse', () => {
  it('پاسخ ۴۰۳ با code=ENROLLMENT_CLOSED و error=پیام', () => {
    const res = enrollmentClosedResponse('مهلت تمام شد') as { body: unknown; status: number }
    expect(res.status).toBe(403)
    expect(res.body).toMatchObject({ success: false, code: 'ENROLLMENT_CLOSED', error: 'مهلت تمام شد' })
  })
})
