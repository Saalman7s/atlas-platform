import { beforeEach, describe, expect, it, vi } from 'vitest'

// ── mock @/lib/db ────────────────────────────────────────────────────────────
const updateMany = vi.fn()
const findUniquePurchase = vi.fn()
const findFirstPurchase = vi.fn()
const findUniqueShare = vi.fn()
const updateShare = vi.fn()
const findUniquePersonnel = vi.fn()
const findManyUser = vi.fn(async (): Promise<Array<{ id: string }>> => [])
const createManyNotification = vi.fn()
const executeRaw = vi.fn()

/** `$transaction` واقعی Prisma فقط callback را با یک `tx` صدا می‌زند — این mock همان را تقلید می‌کند. */
const transaction = vi.fn(async (fn: (tx: unknown) => unknown) =>
  fn({
    $executeRaw: executeRaw,
    sharePurchase: { findUnique: findUniquePurchase, findFirst: findFirstPurchase, updateMany },
    share: { findUnique: findUniqueShare, update: updateShare },
  }),
)

vi.mock('@/lib/db', () => ({
  db: {
    sharePurchase: { updateMany, findUnique: findUniquePurchase, findFirst: findFirstPurchase },
    share: { findUnique: findUniqueShare, update: updateShare },
    personnel: { findUnique: findUniquePersonnel },
    user: { findMany: findManyUser },
    notification: { createMany: createManyNotification },
    $transaction: transaction,
  },
  Prisma: {},
}))

const getShareSettings = vi.fn(async () => ({ issuanceFee: 100_000, minQuantity: 1, maxQuantity: 20 }))
vi.mock('./share-settings', () => ({ getShareSettings }))

const sendSharePaidSMS = vi.fn()
const sendShareApprovedSMS = vi.fn()
vi.mock('./purchase-sms', () => ({ sendSharePaidSMS, sendShareApprovedSMS }))

const { finalizeSharePurchasePayment } = await import('./payment-finalize')

// ── fixtures ─────────────────────────────────────────────────────────────────
function makePurchase(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'purchase-1',
    shareId: 'share-1',
    quantity: 5,
    totalAmount: 1_000_000,
    status: 'PENDING',
    share: {
      id: 'share-1',
      personnelId: 'personnel-1',
      organizationId: 'org-1',
      membershipNumber: 12,
      quantity: 10,
    },
    ...overrides,
  } as never
}

beforeEach(() => {
  vi.clearAllMocks()
  getShareSettings.mockResolvedValue({ issuanceFee: 100_000, minQuantity: 1, maxQuantity: 20 })
  findManyUser.mockResolvedValue([])
  findUniquePersonnel.mockResolvedValue(null)
})

describe('finalizeSharePurchasePayment — paid=false (شکست درگاه)', () => {
  it('FAILED برمی‌گرداند و updateMany را با گارد PROCESSABLE صدا می‌زند (ایمنی رقابت)', async () => {
    updateMany.mockResolvedValue({ count: 1 })
    const outcome = await finalizeSharePurchasePayment({
      purchase: makePurchase(),
      rowIds: ['purchase-1', 'fee-1'],
      paid: false,
      gatewayStatus: 3,
    })
    expect(outcome).toBe('FAILED')
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['purchase-1', 'fee-1'] }, status: { in: ['PENDING', 'CANCELLED', 'FAILED'] } },
      data: { status: 'FAILED', gatewayStatus: 3 },
    })
  })

  it('گارد رقابت: ردیفی که دیگر PROCESSABLE نیست (مثلاً callback هم‌زمان قبلاً PAID‌اش کرد) بی‌اثر می‌ماند', async () => {
    // updateMany با where روی status-in-PROCESSABLE صدا زده می‌شود؛ روی دیتابیس واقعی چون ردیف دیگر
    // در آن مجموعه نیست count=0 می‌شود — خودِ mock هم فرقی نمی‌کند، نکتهٔ تست این است که فراخوانی
    // بدون این گارد اتفاق نمی‌افتد (یعنی هرگز status را بدون شرط عوض نمی‌کند).
    updateMany.mockResolvedValue({ count: 0 })
    await finalizeSharePurchasePayment({ purchase: makePurchase(), rowIds: ['purchase-1'], paid: false, gatewayStatus: -1 })
    const call = updateMany.mock.calls[0][0]
    expect(call.where.status).toEqual({ in: ['PENDING', 'CANCELLED', 'FAILED'] })
  })
})

