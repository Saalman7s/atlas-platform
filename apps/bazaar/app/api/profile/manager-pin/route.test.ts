// فاز ۲۷ کارت ۳۰ — تست‌های رفتاری route (GET/PUT/DELETE)، بدون DB واقعی: `next-auth/next`
// (نشست) و `@/lib/db` (کاربر) mock می‌شوند، bcrypt واقعی اجرا می‌شود (نه mock) تا
// مسیر رمز/PIN واقعاً سنجیده شود، نه فرضش.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'

const mockFindUnique = vi.fn()
const mockFindMany = vi.fn()
const mockUpdate = vi.fn()
const mockGetServerSession = vi.fn()

vi.mock('@/lib/db', () => ({
  db: {
    user: {
      findUnique: mockFindUnique,
      findMany: mockFindMany,
      update: mockUpdate,
    },
  },
}))

vi.mock('next-auth/next', () => ({
  getServerSession: mockGetServerSession,
}))

vi.mock('@/lib/auth', () => ({ authOptions: {} }))

const { GET, PUT, DELETE } = await import('./route')

const CURRENT_PASSWORD = 'secret-current-password'
let currentPasswordHash: string

beforeAll(async () => {
  currentPasswordHash = await bcrypt.hash(CURRENT_PASSWORD, 10)
})

function sessionAs(role: 'OPERATOR' | 'ADMIN' | 'SUPER_ADMIN', organizationId: string | null = 'org-1') {
  mockGetServerSession.mockResolvedValue({
    user: { id: 'user-1', name: 'مدیر', email: 'm@example.com', role, organizationId },
  })
}

function putRequest(body: unknown) {
  return new NextRequest('http://localhost/api/profile/manager-pin', {
    method: 'PUT',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })
}

function deleteRequest(body: unknown) {
  return new NextRequest('http://localhost/api/profile/manager-pin', {
    method: 'DELETE',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })
}

beforeEach(() => {
  mockFindUnique.mockReset()
  mockFindMany.mockReset()
  mockUpdate.mockReset()
  mockGetServerSession.mockReset()
})

describe('GET /api/profile/manager-pin', () => {
  it('canSetPin=false برای OPERATOR، hasPin از managerPinHash، هرگز خودِ هش برنمی‌گردد', async () => {
    sessionAs('OPERATOR')
    const setAt = new Date('2026-11-01T00:00:00.000Z')
    mockFindUnique.mockResolvedValue({
      role: 'OPERATOR',
      organizationId: 'org-1',
      managerPinHash: 'some-bcrypt-hash',
      managerPinLength: 4,
      managerPinSetAt: setAt,
      organization: { featureTracing: true },
    })

    const res = await GET()
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json).toEqual({
      hasPin: true,
      pinLength: 4,
      managerPinSetAt: setAt.toISOString(),
      featureTracing: true,
      canSetPin: false,
    })
    expect(json.managerPinHash).toBeUndefined()
    expect(JSON.stringify(json)).not.toContain('some-bcrypt-hash')
  })

  it('canSetPin=true برای ADMIN با سازمان', async () => {
    sessionAs('ADMIN')
    mockFindUnique.mockResolvedValue({
      role: 'ADMIN',
      organizationId: 'org-1',
      managerPinHash: null,
      managerPinLength: null,
      managerPinSetAt: null,
      organization: { featureTracing: false },
    })

    const json = await (await GET()).json()
    expect(json.canSetPin).toBe(true)
    expect(json.hasPin).toBe(false)
    expect(json.managerPinSetAt).toBeNull()
  })

  it('canSetPin=false برای ADMIN بدون سازمان (سوپرادمین سکویی)', async () => {
    sessionAs('ADMIN', null)
    mockFindUnique.mockResolvedValue({
      role: 'ADMIN',
      organizationId: null,
      managerPinHash: null,
      managerPinLength: null,
      managerPinSetAt: null,
      organization: null,
    })

    const json = await (await GET()).json()
    expect(json.canSetPin).toBe(false)
  })
})

