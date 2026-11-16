// معیار پذیرش کارت ۳۱ (فاز ۲۷):
// — Pure-guard tests (بدون BAZAAR_DATABASE_URL): pinLockState — ۴ شکست باز، ۵ شکست
//   قفل، در دقیقهٔ ۱۶ باز، مرز دقیقاً روی ۱۵، موفقیتِ میانی شمارنده را صفر می‌کند.
// — DB-backed tests (نیاز به BAZAAR_DATABASE_URL): selectRecentFailures هر دو scope
//   (Q45)، consumeApproval یک‌بارمصرف، verifyManagerPin* با scope تزریق‌شده.
//
// بدون BAZAAR_DATABASE_URL: تست‌های DB-backed skip می‌شوند — همان الگوی
// app/api/categories/tree.server.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { hashPin } from './hash'
import {
  consumeApproval,
  pinLockState,
  selectRecentFailures,
  verifyManagerPin,
  verifyManagerPinWithScope,
} from './verify.server'

// ─── توابع خالص ────────────────────────────────────────────────────────────

describe('pinLockState — خالص، بی db', () => {
  const now = new Date('2026-11-16T10:00:00.000Z')

  function minutesAgo(min: number): Date {
    return new Date(now.getTime() - min * 60_000)
  }

  it('۴ شکست در پنجره ⟶ باز، ۱ تلاش باقی‌مانده', () => {
    const r = pinLockState([minutesAgo(10), minutesAgo(8), minutesAgo(5), minutesAgo(1)], now)
    expect(r.locked).toBe(false)
    expect(r.until).toBeNull()
    expect(r.remaining).toBe(1)
  })

  it('۵ شکست در پنجره ⟶ قفل تا ۱۵ دقیقه پس از آخرین شکست', () => {
    const last = minutesAgo(1)
    const r = pinLockState([minutesAgo(14), minutesAgo(10), minutesAgo(8), minutesAgo(5), last], now)
    expect(r.locked).toBe(true)
    expect(r.remaining).toBe(0)
    expect(r.until?.getTime()).toBe(last.getTime() + 15 * 60_000)
  })

  it('در دقیقهٔ ۱۶ پس از آخرین شکست ⟶ باز', () => {
    const base = [minutesAgo(30), minutesAgo(29), minutesAgo(28), minutesAgo(27)]
    const last = minutesAgo(16)
    const r = pinLockState([...base, last], now)
    expect(r.locked).toBe(false)
    expect(r.until).toBeNull()
  })

  it('مرز دقیقاً روی ۱۵ دقیقه پس از آخرین شکست ⟶ باز (قفل خودِ لحظهٔ مرز را شامل نمی‌شود)', () => {
    const base = [minutesAgo(30), minutesAgo(29), minutesAgo(28), minutesAgo(27)]
    const exactlyAtBoundary = new Date(now.getTime() - 15 * 60_000)
    const r = pinLockState([...base, exactlyAtBoundary], now)
    expect(r.locked).toBe(false)
  })

  it('موفقیتِ میانی شمارنده را صفر می‌کند — caller (selectRecentFailures) فقط شکست‌های بعد از آخرین موفقیت را می‌دهد', () => {
    // یعنی اینجا هیچ شکستی نمی‌رسد؛ pinLockState با آرایهٔ خالی = «شمارنده صفر».
    const r = pinLockState([], now)
    expect(r.locked).toBe(false)
    expect(r.remaining).toBe(5)
  })

  it('شکست‌های قدیمی‌تر از ۱۵ دقیقه (دفاع دوم) در شمارش قفل نمی‌آیند', () => {
    const r = pinLockState([minutesAgo(20), minutesAgo(19), minutesAgo(18), minutesAgo(17), minutesAgo(1)], now)
    expect(r.locked).toBe(false)
    expect(r.remaining).toBe(4)
  })
})

// ─── DB-backed ──────────────────────────────────────────────────────────────

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL

