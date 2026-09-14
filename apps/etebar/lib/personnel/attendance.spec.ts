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
      select: { attendanceStatus: true, attendanceListDate: true },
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
