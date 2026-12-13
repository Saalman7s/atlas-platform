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
  let sessionId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Me Org', slug: `me-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const memberUser = await db.user.create({ data: { name: 'MemMe', email: `memme-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    memberId = memberUser.id
    const admin = await db.user.create({ data: { name: 'AdminMe', email: `adminme-${Date.now()}@example.com`, password: '!', role: 'ADMIN' }, select: { id: true } })
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `clubme-${Date.now()}`, name: 'Club Me', summary: 'm' }, select: { id: true } })
    clubId = club.id
    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberId, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    // organization membership for member
    await db.organizationMembership.create({ data: { userId: memberId, organizationId: orgId, role: 'PERSONNEL', active: true } })
    const session = await db.growthClubAttendanceSession.create({ data: { organizationId: orgId, clubId, createdById: admin.id, title: 'Sess Me', sessionDate: new Date(), records: { create: [{ membershipId, status: 'PRESENT' }] } }, select: { id: true } })
    sessionId = session.id

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: memberId, organizationId: orgId, role: 'MEMBER', actualRole: 'MEMBER' } })
  })

  afterAll(async () => {
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await db.growthClub.deleteMany({ where: { id: clubId } })
    if (orgId) await db.organizationMembership.deleteMany({ where: { organizationId: orgId } }).catch(() => {})
    await db.user.deleteMany({ where: { id: { in: [memberId] } } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('returns member sessions', async () => {
    const { GET } = await import('../app/api/attendance/me/route')
    const res = await GET()
    expect(res.status).toBe(200)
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
