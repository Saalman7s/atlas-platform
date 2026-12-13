import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => ({ user: { id: 'ADMIN_ID_PLACEHOLDER', organizationId: 'ORG_ID_PLACEHOLDER', role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })) }
})

describe('attendance CSV export', () => {
  let orgId: string
  let adminId: string
  let clubId: string
  let memberId: string
  let membershipId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Test Org', slug: `test-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id

    const admin = await db.user.create({ data: { name: 'Admin', email: `admin-${Date.now()}@example.com`, password: '!', role: 'SUPER_ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)

    const memberUser = await db.user.create({ data: { name: 'Member One', email: `member-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    memberId = memberUser.id

    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `club-${Date.now()}`, name: 'Club A', summary: 's' }, select: { id: true } })
    clubId = club.id

    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberId, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id

    // Session 1 (in range)
    await db.growthClubAttendanceSession.create({
      data: { organizationId: orgId, clubId, createdById: adminId, title: 'Session 1', sessionDate: new Date('2026-01-10T00:00:00.000Z'), records: { create: [{ membershipId, status: 'PRESENT', note: '=1+1' }] } },
      select: { id: true },
    })
    // Session 2 (out of range)
    await db.growthClubAttendanceSession.create({
      data: { organizationId: orgId, clubId, createdById: adminId, title: 'Session 2', sessionDate: new Date('2026-02-10T00:00:00.000Z'), records: { create: [{ membershipId, status: 'ABSENT' }] } },
      select: { id: true },
    })

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await db.growthClub.deleteMany({ where: { id: clubId } })
    await db.user.deleteMany({ where: { id: { in: [adminId, memberId] } } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('returns CSV with all rows when no filter', async () => {
    const { GET } = await import('../app/api/attendance/export/route')
    const req = new Request(`http://localhost/api/attendance/export`)
    const res = await GET(req)
    expect(res.status).toBe(200)
    const text = await res.text()
    expect(text).toContain('Session 1')
    expect(text).toContain('Session 2')
    expect(text).toContain('Member One')
    expect(text).toContain(",'=1+1")
  })

  it('filters by clubId', async () => {
    const { GET } = await import('../app/api/attendance/export/route')
    const req = new Request(`http://localhost/api/attendance/export?clubId=${clubId}`)
    const res = await GET(req)
    const text = await res.text()
    expect(text).toContain('Session 1')
  })

  it('filters by date range', async () => {
    const { GET } = await import('../app/api/attendance/export/route')
    const req = new Request(`http://localhost/api/attendance/export?from=2026-01-01&to=2026-01-31`)
    const res = await GET(req)
    const text = await res.text()
    expect(text).toContain('Session 1')
    expect(text).not.toContain('Session 2')
  })

  it('returns 403 for invalid clubId', async () => {
    const { GET } = await import('../app/api/attendance/export/route')
    const req = new Request(`http://localhost/api/attendance/export?clubId=nonexistent`)
    const res = await GET(req)
    expect(res.status).toBe(403)
  })
})
