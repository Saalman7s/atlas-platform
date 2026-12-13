import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => null) }
})

describe('attendance me endpoint', () => {
  let orgId: string
  let memberId: string
  let membershipId: string
  let clubId: string
  let adminId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Me Org', slug: `me-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const memberUser = await db.user.create({ data: { name: 'MemMe', email: `memme-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    memberId = memberUser.id
    const admin = await db.user.create({ data: { name: 'AdminMe', email: `adminme-${Date.now()}@example.com`, password: '!', role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `clubme-${Date.now()}`, name: 'Club Me', summary: 'm' }, select: { id: true } })
    clubId = club.id
    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberId, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    // organization membership for member
    await db.organizationMembership.create({ data: { userId: memberId, organizationId: orgId, role: 'PERSONNEL', active: true } })
    await db.growthClubAttendanceSession.create({ data: { organizationId: orgId, clubId, createdById: admin.id, title: 'Sess Me', sessionDate: new Date(), records: { create: [{ membershipId, status: 'PRESENT' }] } }, select: { id: true } })
    await db.growthClubAttendanceSession.create({ data: {
      organizationId: orgId, clubId, createdById: adminId, title: 'Archived', sessionDate: new Date(), archivedAt: new Date(),
      records: { create: [{ membershipId, status: 'ABSENT' }] },
    } })
    const other = await db.growthClub.create({ data: { organizationId: orgId, slug: `other-${Date.now()}`, name: 'Other', summary: 'fixture' } })
    await db.growthClubAttendanceSession.create({ data: {
      organizationId: orgId, clubId: other.id, createdById: adminId, title: 'Unrelated', sessionDate: new Date(),
      records: { create: [{ membershipId, status: 'ABSENT' }] },
    } })

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: memberId, organizationId: orgId, role: 'MEMBER', actualRole: 'MEMBER' } })
  })

  afterAll(async () => {
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await db.growthClub.deleteMany({ where: { id: clubId } })
    if (orgId) await db.organizationMembership.deleteMany({ where: { organizationId: orgId } }).catch(() => {})
    await db.user.deleteMany({ where: { id: { in: [memberId, adminId] } } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('returns only active sessions for the club that issued the membership', async () => {
    const { GET } = await import('../app/api/attendance/me/route')
    const res = await GET()
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const body = await res.json()
    expect(body.sessions.length).toBe(1)
    expect(body.sessions[0].records[0].status).toBe('PRESENT')
  })

  it('403 without session', async () => {
    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue(null)
    const { GET } = await import('../app/api/attendance/me/route')
    const res = await GET()
    expect(res.status).toBe(403)
    // restore
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: memberId, organizationId: orgId, role: 'MEMBER', actualRole: 'MEMBER' } })
  })
})
