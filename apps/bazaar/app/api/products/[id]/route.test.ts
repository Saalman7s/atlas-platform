// کارت ۳۲ — تست‌های منطق PATCH tracingMode (بدون DB، بدون mock سشن)
//
// این تست‌ها دو رفتار کلیدی کارت ۳۲ را ثبت می‌کنند:
// ۱. حذف tracingMode از payload ⟶ مقدار موجود حفظ می‌شود (نه بازنشانی به 'NONE')
// ۲. ارسال همان مقدار فعلی ⟶ guard برمی‌گردد false (نه ۴۰۹)
//
// منطق معادل route.ts به‌صورت توابع خالص در اینجا مدل می‌شود تا بدون وابستگی به DB
// قابل اجرا باشند — همان تکنیک extended-schema.test.ts.
import { describe, expect, it } from 'vitest'

// ─── tracingMode resolution — معادل route.ts ─────────────────────────────────
// `data.tracingMode !== undefined ? (data.tracingMode ?? 'NONE') : existing.tracingMode`
function resolveTracingMode(
  incoming: 'NONE' | 'BATCH' | 'SERIAL' | null | undefined,
  existing: 'NONE' | 'BATCH' | 'SERIAL',
): 'NONE' | 'BATCH' | 'SERIAL' {
  return incoming !== undefined ? (incoming ?? 'NONE') : existing
}

// ─── tracingMode change guard — معادل route.ts ───────────────────────────────
// `data.tracingMode && data.tracingMode !== 'NONE' && data.tracingMode !== existing.tracingMode`
function isTracingChangeBlocked(
  incoming: 'NONE' | 'BATCH' | 'SERIAL' | null | undefined,
  existing: 'NONE' | 'BATCH' | 'SERIAL',
): boolean {
  return !!(incoming && incoming !== 'NONE' && incoming !== existing)
}

describe('کارت ۳۲ — PATCH tracingMode: حفظ مقدار موجود', () => {
  describe('resolveTracingMode — حذف ⟶ مقدار موجود', () => {
    it('حذف tracingMode روی کالای BATCH ⟶ BATCH حفظ می‌شود', () => {
      expect(resolveTracingMode(undefined, 'BATCH')).toBe('BATCH')
    })

    it('حذف tracingMode روی کالای SERIAL ⟶ SERIAL حفظ می‌شود', () => {
      expect(resolveTracingMode(undefined, 'SERIAL')).toBe('SERIAL')
    })

    it('حذف tracingMode روی کالای NONE ⟶ NONE حفظ می‌شود', () => {
      expect(resolveTracingMode(undefined, 'NONE')).toBe('NONE')
    })

    it('ارسال null (صریح) ⟶ NONE', () => {
      expect(resolveTracingMode(null, 'BATCH')).toBe('NONE')
    })

    it('ارسال NONE صریح ⟶ NONE', () => {
      expect(resolveTracingMode('NONE', 'BATCH')).toBe('NONE')
    })

    it('ارسال BATCH صریح ⟶ BATCH', () => {
      expect(resolveTracingMode('BATCH', 'NONE')).toBe('BATCH')
    })
  })

  describe('isTracingChangeBlocked — همان مقدار ⟶ guard خاموش', () => {
    it('ارسال BATCH روی کالای BATCH ⟶ guard خاموش (نه ۴۰۹)', () => {
      expect(isTracingChangeBlocked('BATCH', 'BATCH')).toBe(false)
    })

    it('ارسال SERIAL روی کالای SERIAL ⟶ guard خاموش', () => {
      expect(isTracingChangeBlocked('SERIAL', 'SERIAL')).toBe(false)
    })

    it('ارسال BATCH روی کالای NONE ⟶ guard روشن (تغییر واقعی)', () => {
      expect(isTracingChangeBlocked('BATCH', 'NONE')).toBe(true)
    })

    it('ارسال SERIAL روی کالای BATCH ⟶ guard روشن (تغییر واقعی)', () => {
      expect(isTracingChangeBlocked('SERIAL', 'BATCH')).toBe(true)
    })

    it('ارسال NONE روی کالای BATCH ⟶ guard خاموش (کم‌کردن ردیابی مجاز است)', () => {
      expect(isTracingChangeBlocked('NONE', 'BATCH')).toBe(false)
    })

    it('حذف tracingMode (undefined) ⟶ guard خاموش', () => {
      expect(isTracingChangeBlocked(undefined, 'BATCH')).toBe(false)
    })
  })
})
