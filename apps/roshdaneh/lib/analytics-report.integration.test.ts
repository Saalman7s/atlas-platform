import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => ({ user: { id: 'ADMIN_ID_PLACEHOLDER', organizationId: 'ORG_ID_PLACEHOLDER', role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })) }
})

describe('attendance analytics', () => {
  let orgId: string
  let adminId: string
  let clubId: string
  let membershipId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Analytics Org', slug: `an-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminA', email: `admina-${Date.now()}@example.com`, password: '!', role: 'SUPER_ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `an-club-${Date.now()}`, name: 'Club A', summary: 's' }, select: { id: true } })
    clubId = club.id
    const memberUser = await db.user.create({ data: { name: 'MemA', email: `mema-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberUser.id, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    await db.growthClubAttendanceSession.create({
      data: { organizationId: orgId, clubId, createdById: adminId, title: 'S1', sessionDate: new Date(), records: { create: [{ membershipId, status: 'ABSENT' }] } },
    })
    // 3 absences for at-risk
    for (let i = 0; i < 2; i++) {
      await db.growthClubAttendanceSession.create({
        data: { organizationId: orgId, clubId, createdById: adminId, title: `S${i + 2}`, sessionDate: new Date(Date.now() - (i + 1) * 86400000), records: { create: [{ membershipId, status: 'ABSENT' }] } },
      })
    }

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await db.growthClub.deleteMany({ where: { id: clubId } })
    await db.user.deleteMany({ where: { id: { in: [adminId] } } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('returns club stats with at-risk members', async () => {
    const { GET } = await import('../app/api/attendance/analytics/route')
    const req = new Request(`http://localhost/api/attendance/analytics?clubId=${clubId}&weeks=8`)
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.clubs.length).toBe(1)
    expect(body.clubs[0].sessions).toBeGreaterThanOrEqual(3)
    expect(body.clubs[0].atRisk.length).toBeGreaterThanOrEqual(1)
  })

  it('requires auth', async () => {
    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue(null)
    const { GET } = await import('../app/api/attendance/analytics/route')
    const req = new Request(`http://localhost/api/attendance/analytics`)
    const res = await GET(req)
    expect(res.status).toBe(403)
  })
})
