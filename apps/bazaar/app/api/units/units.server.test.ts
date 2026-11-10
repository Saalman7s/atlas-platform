// معیار پذیرش کارت ۱۵ (فاز ۲۷):
// — Pure-guard tests (بدون BAZAAR_DATABASE_URL): سیستمی-قفل، حذف-سیستمی، isSystem-strip
// — DB-backed tests (نیاز به BAZAAR_DATABASE_URL): غیرفعال‌کردن، تعداد کالا دست‌نخورده
//
// بدون BAZAAR_DATABASE_URL: تست‌های DB-backed skip می‌شوند — همان الگوی tree.server.test.ts
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { checkPatchGuards, checkDeleteGuards } from './[id]/route'
import { unitApiPostSchema, unitApiPatchSchema } from '@/app/(protected)/units/lib/validation'
import { applyMoneyExtension } from '@/lib/db'

// ── توابع خالص ───────────────────────────────────────────────────────────────

describe('checkPatchGuards — Q38=الف', () => {
  const systemUnit = { isSystem: true }
  const storeUnit = { isSystem: false }

  it('واحد سیستمی: تغییر name رد می‌شود — ۴۲۲', () => {
    const result = checkPatchGuards(systemUnit, 0, { name: 'نام جدید' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(422)
      expect(result.message).toContain('Q38')
    }
  })

  it('واحد سیستمی: تغییر factorToBase رد می‌شود — ۴۲۲', () => {
    const result = checkPatchGuards(systemUnit, 0, { factorToBase: 999 })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(422)
      expect(result.message).toContain('Q38')
    }
  })

  it('واحد سیستمی: تغییر code رد می‌شود — ۴۲۲', () => {
    const result = checkPatchGuards(systemUnit, 0, { code: 'NEW_CODE' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(422)
      expect(result.message).toContain('Q38')
    }
  })

  it('واحد سیستمی: غیرفعال‌کردن (isActive: false) مجاز است — Q38=الف', () => {
    const result = checkPatchGuards(systemUnit, 0, { isActive: false })
    expect(result.ok).toBe(true)
  })

  it('واحد سیستمی: تغییر note مجاز است', () => {
    const result = checkPatchGuards(systemUnit, 0, { note: 'یادداشت' })
    expect(result.ok).toBe(true)
  })

  it('واحد سیستمی: غیرفعال + note هم‌زمان مجاز است', () => {
    const result = checkPatchGuards(systemUnit, 0, { isActive: false, note: 'یادداشت' })
    expect(result.ok).toBe(true)
  })

  it('واحد فروشگاهی با کالا: تغییر factorToBase رد می‌شود — ۴۰۹', () => {
    const result = checkPatchGuards(storeUnit, 5, { factorToBase: 10 })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(409)
      expect(result.message).toContain('5')
    }
  })

  it('واحد فروشگاهی بدون کالا: تغییر factorToBase مجاز است', () => {
    const result = checkPatchGuards(storeUnit, 0, { factorToBase: 10 })
    expect(result.ok).toBe(true)
  })

  it('واحد فروشگاهی با کالا: تغییر name مجاز است', () => {
    const result = checkPatchGuards(storeUnit, 10, { name: 'نام جدید' })
    expect(result.ok).toBe(true)
  })
})

describe('checkDeleteGuards — Q23=الف', () => {
  const systemUnit = { isSystem: true }
  const storeUnit = { isSystem: false }

  it('واحد سیستمی هرگز حذف نمی‌شود — ۴۰۹ با Q23', () => {
    const result = checkDeleteGuards(systemUnit, 0)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(409)
      expect(result.message).toContain('Q23')
    }
  })

  it('واحد سیستمی با کالا هم حذف نمی‌شود — Q23 اولویت دارد', () => {
    const result = checkDeleteGuards(systemUnit, 100)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.message).toContain('Q23')
    }
  })

  it('واحد فروشگاهی با کالا: حذف رد می‌شود — ۴۰۹ با شمارش', () => {
    const result = checkDeleteGuards(storeUnit, 3)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(409)
      expect(result.message).toContain('3')
      // پیشنهاد غیرفعال‌کردن
      expect(result.message).toContain('غیرفعال')
    }
  })

  it('واحد فروشگاهی بدون کالا: حذف مجاز است', () => {
    const result = checkDeleteGuards(storeUnit, 0)
    expect(result.ok).toBe(true)
  })
})

