import { seedLevelTwo, governanceTestHash, governanceTestPassword } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

describe('backup restore endpoint', () => {
  let orgId: string
  let adminId: string
  let memberId: string
  let clubId: string
  let membershipId: string
  let sessionId: string
  let recordId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Rest Org', slug: `rest-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminRest', email: `adminrest-${Date.now()}@example.com`, password: governanceTestHash, role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    await db.organizationMembership.create({ data: { userId: adminId, organizationId: orgId, role: 'ADMIN', active: true } })
    const member = await db.user.create({ data: { name: 'MemberRest', email: `memberrest-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    memberId = member.id
    await db.organizationMembership.create({ data: { userId: memberId, organizationId: orgId, role: 'OPERATOR', active: true } })
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `club-${Date.now()}`, name: 'Rest Club', summary: 's' }, select: { id: true } })
    clubId = club.id
    const membership = await db.growthClubMember.create({ data: { clubId, userId: memberId, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = membership.id
    const session = await db.growthClubAttendanceSession.create({ data: { organizationId: orgId, clubId, createdById: adminId, title: 'S1', sessionDate: new Date('2026-01-01') }, select: { id: true } })
    sessionId = session.id
    const record = await db.growthClubAttendanceRecord.create({ data: { sessionId, membershipId, status: 'PRESENT' }, select: { id: true } })
    recordId = record.id

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'ADMIN', actualRole: 'ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.governanceAudit.deleteMany({ where: { scopeId: orgId } })
    if (adminId) await db.governanceReauthBudget.deleteMany({ where: { id: `foundation:${adminId}` } })
    if (sessionId) await db.growthClubAttendanceRecord.deleteMany({ where: { sessionId } })
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (orgId) await db.growthClub.deleteMany({ where: { organizationId: orgId } })
    if (orgId) await db.organizationMembership.deleteMany({ where: { organizationId: orgId } })
    await db.user.deleteMany({ where: { id: { in: [adminId, memberId].filter(Boolean) as string[] } } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('admin can restore a backup', async () => {
    const backup = {
      organizationId: orgId,
      clubs: [{ id: clubId, organizationId: orgId, slug: `club-${Date.now()}`, name: 'Rest Club', summary: 's', category: 'GENERAL', status: 'OPEN', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }],
      sessions: [{ id: sessionId, organizationId: orgId, clubId, createdById: adminId, title: 'S1', sessionDate: new Date('2026-01-01').toISOString(), version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), records: [{ id: recordId, sessionId, membershipId, status: 'PRESENT', createdAt: new Date().toISOString() }] }],
    }
    const { POST } = await import('../app/api/attendance/backup/route')
    const req = new Request('http://localhost/api/attendance/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...backup, reauthPassword: governanceTestPassword }) })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.restored.clubs).toBeGreaterThanOrEqual(1)
    expect(body.restored.sessions).toBeGreaterThanOrEqual(1)
    expect(body.restored.records).toBeGreaterThanOrEqual(1)
    expect(await db.governanceAudit.findFirst({ where: { actorId: adminId, scopeId: orgId, action: 'ATTENDANCE_BACKUP_RESTORE' } })).not.toBeNull()
  })

  it('requires fresh confirmation before restoring', async () => {
    const { POST } = await import('../app/api/attendance/backup/route')
    const req = new Request('http://localhost/api/attendance/backup', { method: 'POST', body: JSON.stringify({ clubs: [], sessions: [] }) })
    expect((await POST(req)).status).toBe(428)
  })

  it('non-admin is forbidden', async () => {
    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: memberId, organizationId: orgId, role: 'OPERATOR', actualRole: 'OPERATOR' } })
    const { POST } = await import('../app/api/attendance/backup/route')
    const req = new Request('http://localhost/api/attendance/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clubs: [], sessions: [] }) })
    const res = await POST(req)
    expect(res.status).toBe(403)
    // restore admin session
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'ADMIN', actualRole: 'ADMIN' } })
  })

  it('rejects invalid attendance status', async () => {
    const backup = {
      clubs: [],
      sessions: [{ id: `bad-${Date.now()}`, clubId, createdById: adminId, title: 'Bad', sessionDate: new Date('2026-01-02').toISOString(), records: [{ id: `rec-${Date.now()}`, membershipId, status: 'NOPE' }] }],
    }
    const { POST } = await import('../app/api/attendance/backup/route')
    const req = new Request('http://localhost/api/attendance/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...backup, reauthPassword: governanceTestPassword }) })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(Array.isArray(body.details)).toBe(true)
  })

  it('rejects cross-org club', async () => {
    const otherOrg = await db.organization.create({ data: { name: 'Other Org', slug: `other-org-${Date.now()}` }, select: { id: true } })
    const otherClub = await db.growthClub.create({ data: { organizationId: otherOrg.id, slug: `other-club-${Date.now()}`, name: 'Other Club', summary: 's' }, select: { id: true } })
    const backup = {
      clubs: [{ id: otherClub.id, organizationId: otherOrg.id, slug: `other-club-${Date.now()}`, name: 'Other Club', summary: 's' }],
      sessions: [],
    }
    const { POST } = await import('../app/api/attendance/backup/route')
    const req = new Request('http://localhost/api/attendance/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...backup, reauthPassword: governanceTestPassword }) })
    const res = await POST(req)
    expect(res.status).toBe(400)
    await db.growthClub.deleteMany({ where: { organizationId: otherOrg.id } })
    await db.organization.deleteMany({ where: { id: otherOrg.id } })
  })

  it('rejects record whose membership is not in the session club', async () => {
    const otherClub = await db.growthClub.create({ data: { organizationId: orgId, slug: `oc-${Date.now()}`, name: 'OC', summary: 's' }, select: { id: true } })
    const otherMembership = await db.growthClubMember.create({ data: { clubId: otherClub.id, userId: memberId, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    const backup = {
      clubs: [],
      sessions: [{ id: `sess-${Date.now()}`, clubId, createdById: adminId, title: 'X', sessionDate: new Date('2026-01-03').toISOString(), records: [{ id: `rec-${Date.now()}`, membershipId: otherMembership.id, status: 'PRESENT' }] }],
    }
    const { POST } = await import('../app/api/attendance/backup/route')
    const req = new Request('http://localhost/api/attendance/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...backup, reauthPassword: governanceTestPassword }) })
    const res = await POST(req)
    expect(res.status).toBe(400)
    await db.growthClubMember.deleteMany({ where: { id: otherMembership.id } })
    await db.growthClub.deleteMany({ where: { id: otherClub.id } })
  })
})
