import { beforeEach, describe, expect, it, vi } from 'vitest'

// ── mock @/lib/db ────────────────────────────────────────────────────────────
const queryRaw = vi.fn()
const executeRaw = vi.fn()
const findMany = vi.fn()
const findUniqueFee = vi.fn()

vi.mock('@/lib/db', () => ({
  db: {
    $queryRaw: queryRaw,
    $executeRaw: executeRaw,
    sharePurchase: { findMany, findUnique: findUniqueFee },
  },
  Prisma: {},
}))

// ── mock lib/zibal ──────────────────────────────────────────────────────────
const inquiryZibalPayment = vi.fn()
const verifyZibalPayment = vi.fn()
vi.mock('@/lib/zibal', () => ({ inquiryZibalPayment, verifyZibalPayment }))

// ── mock payment-finalize ────────────────────────────────────────────────────
const finalizeSharePurchasePayment = vi.fn()
vi.mock('./payment-finalize', () => ({ finalizeSharePurchasePayment }))

const { runZibalReconcile, ZIBAL_SESSION_LIFETIME_MS } = await import('./zibal-reconcile')

function makeRow(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'purchase-1',
    trackId: 'track-1',
    createdAt: new Date(Date.now() - 10 * 60 * 1000), // ۱۰ دقیقه پیش — بالای حداقل سن ۵ دقیقه
    share: { personnelId: 'p-1', organizationId: 'org-1', membershipNumber: 12, quantity: 10 },
    ...overrides,
  } as never
}

beforeEach(() => {
  vi.clearAllMocks()
  queryRaw.mockResolvedValue([{ locked: true }])
  findUniqueFee.mockResolvedValue(null) // بدون ردیف :fee مگر تست خلافش را بگوید
})

describe('runZibalReconcile — قفل سراسری', () => {
  it('قفل گرفته نشد (نمونه/تیک دیگری در حال اجراست) ⇒ هیچ کاری نمی‌کند و unlock هم صدا نمی‌زند', async () => {
    queryRaw.mockResolvedValue([{ locked: false }])
    await runZibalReconcile()
    expect(findMany).not.toHaveBeenCalled()
    expect(executeRaw).not.toHaveBeenCalled()
  })

  it('قفل گرفته شد ⇒ در پایان حتماً pg_advisory_unlock صدا زده می‌شود (حتی اگر ردیفی نبود)', async () => {
    findMany.mockResolvedValue([])
    await runZibalReconcile()
    expect(executeRaw).toHaveBeenCalledTimes(1)
  })
})

describe('runZibalReconcile — مسیر هر ردیف', () => {
  it('status=1 ⇒ verify می‌زند و نتیجه را به finalize می‌دهد (همان نهایی‌سازی callback)', async () => {
    findMany.mockResolvedValue([makeRow()])
    inquiryZibalPayment.mockResolvedValue({ ok: true, status: 1 })
    verifyZibalPayment.mockResolvedValue({ ok: true, paid: true, refNumber: 'r1', cardNumber: '6219********1234' })
    finalizeSharePurchasePayment.mockResolvedValue('PAID')

    await runZibalReconcile()

    expect(verifyZibalPayment).toHaveBeenCalledWith('track-1')
    expect(finalizeSharePurchasePayment).toHaveBeenCalledWith(
      expect.objectContaining({ paid: true, refNumber: 'r1', cardNumber: '6219********1234', gatewayStatus: 1 }),
    )
  })

  it('status=3 (کد نهایی شکست) ⇒ بدون verify، مستقیم finalize با paid=false', async () => {
    findMany.mockResolvedValue([makeRow()])
    inquiryZibalPayment.mockResolvedValue({ ok: true, status: 3 })
    finalizeSharePurchasePayment.mockResolvedValue('FAILED')

    await runZibalReconcile()

    expect(verifyZibalPayment).not.toHaveBeenCalled()
    expect(finalizeSharePurchasePayment).toHaveBeenCalledWith(expect.objectContaining({ paid: false, gatewayStatus: 3 }))
  })

  it('status=-1 و هنوز زیر مهلت ⇒ کاری نمی‌کند (نه finalize نه verify) — تیک بعدی دوباره چک می‌کند', async () => {
    findMany.mockResolvedValue([makeRow({ createdAt: new Date() })])
    inquiryZibalPayment.mockResolvedValue({ ok: true, status: -1 })

    await runZibalReconcile()

    expect(verifyZibalPayment).not.toHaveBeenCalled()
    expect(finalizeSharePurchasePayment).not.toHaveBeenCalled()
  })

  it('status=-1 بعد از مهلت نشست ⇒ FAILED با gatewayStatus=-1', async () => {
    findMany.mockResolvedValue([makeRow({ createdAt: new Date(Date.now() - ZIBAL_SESSION_LIFETIME_MS - 1000) })])
    inquiryZibalPayment.mockResolvedValue({ ok: true, status: -1 })
    finalizeSharePurchasePayment.mockResolvedValue('FAILED')

    await runZibalReconcile()

    expect(finalizeSharePurchasePayment).toHaveBeenCalledWith(expect.objectContaining({ paid: false, gatewayStatus: -1 }))
  })

  it('خطای inquiry (شبکه) ⇒ هرگز FAILED نمی‌کند، فقط رد می‌شود', async () => {
    findMany.mockResolvedValue([makeRow()])
    inquiryZibalPayment.mockResolvedValue({ ok: false, raw: { error: 'timeout' } })

    await runZibalReconcile()

    expect(finalizeSharePurchasePayment).not.toHaveBeenCalled()
  })

  it('inquiry می‌گوید پرداخت‌شده ولی verify با خطای شبکه مواجه می‌شود ⇒ هرگز FAILED نمی‌کند', async () => {
    findMany.mockResolvedValue([makeRow()])
    inquiryZibalPayment.mockResolvedValue({ ok: true, status: 2 })
    verifyZibalPayment.mockResolvedValue({ ok: false, paid: false, raw: {} })

    await runZibalReconcile()

    expect(finalizeSharePurchasePayment).not.toHaveBeenCalled()
  })

  it('ردیف :fee مربوط به trackId هم در rowIds به finalize می‌رود', async () => {
    findMany.mockResolvedValue([makeRow()])
    findUniqueFee.mockResolvedValue({ id: 'fee-1' })
    inquiryZibalPayment.mockResolvedValue({ ok: true, status: 3 })
    finalizeSharePurchasePayment.mockResolvedValue('FAILED')

    await runZibalReconcile()

    expect(findUniqueFee).toHaveBeenCalledWith({ where: { trackId: 'track-1:fee' }, select: { id: true } })
    expect(finalizeSharePurchasePayment).toHaveBeenCalledWith(expect.objectContaining({ rowIds: ['purchase-1', 'fee-1'] }))
  })
})

describe('runZibalReconcile — فیلتر select', () => {
  it('query روی PENDING + ZIBAL + trackId غیرخالی + NOT ختم به :fee + createdAt قدیمی‌تر از ۵ دقیقه است', async () => {
    findMany.mockResolvedValue([])
    await runZibalReconcile()
    const args = findMany.mock.calls[0][0]
    expect(args.where.status).toBe('PENDING')
    expect(args.where.paymentMethod).toBe('ZIBAL')
    expect(args.where.trackId).toEqual({ not: null })
    expect(args.where.NOT).toEqual({ trackId: { endsWith: ':fee' } })
    expect(args.where.createdAt.lt).toBeInstanceOf(Date)
  })
})