describe('unitApiPostSchema — isSystem strip (Q38=الف)', () => {
  it('isSystem: true در payload strip می‌شود — واحد جدید هرگز سیستمی نمی‌شود', () => {
    const payload = {
      name: 'واحد تست',
      code: 'TEST',
      dimension: 'COUNT' as const,
      factorToBase: 1,
      decimals: 0,
      isSystem: true, // باید strip شود
    }
    const result = unitApiPostSchema.safeParse(payload)
    expect(result.success).toBe(true)
    if (result.success) {
      // اطمینان از نبود isSystem در خروجی
      expect('isSystem' in result.data).toBe(false)
    }
  })

  it('factorToBase کمتر از ۱ رد می‌شود — Q25=الف', () => {
    const result = unitApiPostSchema.safeParse({
      name: 'تست',
      code: 'T',
      dimension: 'COUNT',
      factorToBase: 0,
      decimals: 0,
    })
    expect(result.success).toBe(false)
  })

  it('decimals بیشتر از ۳ رد می‌شود — Q26=الف', () => {
    const result = unitApiPostSchema.safeParse({
      name: 'تست',
      code: 'T',
      dimension: 'COUNT',
      factorToBase: 1,
      decimals: 4,
    })
    expect(result.success).toBe(false)
  })
})

describe('unitApiPatchSchema — isSystem strip', () => {
  it('isSystem: true در payload PATCH هم strip می‌شود', () => {
    const payload = { isActive: false, isSystem: true }
    const result = unitApiPatchSchema.safeParse(payload)
    expect(result.success).toBe(true)
    if (result.success) {
      expect('isSystem' in result.data).toBe(false)
    }
  })
})

// ── DB-backed ─────────────────────────────────────────────────────────────────

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL

// DB-backed: از سازمان «فروشگاه نمونهٔ فاز ۲۷» در bazaar_p27_verify استفاده می‌کند
// — کارت ۰۳ واحدهای سیستمی را در ساخت سازمان می‌ریزد؛ سازمان تازه (create) واحد ندارد.
// این تست فقط «دست‌نخورده‌بودن کالاها پس از غیرفعال‌کردن واحد سیستمی» را بررسی می‌کند.
describe.skipIf(!DATABASE_URL)('واحد DB-backed کارت ۱۵', () => {
  const db = applyMoneyExtension(
    new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL ?? '' }) }),
  )

  let organizationId: string
  let pairUnitId: string // «جفت» — سیستمی، factor=2

  beforeAll(async () => {
    // سازمان موجود با ۹ واحد سیستمی (کارت ۰۳ seeded)
    const org = await db.organization.findFirst({
      where: { units: { some: { isSystem: true } } },
    })
    if (!org) throw new Error('هیچ سازمانی با واحد سیستمی یافت نشد — کارت ۰۳ را اجرا کنید')
    organizationId = org.id

    const pair = await db.unit.findFirst({
      where: { organizationId, name: 'جفت', isSystem: true },
    })
    pairUnitId = pair?.id ?? ''
  })

  afterAll(async () => {
    // اطمینان از برگشت «جفت» به حالت فعال (در صورت شکست تست)
    if (pairUnitId) {
      await db.unit.update({ where: { id: pairUnitId }, data: { isActive: true } }).catch(() => {})
    }
    await db.$disconnect()
  })

  it('سازمان موجود ۹ واحد سیستمی دارد', async () => {
    const count = await db.unit.count({ where: { organizationId, isSystem: true } })
    expect(count).toBe(9)
  })

  it('غیرفعال‌کردن «جفت» کالاهای متصل را دست‌نخورده می‌گذارد — Q38=الف', async () => {
    if (!pairUnitId) {
      console.warn('«جفت» پیدا نشد — skip')
      return
    }

    // شمار پیش از غیرفعال‌کردن
    const countBefore = await db.product.count({
      where: { organizationId, unitId: pairUnitId },
    })

    console.log(`شمار کالاهای متصل به «جفت» پیش از غیرفعال‌کردن: ${countBefore}`)

    // غیرفعال‌کردن «جفت»
    await db.unit.update({ where: { id: pairUnitId }, data: { isActive: false } })

    const countAfter = await db.product.count({
      where: { organizationId, unitId: pairUnitId },
    })

    console.log(`شمار کالاهای متصل به «جفت» پس از غیرفعال‌کردن: ${countAfter}`)

    // کالاها دست‌نخورده‌اند — Q38=الف
    expect(countAfter).toBe(countBefore)

    // برگرداندن «جفت» به حالت فعال
    await db.unit.update({ where: { id: pairUnitId }, data: { isActive: true } })
  })
})
