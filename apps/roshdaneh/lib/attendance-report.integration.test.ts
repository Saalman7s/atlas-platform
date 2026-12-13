import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => null) }
})

describe('attendance report endpoint', () => {
  let orgId: string
  let adminId: string
  let clubId: string
  let membershipId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Rep Org', slug: `rep-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminRep', email: `adminrep-${Date.now()}@example.com`, password: '!', role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    await db.organizationMembership.create({ data: { userId: adminId, organizationId: orgId, role: 'ADMIN', active: true } }).catch(() => {})
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `clubrep-${Date.now()}`, name: 'Club Rep', summary: 'r' }, select: { id: true } })
    clubId = club.id
    const memberUser = await db.user.create({ data: { name: 'MemRep', email: `memrep-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberUser.id, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    await db.growthClubAttendanceSession.create({ data: { organizationId: orgId, clubId, createdById: adminId, title: 'S', sessionDate: new Date(), records: { create: [{ membershipId, status: 'PRESENT' }] } } })
    await db.growthClubAttendanceSession.create({ data: { organizationId: orgId, clubId, createdById: adminId, title: 'S2', sessionDate: new Date(), records: { create: [{ membershipId, status: 'ABSENT' }] } } })

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'ADMIN', actualRole: 'ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await db.growthClub.deleteMany({ where: { id: clubId } })
    if (orgId) await db.organizationMembership.deleteMany({ where: { organizationId: orgId } }).catch(() => {})
    if (adminId) await db.user.deleteMany({ where: { id: adminId } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('aggregates per member', async () => {
    const { GET } = await import('../app/api/attendance/report/route')
    const req = new Request('http://localhost/api/attendance/report?months=3')
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    const row = body.rows.find((r: { membershipId: string }) => r.membershipId === membershipId)
    expect(row).toBeTruthy()
    expect(row.total).toBe(2)
    expect(row.present).toBe(1)
    expect(row.absent).toBe(1)
    expect(row.rate).toBe(50)
  })
})
