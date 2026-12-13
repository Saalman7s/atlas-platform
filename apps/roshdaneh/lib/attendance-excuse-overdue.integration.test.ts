import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => null) }
})

describe('attendance excuse overdue endpoint', () => {
  let orgId: string
  let adminId: string
  let clubId: string
  let membershipId: string
  let requestId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Ov Org', slug: `ov-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminOv', email: `adminov-${Date.now()}@example.com`, password: '!', role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    await db.organizationMembership.create({ data: { userId: adminId, organizationId: orgId, role: 'ADMIN', active: true } }).catch(() => {})
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `clubov-${Date.now()}`, name: 'Club Ov', summary: 'o' }, select: { id: true } })
    clubId = club.id
    const memberUser = await db.user.create({ data: { name: 'MemOv', email: `memov-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberUser.id, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    const req = await db.attendanceExcuseRequest.create({ data: { organizationId: orgId, clubId, membershipId, requestedById: memberUser.id, reason: 'sick', status: 'PENDING', createdAt: new Date(Date.now() - 5 * 86400000) } })
    requestId = req.id

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'ADMIN', actualRole: 'ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.attendanceExcuseRequest.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await db.growthClub.deleteMany({ where: { id: clubId } })
    if (orgId) await db.organizationMembership.deleteMany({ where: { organizationId: orgId } }).catch(() => {})
    if (adminId) await db.user.deleteMany({ where: { id: adminId } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('lists overdue requests', async () => {
    const { GET } = await import('../app/api/attendance/excuse-requests/overdue/route')
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.requests.some((r: { id: string }) => r.id === requestId)).toBe(true)
  })
})