describe.skipIf(!DATABASE_URL)('verify.server — DB-backed کارت ۳۱', () => {
  const db = applyMoneyExtension(
    new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL ?? '' }) }),
  )

  let organizationId: string
  let managerId: string
  let cashierAId: string
  let cashierBId: string
  const MANAGER_PIN = '7392'

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: `سازمان تست کارت ۳۱ ${Date.now()}`, slug: `c31-test-${Date.now()}` },
    })
    organizationId = org.id

    const manager = await db.user.create({
      data: {
        organizationId,
        email: `c31-manager-${Date.now()}@test.local`,
        password: 'x',
        name: 'مدیر تست ۳۱',
        role: 'ADMIN',
        managerPinHash: await hashPin(MANAGER_PIN),
        managerPinLength: 4,
        managerPinSetAt: new Date(),
      },
    })
    managerId = manager.id

    const cashierA = await db.user.create({
      data: {
        organizationId,
        email: `c31-cashierA-${Date.now()}@test.local`,
        password: 'x',
        name: 'صندوق‌دار الف',
        role: 'OPERATOR',
      },
    })
    cashierAId = cashierA.id

    const cashierB = await db.user.create({
      data: {
        organizationId,
        email: `c31-cashierB-${Date.now()}@test.local`,
        password: 'x',
        name: 'صندوق‌دار ب',
        role: 'OPERATOR',
      },
    })
    cashierBId = cashierB.id
  })

  afterAll(async () => {
    await db.managerPinAttempt.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  // ─── selectRecentFailures — دو scope دو خروجی متفاوت (Q45) ──────────────
  describe('selectRecentFailures — scope تفکیک می‌کند', () => {
    it('CASHIER فقط شکست‌های همان صندوق‌دار را می‌شمارد؛ ORGANIZATION همهٔ صندوق‌دارها را', async () => {
      const now = new Date()
      // صندوق‌دار الف: ۲ شکست. صندوق‌دار ب: ۱ شکست. هر سه در پنجرهٔ ۱۵ دقیقه.
      await db.managerPinAttempt.createMany({
        data: [
          { organizationId, attemptedById: cashierAId, success: false, createdAt: now },
          { organizationId, attemptedById: cashierAId, success: false, createdAt: now },
          { organizationId, attemptedById: cashierBId, success: false, createdAt: now },
        ],
      })

      const cashierScope = await selectRecentFailures(db, 'CASHIER', organizationId, cashierAId, now)
      const orgScope = await selectRecentFailures(db, 'ORGANIZATION', organizationId, cashierAId, now)

      expect(cashierScope.length).toBe(2)
      expect(orgScope.length).toBe(3)
      expect(orgScope.length).not.toBe(cashierScope.length)
    })
  })

  // ─── consumeApproval — مجوز یک‌بارمصرف ───────────────────────────────────
  describe('consumeApproval — یک‌بارمصرف و محدود به batchId/زمان', () => {
    async function createSuccessAttempt(overrides: { createdAt?: Date; batchId?: string | null } = {}) {
      return db.managerPinAttempt.create({
        data: {
          organizationId,
          attemptedById: cashierAId,
          matchedUserId: managerId,
          success: true,
          batchId: overrides.batchId ?? 'batch-1',
          createdAt: overrides.createdAt ?? new Date(),
        },
      })
    }

    it('مصرف اول موفق، مصرف دوم همان approvalId رد می‌شود', async () => {
      const attempt = await createSuccessAttempt()

      const first = await db.$transaction((tx) =>
        consumeApproval(tx, { approvalId: attempt.id, organizationId, cashierUserId: cashierAId, batchId: 'batch-1' }),
      )
      expect(first.ok).toBe(true)
      if (first.ok) {
        expect(first.managerId).toBe(managerId)
      }

      const second = await db.$transaction((tx) =>
        consumeApproval(tx, { approvalId: attempt.id, organizationId, cashierUserId: cashierAId, batchId: 'batch-1' }),
      )
      expect(second.ok).toBe(false)
    })

    it('مجوز مربوط به batchId دیگر رد می‌شود', async () => {
      const attempt = await createSuccessAttempt({ batchId: 'batch-2' })
      const result = await db.$transaction((tx) =>
        consumeApproval(tx, { approvalId: attempt.id, organizationId, cashierUserId: cashierAId, batchId: 'batch-OTHER' }),
      )
      expect(result.ok).toBe(false)
    })

    it('مجوز ۶ دقیقه‌ای (خارج از پنجرهٔ ۵ دقیقه) رد می‌شود', async () => {
      const sixMinutesAgo = new Date(Date.now() - 6 * 60_000)
      const attempt = await createSuccessAttempt({ createdAt: sixMinutesAgo, batchId: 'batch-3' })
      const result = await db.$transaction((tx) =>
        consumeApproval(tx, { approvalId: attempt.id, organizationId, cashierUserId: cashierAId, batchId: 'batch-3' }),
      )
      expect(result.ok).toBe(false)
    })
  })

  // ─── verifyManagerPin/verifyManagerPinWithScope — scope تزریق‌شده ────────
  describe('verifyManagerPin — scope تزریق‌شده در تست', () => {
    it('PIN درست ⟶ ok=true با approvalId، بی managerId/managerPinHash در پاسخ', async () => {
      const result = await verifyManagerPinWithScope(
        db,
        'CASHIER',
        { organizationId, attemptedById: cashierAId, pin: MANAGER_PIN },
        new Date(),
      )
      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(typeof result.approvalId).toBe('string')
        expect(result.method).toBe('MANAGER_PIN')
        expect('managerId' in result).toBe(false)
        expect('managerPinHash' in result).toBe(false)
      }
    })

    it('PIN غلط ⟶ status=400 با remaining، بی لو دادن کدام مدیر', async () => {
      const result = await verifyManagerPinWithScope(
        db,
        'CASHIER',
        { organizationId, attemptedById: cashierBId, pin: '0000' },
        new Date(),
      )
      expect(result.ok).toBe(false)
      if (!result.ok && result.status === 400) {
        expect(result.error).toBe('کد عبور مدیریت نادرست است')
        expect(typeof result.remaining).toBe('number')
      } else {
        throw new Error('expected status 400')
      }
    })

    it('scope=null تزریق‌شده ⟶ 503 فارسی و صفر ردیف تازه در ManagerPinAttempt', async () => {
      const before = await db.managerPinAttempt.count({ where: { organizationId } })
      const result = await verifyManagerPin(
        { organizationId, attemptedById: cashierAId, pin: MANAGER_PIN },
        { scope: null },
      )
      const after = await db.managerPinAttempt.count({ where: { organizationId } })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.status).toBe(503)
      }
      expect(after).toBe(before)
    })
  })
})
