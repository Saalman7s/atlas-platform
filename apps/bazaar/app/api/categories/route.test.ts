// معیار پذیرش کارت ۱۰ (فاز ۲۷) — تست‌های توابع خالص:
// canDeleteCategory، mapCategoryError (از [id]/route.ts) و canTransferItems.
// بدون mock روی Prisma — توابع خالص از session مستقل‌اند.
import { describe, expect, it } from 'vitest'
import { canDeleteCategory, mapCategoryError } from './[id]/route'
import { canTransferItems } from './[id]/transfer-items/route'

describe('canDeleteCategory (Q17-الف+ج, Q40=ج)', () => {
  it('گروه با زیردسته قابل حذف نیست — ۴۰۹', () => {
    const result = canDeleteCategory(2, 0, 0)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(409)
      expect(result.message).toContain('زیردسته')
    }
  })

  it('گروه با کالا قابل حذف نیست — ۴۰۹', () => {
    const result = canDeleteCategory(0, 5, 0)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(409)
      expect(result.message).toContain('کالا')
    }
  })

  it('گروه با سابقهٔ فروش/خرید قابل حذف نیست — ۴۰۹ (Q40=ج)', () => {
    const result = canDeleteCategory(0, 0, 3)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(409)
      expect(result.message).toContain('تاریخچه')
    }
  })

  it('اولویت بررسی: زیردسته پیش از کالا پیش از تاریخچه', () => {
    const result = canDeleteCategory(1, 1, 1)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toContain('زیردسته')
  })

  it('گروه خالی و بی‌سابقه قابل حذف است', () => {
    expect(canDeleteCategory(0, 0, 0)).toEqual({ ok: true })
  })
})

describe('mapCategoryError', () => {
  it('P2003 (FK RESTRICT — race condition در حذف با سابقه) ⟹ ۴۰۹', () => {
    const mapped = mapCategoryError({ code: 'P2003' })
    expect(mapped?.status).toBe(409)
    expect(mapped?.message).toContain('تاریخچه')
  })

  it('P2002 (unique violation) ⟹ ۴۰۹', () => {
    const mapped = mapCategoryError({ code: 'P2002' })
    expect(mapped?.status).toBe(409)
  })

  it('خطای ناشناخته ⟹ null (صدازننده باید دوباره throw کند)', () => {
    expect(mapCategoryError(new Error('خطای تصادفی'))).toBeNull()
    expect(mapCategoryError(null)).toBeNull()
    expect(mapCategoryError(undefined)).toBeNull()
  })
})

describe('canTransferItems (Q40=ج, Q1=الف)', () => {
  const baseValid = {
    sourceHasChildren: false,
    sameOrganization: true,
    targetIsLeaf: true,
    targetIsActive: true,
    targetIsDescendantOfSource: false,
  }

  it('انتقال معتبر — ok', () => {
    expect(canTransferItems(baseValid)).toEqual({ ok: true })
  })

  it('منبع زیرگروه دارد — اول زیرگروه‌ها باید منتقل شوند', () => {
    const r = canTransferItems({ ...baseValid, sourceHasChildren: true })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.status).toBe(409)
      expect(r.message).toContain('زیرگروه')
    }
  })

  it('سازمان متفاوت — ۴۲۲', () => {
    const r = canTransferItems({ ...baseValid, sameOrganization: false })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(422)
  })

  it('مقصد نسل منبع است — ۴۲۲', () => {
    const r = canTransferItems({ ...baseValid, targetIsDescendantOfSource: true })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(422)
  })

  it('مقصد برگ نیست (Q1=الف) — ۴۲۲', () => {
    const r = canTransferItems({ ...baseValid, targetIsLeaf: false })
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.status).toBe(422)
      expect(r.message).toContain('Q1')
    }
  })

  it('مقصد غیرفعال است — ۴۰۹', () => {
    const r = canTransferItems({ ...baseValid, targetIsActive: false })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(409)
  })
})
