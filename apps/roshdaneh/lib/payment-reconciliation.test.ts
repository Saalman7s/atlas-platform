import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/itekaf/payment-callback/route'
import { finalizePaymentTransaction } from '@/bonyad/lib/payments/finalize'

const mocks = vi.hoisted(() => ({
  inquiry: vi.fn(),
  verify: vi.fn(),
  find: vi.fn(),
  update: vi.fn(),
  UniqueViolation: class extends Error { code = 'P2002' },
}))

vi.mock('@aatilis/zibal', () => ({ inquiryZibalPayment: mocks.inquiry, verifyZibalPayment: mocks.verify }))
vi.mock('@/bonyad/lib/db', () => ({
  db: { paymentTransaction: { findUnique: mocks.find, updateMany: mocks.update } },
  Prisma: { PrismaClientKnownRequestError: mocks.UniqueViolation },
}))

const callback = (params = 'trackId=order') => new NextRequest(`http://localhost/api/itekaf/payment-callback?${params}`)
const resultParam = (response: Response) => new URL(response.headers.get('location')!).searchParams.get('result')

beforeEach(() => {
  vi.resetAllMocks()
  mocks.find.mockResolvedValue({ id: 'payment', status: 'PENDING', createdAt: new Date(), amountRial: 1200, method: 'ZIBAL' })
  mocks.update.mockResolvedValue({ count: 1 })
})

describe('تطبیق نتیجهٔ پرداخت اعتکاف', () => {
  it('پارامتر بازگشت مرورگر وضعیت پرداخت را تغییر نمی‌دهد', async () => {
    mocks.inquiry.mockResolvedValue({ ok: true, status: -1 })

    expect(resultParam(await GET(callback('trackId=order&success=0&status=7')))).toBe('pending')
    expect(mocks.update).not.toHaveBeenCalled()
    expect(mocks.verify).not.toHaveBeenCalled()
  })

  it('مبلغ استعلام پرداختِ قبلاً تأییدشده با سفارش تطبیق داده می‌شود', async () => {
    mocks.inquiry.mockResolvedValue({ ok: true, status: 1, amountRial: 1200 })
    mocks.verify.mockResolvedValue({ ok: true, paid: true, result: 201 })

    expect(resultParam(await GET(callback()))).toBe('success')
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'PAID' }) }))
  })

  it('پاسخ بدون مبلغ تأییدشده در انتظار رسیدگی می‌ماند', async () => {
    mocks.inquiry.mockResolvedValue({ ok: true, status: 2 })
    mocks.verify.mockResolvedValue({ ok: true, paid: true, result: 201 })

    expect(resultParam(await GET(callback()))).toBe('pending')
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it('رسید متعلق به تراکنش دیگر نتیجهٔ موفق ایجاد نمی‌کند', async () => {
    mocks.update.mockRejectedValue(new mocks.UniqueViolation())

    await expect(finalizePaymentTransaction({ trackId: 'order', paid: true, verifiedAmountRial: 1200, refNumber: 'existing-ref' }))
      .resolves.toBe('REFERENCE_CONFLICT')
  })

  it('بازگشت کارت‌به‌کارت را در مسیر درگاه زیبال پردازش نمی‌کند', async () => {
    mocks.find.mockResolvedValue({ id: 'card', status: 'PENDING', createdAt: new Date(), amountRial: 1200, method: 'CARD_TO_CARD' })

    expect(resultParam(await GET(callback()))).toBe('failed')
    expect(mocks.inquiry).not.toHaveBeenCalled()
    expect(mocks.verify).not.toHaveBeenCalled()
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it('مبلغ نامنطبق را به پرداخت موفق تبدیل نمی‌کند', async () => {
    mocks.inquiry.mockResolvedValue({ ok: true, status: 2 })
    mocks.verify.mockResolvedValue({ ok: true, paid: true, amountRial: 1000 })

    expect(resultParam(await GET(callback()))).toBe('failed')
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'FAILED' }) }))
  })
})
