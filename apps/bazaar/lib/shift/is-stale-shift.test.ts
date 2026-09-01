import { describe, expect, it } from 'vitest'
import { isStaleShift, staleShiftDays } from './is-stale-shift'

// همه‌چیز به وقت تهران (UTC+03:30) سنجیده می‌شود
describe('isStaleShift', () => {
  it('شیفت باز شده در همان روز تهران کهنه نیست', () => {
    const opened = new Date('2026-09-01T05:00:00Z') // ۰۸:۳۰ تهران
    const now = new Date('2026-09-01T14:00:00Z') // ۱۷:۳۰ همان روز
    expect(isStaleShift(opened, now)).toBe(false)
  })

  it('شیفت دیروز کهنه است', () => {
    const opened = new Date('2026-08-31T13:38:00Z')
    const now = new Date('2026-09-01T09:00:00Z')
    expect(isStaleShift(opened, now)).toBe(true)
  })

  // ⚠️ همان حالتی که «اختلاف بیش از N ساعت» را غلط می‌کند: شیفت شب که تا بامداد
  // ادامه دارد نباید کهنه شمرده شود، هرچند بیش از ۲ ساعت گذشته.
  it('شیفت شب که تا بامدادِ همان روز تهران ادامه دارد کهنه نیست', () => {
    const opened = new Date('2026-09-01T18:00:00Z') // ۲۱:۳۰ تهران، اول سپتامبر
    const now = new Date('2026-09-01T20:00:00Z') // ۲۳:۳۰ تهران، همان روز
    expect(isStaleShift(opened, now)).toBe(false)
  })

  // و برعکس: عبور از نیمه‌شب تهران یعنی روز عوض شده، حتی اگر فقط ۲ ساعت گذشته باشد
  it('عبور از نیمه‌شب تهران شیفت را کهنه می‌کند', () => {
    const opened = new Date('2026-09-01T19:00:00Z') // ۲۲:۳۰ تهران، اول سپتامبر
    const now = new Date('2026-09-01T21:30:00Z') // ۰۱:۰۰ تهران، دوم سپتامبر
    expect(isStaleShift(opened, now)).toBe(true)
  })

  it('ورودی نامعتبر کهنه شمرده نمی‌شود (به‌جای پرتاب خطا سر صندوق)', () => {
    expect(isStaleShift('چرند', new Date())).toBe(false)
  })

  it('رشتهٔ ISO هم قبول می‌شود', () => {
    expect(isStaleShift('2026-08-31T13:38:00.000Z', new Date('2026-09-01T09:00:00Z'))).toBe(true)
  })
})

describe('staleShiftDays', () => {
  it('همان روز صفر است', () => {
    expect(staleShiftDays(new Date('2026-09-01T05:00:00Z'), new Date('2026-09-01T14:00:00Z'))).toBe(0)
  })

  it('دیروز یک روز است', () => {
    expect(staleShiftDays(new Date('2026-08-31T13:38:00Z'), new Date('2026-09-01T09:00:00Z'))).toBe(1)
  })

  // همان شیفتی که واقعاً روی پروداکشن باز مانده بود
  it('۳۱ مرداد تا ۱۰ شهریور برابر ۱۰ روز', () => {
    expect(staleShiftDays(new Date('2026-08-31T13:38:00Z'), new Date('2026-09-10T09:00:00Z'))).toBe(10)
  })
})
