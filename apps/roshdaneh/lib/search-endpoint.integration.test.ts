import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

describe('search endpoint', () => {
  let orgId: string
  let adminId: string
  let clubId: string
  let sessionId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Search Org', slug: `search-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminSearch', email: `adminsearch-${Date.now()}@example.com`, password: '!', role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    await db.organizationMembership.create({ data: { userId: adminId, organizationId: orgId, role: 'ADMIN', active: true } })
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `club-${Date.now()}`, name: 'Alpha Club', summary: 's' }, select: { id: true } })
    clubId = club.id
    const session = await db.growthClubAttendanceSession.create({ data: { organizationId: orgId, clubId, createdById: adminId, title: 'Alpha Session', sessionDate: new Date() }, select: { id: true } })
    sessionId = session.id

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'ADMIN', actualRole: 'ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (orgId) await db.growthClub.deleteMany({ where: { organizationId: orgId } })
    if (orgId) await db.organizationMembership.deleteMany({ where: { organizationId: orgId } })
    if (adminId) await db.user.deleteMany({ where: { id: adminId } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('returns matching members, clubs, sessions', async () => {
    const { GET } = await import('../app/api/search/route')
    const req = new Request(`http://localhost/api/search?q=Alpha`)
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.clubs.length).toBeGreaterThan(0)
    expect(body.sessions.length).toBeGreaterThan(0)
  })

  it('returns empty for short query', async () => {
    const { GET } = await import('../app/api/search/route')
    const req = new Request(`http://localhost/api/search?q=a`)
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.members).toEqual([])
    expect(body.clubs).toEqual([])
    expect(body.sessions).toEqual([])
  })
})