describe('PUT /api/profile/manager-pin', () => {
  it('نقش OPERATOR → ۴۰۳', async () => {
    sessionAs('OPERATOR')
    const res = await PUT(putRequest({ currentPassword: CURRENT_PASSWORD, pin: '4728', pinLength: 4 }))
    expect(res.status).toBe(403)
  })

  it('رمز حساب غلط → ۴۰۰', async () => {
    sessionAs('ADMIN')
    mockFindUnique.mockResolvedValue({ id: 'user-1', password: currentPasswordHash, organizationId: 'org-1' })

    const res = await PUT(putRequest({ currentPassword: 'wrong-password', pin: '4728', pinLength: 4 }))
    expect(res.status).toBe(400)
  })

  it('organizationId = NULL → ۴۲۲', async () => {
    sessionAs('ADMIN', null)
    mockFindUnique.mockResolvedValue({ id: 'user-1', password: currentPasswordHash, organizationId: null })

    const res = await PUT(putRequest({ currentPassword: CURRENT_PASSWORD, pin: '4728', pinLength: 4 }))
    expect(res.status).toBe(422)
  })

  it('PIN ضعیف (۱۲۳۴) → ۴۲۲', async () => {
    sessionAs('ADMIN')
    mockFindUnique.mockResolvedValue({ id: 'user-1', password: currentPasswordHash, organizationId: 'org-1' })

    const res = await PUT(putRequest({ currentPassword: CURRENT_PASSWORD, pin: '1234', pinLength: 4 }))
    expect(res.status).toBe(422)
  })

  it('pinLength ناهم‌خوان با طول واقعی PIN → ۴۲۲', async () => {
    sessionAs('ADMIN')
    mockFindUnique.mockResolvedValue({ id: 'user-1', password: currentPasswordHash, organizationId: 'org-1' })

    const res = await PUT(putRequest({ currentPassword: CURRENT_PASSWORD, pin: '4728', pinLength: 6 }))
    expect(res.status).toBe(422)
  })

  it('برخورد یکتایی با PIN مدیر دیگر در همان سازمان → ۴۲۲، بدون لو رفتن نام مدیر دیگر', async () => {
    sessionAs('ADMIN')
    mockFindUnique.mockResolvedValue({ id: 'user-1', password: currentPasswordHash, organizationId: 'org-1' })
    const otherManagerPinHash = await bcrypt.hash('4728', 10)
    mockFindMany.mockResolvedValue([{ managerPinHash: otherManagerPinHash }])

    const res = await PUT(putRequest({ currentPassword: CURRENT_PASSWORD, pin: '4728', pinLength: 4 }))
    const json = await res.json()

    expect(res.status).toBe(422)
    expect(json.error).not.toMatch(/[a-zA-Z۰-۹]{2,}@|نام/) // پیامِ خطا نامی ندارد
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('موفق: بدون برخورد، PIN ذخیره می‌شود و پاسخ هرگز هش را ندارد', async () => {
    sessionAs('ADMIN')
    mockFindUnique.mockResolvedValue({ id: 'user-1', password: currentPasswordHash, organizationId: 'org-1' })
    mockFindMany.mockResolvedValue([])
    mockUpdate.mockResolvedValue({})

    const res = await PUT(putRequest({ currentPassword: CURRENT_PASSWORD, pin: '4728', pinLength: 4 }))
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(JSON.stringify(json)).not.toContain('managerPinHash')
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: expect.objectContaining({ managerPinLength: 4 }),
    })
  })
})

describe('DELETE /api/profile/manager-pin', () => {
  it('نقش OPERATOR → ۴۰۳', async () => {
    sessionAs('OPERATOR')
    const res = await DELETE(deleteRequest({ currentPassword: CURRENT_PASSWORD }))
    expect(res.status).toBe(403)
  })

  it('رمز حساب غلط → ۴۰۰', async () => {
    sessionAs('ADMIN')
    mockFindUnique.mockResolvedValue({ id: 'user-1', password: currentPasswordHash })

    const res = await DELETE(deleteRequest({ currentPassword: 'wrong' }))
    expect(res.status).toBe(400)
  })

  it('موفق: هش پاک می‌شود', async () => {
    sessionAs('ADMIN')
    mockFindUnique.mockResolvedValue({ id: 'user-1', password: currentPasswordHash })
    mockUpdate.mockResolvedValue({})

    const res = await DELETE(deleteRequest({ currentPassword: CURRENT_PASSWORD }))
    expect(res.status).toBe(200)
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { managerPinHash: null, managerPinLength: null, managerPinSetAt: null },
    })
  })
})
