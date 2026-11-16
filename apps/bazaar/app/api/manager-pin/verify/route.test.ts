// فاز ۲۷ کارت ۳۱ — تست‌های رفتاری route (POST)، بدون DB واقعی: همان الگوی
// app/api/profile/manager-pin/route.test.ts — `next-auth/next` (نشست) mock
// می‌شود؛ این‌جا به‌جای `@/lib/db`، خودِ `@/lib/manager-pin/verify.server` mock
// می‌شود (تنها وابستگی db-دارِ route.ts)، چون منطق قفل/تطبیق/مصرف مال
// `verify.server.test.ts` (DB-backed) است — این فایل فقط نگاشت وضعیت HTTP و شکل
// پاسخ را می‌سنجد، از جمله اینکه هیچ فیلد اضافه‌ای (managerId/managerPinHash) از
// نتیجهٔ داخلی به کلاینت درز نمی‌کند.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const mockVerifyManagerPin = vi.fn()
const mockGetServerSession = vi.fn()

vi.mock('@/lib/manager-pin/verify.server', () => ({
  verifyManagerPin: mockVerifyManagerPin,
}))

vi.mock('next-auth/next', () => ({
  getServerSession: mockGetServerSession,
}))

vi.mock('@/lib/auth', () => ({ authOptions: {} }))

const { POST } = await import('./route')

function sessionAs(role: 'OPERATOR' | 'ADMIN' | 'SUPER_ADMIN', organizationId: string | null = 'org-1') {
  mockGetServerSession.mockResolvedValue({
    user: { id: 'cashier-1', name: 'صندوق‌دار', email: 'c@example.com', role, organizationId },
  })
}

function postRequest(body: unknown) {
  return new NextRequest('http://localhost/api/manager-pin/verify', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })
}

beforeEach(() => {
  mockVerifyManagerPin.mockReset()
  mockGetServerSession.mockReset()
})

describe('POST /api/manager-pin/verify', () => {
  it('بی نشست ⟶ 401، بی فراخوانی verifyManagerPin', async () => {
    mockGetServerSession.mockResolvedValue(null)
    const res = await POST(postRequest({ pin: '1234' }))
    expect(res.status).toBe(401)
    expect(mockVerifyManagerPin).not.toHaveBeenCalled()
  })

  it('کاربر بی‌سازمان ⟶ 403، بی فراخوانی verifyManagerPin', async () => {
    sessionAs('OPERATOR', null)
    const res = await POST(postRequest({ pin: '1234' }))
    expect(res.status).toBe(403)
    expect(mockVerifyManagerPin).not.toHaveBeenCalled()
  })

  it('بدنهٔ نامعتبر (بی pin) ⟶ 422، بی فراخوانی verifyManagerPin', async () => {
    sessionAs('OPERATOR')
    const res = await POST(postRequest({}))
    expect(res.status).toBe(422)
    expect(mockVerifyManagerPin).not.toHaveBeenCalled()
  })

  it('صندوق‌دار OPERATOR مجاز به صدا زدن است — نقش مدیر لازم نیست', async () => {
    sessionAs('OPERATOR')
    mockVerifyManagerPin.mockResolvedValue({
      ok: true,
      approvalId: 'attempt-1',
      managerName: 'مدیر تست',
      method: 'MANAGER_PIN',
      at: new Date('2026-11-16T10:00:00.000Z'),
    })
    const res = await POST(postRequest({ pin: '7392', productId: 'p-1', batchId: 'b-1' }))
    expect(res.status).toBe(200)
    expect(mockVerifyManagerPin).toHaveBeenCalledWith({
      organizationId: 'org-1',
      attemptedById: 'cashier-1',
      pin: '7392',
      productId: 'p-1',
      batchId: 'b-1',
    })
  })

  it('MANAGER_PIN_LOCK_SCOPE=null از lib ⟶ route همان 503 فارسی را عبور می‌دهد', async () => {
    sessionAs('OPERATOR')
    mockVerifyManagerPin.mockResolvedValue({
      ok: false,
      status: 503,
      error: 'قفل تأیید کد مدیریت هنوز پیکربندی نشده — پرسش Q45',
    })
    const res = await POST(postRequest({ pin: '1234' }))
    expect(res.status).toBe(503)
    const json = await res.json()
    expect(json.error).toContain('Q45')
  })

  it('قفل‌شده ⟶ 423 با until، بی هیچ فیلد دیگر', async () => {
    sessionAs('OPERATOR')
    const until = new Date('2026-11-16T10:15:00.000Z')
    mockVerifyManagerPin.mockResolvedValue({ ok: false, status: 423, error: 'قفل است', until })
    const res = await POST(postRequest({ pin: '1234' }))
    expect(res.status).toBe(423)
    const json = await res.json()
    expect(json.ok).toBe(false)
    expect(new Date(json.until).getTime()).toBe(until.getTime())
  })

  it('PIN غلط ⟶ 400 با remaining', async () => {
    sessionAs('OPERATOR')
    mockVerifyManagerPin.mockResolvedValue({
      ok: false,
      status: 400,
      error: 'کد عبور مدیریت نادرست است',
      remaining: 2,
    })
    const res = await POST(postRequest({ pin: '0000' }))
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.remaining).toBe(2)
  })

  it('PIN درست ⟶ پاسخ دقیقاً {ok,approvalId,managerName,method,at} — managerId/managerPinHash حتی اگر lib اشتباهاً برگرداند درز نمی‌کند', async () => {
    sessionAs('OPERATOR')
    mockVerifyManagerPin.mockResolvedValue({
      ok: true,
      approvalId: 'attempt-42',
      managerName: 'مدیر تست',
      method: 'MANAGER_PIN',
      at: new Date('2026-11-16T10:00:00.000Z'),
      // دو فیلد زیر عمداً برای سنجش whitelist اضافه شده‌اند — نباید به JSON برسند.
      managerId: 'user-should-not-leak',
      managerPinHash: 'hash-should-not-leak',
    })
    const res = await POST(postRequest({ pin: '7392' }))
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(Object.keys(json).sort()).toEqual(['approvalId', 'at', 'managerName', 'method', 'ok'])
    expect(json.managerId).toBeUndefined()
    expect(json.managerPinHash).toBeUndefined()
  })
})