describe('finalizeSharePurchasePayment — paid=true', () => {
  it('سهامدار قدیمی (membershipNumber دارد) ⇒ PAID، موجودی اضافه می‌شود، فقط پیامک تأیید', async () => {
    findUniquePurchase.mockResolvedValue({ id: 'purchase-1', status: 'PENDING', quantity: 5 })
    findUniqueShare.mockResolvedValue({ id: 'share-1', membershipNumber: 12, quantity: 10 })
    updateMany.mockResolvedValue({ count: 1 })
    updateShare.mockResolvedValue({})
    findUniquePersonnel.mockResolvedValue({ firstName: 'علی', lastName: 'رضایی', mobile: '0912', mobileVerifiedNumber: null })

    const outcome = await finalizeSharePurchasePayment({
      purchase: makePurchase(),
      rowIds: ['purchase-1', 'fee-1'],
      paid: true,
      refNumber: 'ref-1',
      cardNumber: '6219********1234',
      gatewayStatus: 1,
    })

    expect(outcome).toBe('PAID')
    expect(updateShare).toHaveBeenCalledWith({ where: { id: 'share-1' }, data: { quantity: { increment: 5 } } })
    await vi.waitFor(() => expect(sendShareApprovedSMS).toHaveBeenCalled())
    expect(sendSharePaidSMS).not.toHaveBeenCalled()
  })

  it('سهامدار جدید (بدون membershipNumber) و بدون خرید دیگر در انتظار ⇒ AWAITING_APPROVAL + اطلاع مدیران + پیامک قالب ۱', async () => {
    findUniquePurchase.mockResolvedValue({ id: 'purchase-1', status: 'PENDING', quantity: 5 })
    findUniqueShare.mockResolvedValue({ id: 'share-1', membershipNumber: null, quantity: 0 })
    findFirstPurchase.mockResolvedValue(null)
    updateMany.mockResolvedValue({ count: 1 })
    findManyUser.mockResolvedValue([{ id: 'admin-1' }])
    findUniquePersonnel.mockResolvedValue({ firstName: 'سارا', lastName: 'احمدی', mobile: '0913', mobileVerifiedNumber: null })

    const outcome = await finalizeSharePurchasePayment({
      purchase: makePurchase({ share: { id: 'share-1', personnelId: 'p-2', organizationId: 'org-1', membershipNumber: null, quantity: 0 } }),
      rowIds: ['purchase-1'],
      paid: true,
      gatewayStatus: 2,
    })

    expect(outcome).toBe('AWAITING_APPROVAL')
    expect(createManyNotification).toHaveBeenCalled()
    await vi.waitFor(() => expect(sendSharePaidSMS).toHaveBeenCalled())
  })

  it('رقابت callback/reconciler: ردیف بین خواندن و اعمال قبلاً PAID شده ⇒ ALREADY_APPLIED، بدون پیامک دوباره', async () => {
    findUniquePurchase.mockResolvedValue({ id: 'purchase-1', status: 'PAID', quantity: 5 })

    const outcome = await finalizeSharePurchasePayment({
      purchase: makePurchase(),
      rowIds: ['purchase-1'],
      paid: true,
      gatewayStatus: 1,
    })

    expect(outcome).toBe('ALREADY_APPLIED')
    expect(updateShare).not.toHaveBeenCalled()
    expect(sendSharePaidSMS).not.toHaveBeenCalled()
    expect(sendShareApprovedSMS).not.toHaveBeenCalled()
  })

  it('عبور از سقف بعد از پرداخت ⇒ REJECTED_OVER_CAP + اطلاع مدیران، بدون افزایش موجودی', async () => {
    findUniquePurchase.mockResolvedValue({ id: 'purchase-1', status: 'PENDING', quantity: 15 })
    findUniqueShare.mockResolvedValue({ id: 'share-1', membershipNumber: 12, quantity: 10 }) // 10+15 > 20
    updateMany.mockResolvedValue({ count: 1 })
    findManyUser.mockResolvedValue([{ id: 'admin-1' }])

    const outcome = await finalizeSharePurchasePayment({
      purchase: makePurchase({ quantity: 15 }),
      rowIds: ['purchase-1'],
      paid: true,
      gatewayStatus: 1,
    })

    expect(outcome).toBe('REJECTED_OVER_CAP')
    expect(updateShare).not.toHaveBeenCalled()
    expect(createManyNotification).toHaveBeenCalled()
  })
})
