import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PATCH } from '@/app/api/clubs/[id]/members/[membershipId]/route'

const mocks = vi.hoisted(() => ({
  clubScope: vi.fn(),
  legacyViewer: vi.fn(),
  legacyClub: vi.fn(),
  legacyMembership: vi.fn(),
  updateClub: vi.fn(),
  verifyLevelTwo: vi.fn(),
  verifyPassword: vi.fn(),
}))

vi.mock('@/bonyad/lib/clubs/access', () => ({ getClubScope: mocks.clubScope }))
vi.mock('@/bonyad/lib/db', () => ({ db: {} }))
vi.mock('@/lib/club-access', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/club-access')>(), getViewer: mocks.legacyViewer,
}))
vi.mock('@/lib/governance/level-two', () => ({ hasLevelTwo: mocks.verifyLevelTwo }))
vi.mock('@/lib/governance/reauth', () => ({ verifyCurrentPassword: mocks.verifyPassword }))
vi.mock('@/lib/db', () => {
  const tables = {
    club: { findUnique: mocks.legacyClub, update: mocks.updateClub },
    clubMembership: { findUnique: mocks.legacyMembership },
    user: { findFirst: vi.fn(({ where }) => ({ id: where.id, role: 'personal', isSuperuser: false })) },
    governanceAudit: { create: vi.fn() },
  }
  return { db: { ...tables, $transaction: (change: (tx: typeof tables) => unknown) => change(tables) } }
})
vi.mock('@/lib/push', () => ({ queuePushToUsers: vi.fn() }))

const params = Promise.resolve({ id: 'club', membershipId: 'target' })
const request = (body: object) => new Request('http://localhost/api/clubs/club/members/target', {
  method: 'PATCH',
  body: JSON.stringify(body),
})

beforeEach(() => {
  vi.resetAllMocks()
})

describe('مسیر مشترک تغییر عضویت باشگاه', () => {
  it('درخواست مدیر قدیمی را با شناسهٔ کاربر در دادهٔ اجتماعی پردازش می‌کند', async () => {
    mocks.legacyViewer.mockResolvedValue({ id: 'manager', levelTwoVerified: true })
    mocks.legacyClub.mockResolvedValue({ id: 'club', managerId: 'manager', name: 'باشگاه' })
    mocks.legacyMembership.mockResolvedValue({ userId: 'target', status: 'approved' })

    mocks.verifyLevelTwo.mockResolvedValue(true)
    mocks.verifyPassword.mockResolvedValue({ assertCurrent: vi.fn() })
    const result = await PATCH(request({ manager: true }), { params })

    expect(result.status).toBe(200)
    expect(mocks.legacyMembership).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId_clubId: { userId: 'target', clubId: 'club' } },
    }))
    expect(mocks.updateClub).toHaveBeenCalledWith({ where: { id: 'club' }, data: { managerId: 'target' } })
    expect(mocks.clubScope).not.toHaveBeenCalled()
  })

  it('درخواست سازمانی را بدون عضویت فعال رد می‌کند', async () => {
    mocks.clubScope.mockResolvedValue(null)

    const result = await PATCH(request({ status: 'ACTIVE', role: 'OWNER' }), { params })

    expect(result.status).toBe(403)
    expect(mocks.legacyViewer).not.toHaveBeenCalled()
  })
})
