import { describe, expect, it } from 'vitest'
import {
  normalizeReconcileBirthDate,
  normalizeReconcileMobile,
  normalizeReconcileNationalCode,
  normalizeReconcileNumber,
} from './reconcile-normalize'

describe('normalizeReconcileNationalCode', () => {
  it('۹ رقمی معتبر → صفر اول اضافه می‌شود', () => {
    // 0030000017 معتبر است (checksum)؛ ۹ رقمی همان بدون صفر اول
    expect(normalizeReconcileNationalCode('030000017')).toEqual({ nationalCode: '0030000017', invalid: false })
  })

  it('۱۰ رقمی معتبر → دست‌نخورده', () => {
    expect(normalizeReconcileNationalCode('0030000017')).toEqual({ nationalCode: '0030000017', invalid: false })
  })

  it('checksum نادرست → invalid', () => {
    expect(normalizeReconcileNationalCode('0030000999')).toEqual({ nationalCode: null, invalid: true })
  })

  it('خالی → null بدون invalid', () => {
    expect(normalizeReconcileNationalCode(null)).toEqual({ nationalCode: null, invalid: false })
    expect(normalizeReconcileNationalCode('')).toEqual({ nationalCode: null, invalid: false })
  })
})

describe('normalizeReconcileBirthDate', () => {
  it('دو رقمی با فاصلهٔ اضافه → 13YY/MM/DD', () => {
    expect(normalizeReconcileBirthDate('59/ 9/ 18')).toEqual({ birthDate: '1359/09/18', malformed: false })
  })

  it('چهاررقمی → padding می‌شود', () => {
    expect(normalizeReconcileBirthDate('1358/3/25')).toEqual({ birthDate: '1358/03/25', malformed: false })
  })

  it('رشتهٔ بدشکل → malformed', () => {
    expect(normalizeReconcileBirthDate('نامعلوم')).toEqual({ birthDate: null, malformed: true })
  })

  it('تاریخ نامعتبر جلالی (روز ۳۲) → malformed', () => {
    expect(normalizeReconcileBirthDate('59/01/32')).toEqual({ birthDate: null, malformed: true })
  })

  it('خالی → نه malformed', () => {
    expect(normalizeReconcileBirthDate(null)).toEqual({ birthDate: null, malformed: false })
  })
})

describe('normalizeReconcileMobile', () => {
  it('۱۰ رقمی 9… → 09…', () => {
    expect(normalizeReconcileMobile('9120000001')).toBe('09120000001')
  })

  it('از قبل با صفر → دست‌نخورده', () => {
    expect(normalizeReconcileMobile('09120000001')).toBe('09120000001')
  })

  it('خالی/نامعتبر → null', () => {
    expect(normalizeReconcileMobile(null)).toBeNull()
    expect(normalizeReconcileMobile('12345')).toBeNull()
  })
})

describe('normalizeReconcileNumber', () => {
  it('اعشاری → عدد', () => {
    expect(normalizeReconcileNumber('3.5')).toBe(3.5)
  })

  it('ارقام فارسی → لاتین', () => {
    expect(normalizeReconcileNumber('۱۲')).toBe(12)
  })
})
