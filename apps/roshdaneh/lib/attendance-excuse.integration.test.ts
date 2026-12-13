import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => ({ user: { id: 'ADMIN_ID_PLACEHOLDER', organizationId: 'ORG_ID_PLACEHOLDER', role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })) }
})

describe('attendance excuse requests', () => {
  let orgId: string
  let adminId: string
  let memberId: string
  let clubId: string
  let membershipId: string
  let sessionId: string
  let recordMembershipId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Excuse Org', slug: `excuse-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminE', email: `admine-${Date.now()}@example.com`, password: '!', role: 'SUPER_ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    const memberUser = await db.user.create({ data: { name: 'MemberE', email: `membere-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    memberId = memberUser.id
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `clube-${Date.now()}`, name: 'Club E', summary: 's' }, select: { id: true } })
    clubId = club.id
    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberId, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    const session = await db.growthClubAttendanceSession.create({
      data: { organizationId: orgId, clubId, createdById: adminId, title: 'Excuse Session', sessionDate: new Date(), records: { create: [{ membershipId, status: 'ABSENT' }] } },
      select: { id: true },
    })
    sessionId = session.id

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.attendanceExcuseRequest.deleteMany({ where: { organizationId: orgId } })
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await db.growthClub.deleteMany({ where: { id: clubId } })
    await db.user.deleteMany({ where: { id: { in: [adminId, memberId] } } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('creates an excuse request', async () => {
    const { POST } = await import('../app/api/attendance/excuse-requests/route')
    const req = new Request('http://localhost/api/attendance/excuse-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clubId, membershipId, sessionId, reason: 'sick' }) })
    const res = await POST(req)
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.request.status).toBe('PENDING')
  })

  it('lists pending requests', async () => {
    const { GET } = await import('../app/api/attendance/excuse-requests/route')
    const req = new Request(`http://localhost/api/attendance/excuse-requests?status=PENDING&clubId=${clubId}`)
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.requests.length).toBeGreaterThanOrEqual(1)
  })

  it('approves request and marks record EXCUSED', async () => {
    const list = await db.attendanceExcuseRequest.findFirst({ where: { clubId, status: 'PENDING' }, select: { id: true } })
    const { PATCH } = await import('../app/api/attendance/excuse-requests/[id]/route')
    const req = new Request(`http://localhost/api/attendance/excuse-requests/${list!.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'approve' }) })
    const res = await PATCH(req, { params: Promise.resolve({ id: list!.id }) })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.request.status).toBe('APPROVED')

    const rec = await db.growthClubAttendanceRecord.findFirst({ where: { sessionId, membershipId } })
    expect(rec?.status).toBe('EXCUSED')
  })

  it('rejects already-reviewed request', async () => {
    const list = await db.attendanceExcuseRequest.findFirst({ where: { clubId }, select: { id: true } })
    const { PATCH } = await import('../app/api/attendance/excuse-requests/[id]/route')
    const req = new Request(`http://localhost/api/attendance/excuse-requests/${list!.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reject' }) })
    const res = await PATCH(req, { params: Promise.resolve({ id: list!.id }) })
    expect(res.status).toBe(409)
  })
})
