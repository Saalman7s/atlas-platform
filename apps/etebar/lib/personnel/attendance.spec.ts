import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthDbUser } from '@atlas/auth'

const findFirst = vi.fn()
vi.mock('@/lib/db', () => ({ db: { personnel: { findFirst } } }))

const { getSignInBlock, personnelCanSignIn } = await import('./attendance')

const user = (role: string): AuthDbUser => ({
  id: 'user-1',
  name: 'کاربر آزمایشی',
  email: null,
  phone: '09120000000',
  password: null,
  role,
  organizationId: 'org-1',
  isActive: true,
})

describe('canSignIn اعتبار (گیت غیبت)', () => {
  beforeEach(() => findFirst.mockReset())

  it('پرسنل غایب → 423 با پیام غیبت و تاریخ لیست', async () => {
    findFirst.mockResolvedValue({ attendanceStatus: 'ABSENT', attendanceListDate: '1405/06/11' })
    const decision = await personnelCanSignIn(user('PERSONNEL'))
    expect(decision).toEqual({ ok: false, code: 423, message: expect.stringContaining('1405/06/11') })
    expect(findFirst).toHaveBeenCalledWith({
      where: { userId: 'user-1', deletedAt: null },
      select: {
        attendanceStatus: true,
        attendanceListDate: true,
        registrationApprovalStatus: true,
        registrationReviewNote: true,
      },
    })
  })

  it('پرسنل حاضر و مامور → آزاد', async () => {
    findFirst.mockResolvedValueOnce({ attendanceStatus: 'PRESENT', attendanceListDate: '1405/06/11' })
    expect(await personnelCanSignIn(user('PERSONNEL'))).toEqual({ ok: true })
    findFirst.mockResolvedValueOnce({ attendanceStatus: 'ON_MISSION', attendanceListDate: '1405/06/11' })
    expect(await personnelCanSignIn(user('PERSONNEL'))).toEqual({ ok: true })
  })

  it('کاربر پرسنل بدون رکورد متصل → آزاد', async () => {
    findFirst.mockResolvedValue(null)
    expect(await personnelCanSignIn(user('PERSONNEL'))).toEqual({ ok: true })
  })

  it('مدیری که خودش پرسنل غایب است مسدود نمی‌شود (دیتابیس اصلاً خوانده نمی‌شود)', async () => {
    findFirst.mockResolvedValue({ attendanceStatus: 'ABSENT', attendanceListDate: '1405/06/11' })
    for (const role of ['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION_ADMIN', 'OPERATOR', 'SUPPLIER']) {
      expect(await personnelCanSignIn(user(role))).toEqual({ ok: true })
    }
    expect(findFirst).not.toHaveBeenCalled()
  })

  it('غیبت بدون تاریخ لیست → پیام بدون تاریخ', async () => {
    findFirst.mockResolvedValue({ attendanceStatus: 'ABSENT', attendanceListDate: null })
    const block = await getSignInBlock({ id: 'user-1', role: 'PERSONNEL' })
    expect(block).toMatchObject({ reason: 'ABSENT', code: 423, attendanceListDate: null })
    expect(block?.message).not.toContain('{{date}}')
  })
})

describe('canSignIn اعتبار (گیت تأیید ثبت‌نام خارج از فهرست — registration-v2)', () => {
  beforeEach(() => findFirst.mockReset())

  it('registrationApprovalStatus=PENDING → 423 با reason: PENDING_APPROVAL', async () => {
    findFirst.mockResolvedValue({ attendanceStatus: 'PRESENT', attendanceListDate: null, registrationApprovalStatus: 'PENDING', registrationReviewNote: null })
    const decision = await personnelCanSignIn(user('PERSONNEL'))
    expect(decision).toEqual({ ok: false, code: 423, message: expect.any(String) })
    const block = await getSignInBlock({ id: 'user-1', role: 'PERSONNEL' })
    expect(block).toMatchObject({ reason: 'PENDING_APPROVAL', code: 423, attendanceListDate: null })
  })

  it('PENDING و ABSENT هم‌زمان → PENDING_APPROVAL اولویت دارد', async () => {
    findFirst.mockResolvedValue({
      attendanceStatus: 'ABSENT',
      attendanceListDate: '1405/06/11',
      registrationApprovalStatus: 'PENDING',
      registrationReviewNote: null,
    })
    const block = await getSignInBlock({ id: 'user-1', role: 'PERSONNEL' })
    expect(block?.reason).toBe('PENDING_APPROVAL')
  })

  it('APPROVED + ABSENT → ABSENT (گیت تأیید مانع گیت غیبت نمی‌شود)', async () => {
    findFirst.mockResolvedValue({
      attendanceStatus: 'ABSENT',
      attendanceListDate: '1405/06/11',
      registrationApprovalStatus: 'APPROVED',
      registrationReviewNote: null,
    })
    const block = await getSignInBlock({ id: 'user-1', role: 'PERSONNEL' })
    expect(block?.reason).toBe('ABSENT')
  })

  it('REJECTED با یادداشت مدیر → پیام شامل یادداشت', async () => {
    findFirst.mockResolvedValue({
      attendanceStatus: 'PRESENT',
      attendanceListDate: null,
      registrationApprovalStatus: 'REJECTED',
      registrationReviewNote: 'مدارک ناقص است',
    })
    const block = await getSignInBlock({ id: 'user-1', role: 'PERSONNEL' })
    expect(block).toMatchObject({ reason: 'REJECTED', code: 423 })
    expect(block?.message).toContain('مدارک ناقص است')
  })

  it('REJECTED بی یادداشت مدیر → پیام عمومی بی {{note}}', async () => {
    findFirst.mockResolvedValue({
      attendanceStatus: 'PRESENT',
      attendanceListDate: null,
      registrationApprovalStatus: 'REJECTED',
      registrationReviewNote: null,
    })
    const block = await getSignInBlock({ id: 'user-1', role: 'PERSONNEL' })
    expect(block?.reason).toBe('REJECTED')
    expect(block?.message).not.toContain('{{note}}')
  })

  it('نقش غیر PERSONNEL → null (دیتابیس اصلاً خوانده نمی‌شود)', async () => {
    findFirst.mockResolvedValue({ attendanceStatus: 'PRESENT', attendanceListDate: null, registrationApprovalStatus: 'PENDING', registrationReviewNote: null })
    for (const role of ['ADMIN', 'SUPER_ADMIN', 'ORGANIZATION_ADMIN', 'OPERATOR', 'SUPPLIER']) {
      expect(await getSignInBlock({ id: 'user-1', role })).toBeNull()
    }
    expect(findFirst).not.toHaveBeenCalled()
  })
})
