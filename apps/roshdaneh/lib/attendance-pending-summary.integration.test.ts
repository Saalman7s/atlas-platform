import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => ({ user: { id: 'ADMIN_ID_PLACEHOLDER', organizationId: 'ORG_ID_PLACEHOLDER', role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })) }
})

describe('attendance pending + summary', () => {
  let orgId: string
  let adminId: string
  let clubId: string
  let memberId: string
  let membershipId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Test Org2', slug: `test-org2-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'Admin2', email: `admin2-${Date.now()}@example.com`, password: '!', role: 'SUPER_ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    const memberUser = await db.user.create({ data: { name: 'Member Two', email: `member2-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    memberId = memberUser.id
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `club2-${Date.now()}`, name: 'Club B', summary: 's' }, select: { id: true } })
    clubId = club.id
    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberId, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    const today = new Date()
    today.setUTCHours(0, 0, 0, 0)
    await db.growthClubAttendanceSession.create({
      data: { organizationId: orgId, clubId, createdById: adminId, title: 'S1', sessionDate: today, records: { create: [{ membershipId, status: 'PRESENT' }] } },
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

  it('pending excludes clubs with a session today', async () => {
    const { GET } = await import('../app/api/attendance/pending/route')
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.pending.some((c: { id: string }) => c.id === clubId)).toBe(false)
  })

  it('summary returns weekly aggregate', async () => {
    const { GET } = await import('../app/api/attendance/summary/route')
    const req = new Request(`http://localhost/api/attendance/summary?clubId=${clubId}&weeks=4`)
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.totalSessions).toBeGreaterThanOrEqual(1)
    expect(Array.isArray(body.weeks)).toBe(true)
  })

  it('summary requires clubId', async () => {
    const { GET } = await import('../app/api/attendance/summary/route')
    const req = new Request(`http://localhost/api/attendance/summary`)
    const res = await GET(req)
    expect(res.status).toBe(422)
  })
})
