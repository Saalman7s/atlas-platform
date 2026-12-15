import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => ({ user: { id: 'ADMIN_ID_PLACEHOLDER', organizationId: 'ORG_ID_PLACEHOLDER', role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })) }
})

describe('attendance sessions edit/delete', () => {
  let orgId: string
  let adminId: string
  let clubId: string
  let membershipId: string
  let sessionId: string
  let sessionVersion: number

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Sess Org', slug: `sess-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminS', email: `admins-${Date.now()}@example.com`, password: '!', role: 'SUPER_ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `clubs-${Date.now()}`, name: 'Club S', summary: 's' }, select: { id: true } })
    clubId = club.id
    const memberUser = await db.user.create({ data: { name: 'MemS', email: `mems-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    const gm = await db.growthClubMember.create({ data: { clubId, userId: memberUser.id, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    const session = await db.growthClubAttendanceSession.create({
      data: { organizationId: orgId, clubId, createdById: adminId, title: 'Orig Title', sessionDate: new Date(), records: { create: [{ membershipId, status: 'PRESENT' }] } },
      select: { id: true, version: true },
    })
    sessionId = session.id
    sessionVersion = session.version

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'SUPER_ADMIN', actualRole: 'SUPER_ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.attendanceAuditLog.deleteMany({ where: { organizationId: orgId } })
    if (orgId) await db.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await db.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await db.growthClub.deleteMany({ where: { id: clubId } })
    if (orgId) await db.user.deleteMany({ where: { organizationId: orgId } }).catch(() => {})
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('PATCH updates title', async () => {
    const { PATCH } = await import('../app/api/attendance/sessions/[id]/route')
    const req = new Request(`http://localhost/api/attendance/sessions/${sessionId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'New Title', version: sessionVersion }) })
    const res = await PATCH(req, { params: Promise.resolve({ id: sessionId }) })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.session.title).toBe('New Title')

    // Verify the audit log records the title change as a diff.
    let audit = null
    for (let i = 0; i < 20 && !audit; i += 1) {
      audit = await db.attendanceAuditLog.findFirst({ where: { sessionId, action: 'UPDATE' }, orderBy: { createdAt: 'desc' }, select: { details: true } })
      if (!audit) await new Promise((r) => setTimeout(r, 50))
    }
    expect(audit).not.toBeNull()
    const details = audit?.details as { changes?: { field: string; from: string; to: string }[] }
    expect(details.changes?.some((c) => c.field === 'title' && c.from === 'Orig Title' && c.to === 'New Title')).toBe(true)
  })

  it('preserves the original roster while correcting an inactive member, and rejects stale versions', async () => {
    const { PATCH } = await import('../app/api/attendance/sessions/[id]/route')
    await db.growthClubMember.update({ where: { id: membershipId }, data: { status: 'INACTIVE' } })
    const original = await db.growthClubAttendanceRecord.findFirstOrThrow({ where: { sessionId } })
    const save = (version: number, status: string) => PATCH(new Request('http://localhost/api/attendance/sessions/test', {
      method: 'PATCH', body: JSON.stringify({ version, records: [{ membershipId, status }] }),
    }), { params: Promise.resolve({ id: sessionId }) })
    expect((await save(sessionVersion + 1, 'EXCUSED')).status).toBe(200)
    expect((await save(sessionVersion + 1, 'ABSENT')).status).toBe(409)
    expect(await db.growthClubAttendanceRecord.findUnique({ where: { id: original.id } })).toMatchObject({ status: 'EXCUSED' })
  })

  it('DELETE archives the session and preserves its attendance records', async () => {
    const { DELETE } = await import('../app/api/attendance/sessions/[id]/route')
    const req = new Request(`http://localhost/api/attendance/sessions/${sessionId}`, { method: 'DELETE' })
    const res = await DELETE(req, { params: Promise.resolve({ id: sessionId }) })
    expect(res.status).toBe(200)
    const found = await db.growthClubAttendanceSession.findUniqueOrThrow({ where: { id: sessionId }, include: { records: true } })
    expect(found.archivedAt).not.toBeNull()
    expect(found.records).toHaveLength(1)
    expect(await db.attendanceAuditLog.count({ where: { sessionId, action: 'ARCHIVE' } })).toBe(1)
  })

  it('prevents both individual and bulk excuse approvals from changing an archived record', async () => {
    const member = await db.growthClubMember.findUniqueOrThrow({ where: { id: membershipId }, select: { userId: true } })
    const excuse = await db.attendanceExcuseRequest.create({ data: {
      organizationId: orgId, clubId, sessionId, membershipId, requestedById: member.userId, reason: 'Archived fixture',
    } })
    const one = await import('../app/api/attendance/excuse-requests/[id]/route')
    const bulk = await import('../app/api/attendance/excuse-requests/bulk/route')
    const body = { action: 'approve', ids: [excuse.id] }
    const review = () => new Request('http://localhost/api/attendance/excuse', { method: 'PATCH', body: JSON.stringify(body) })
    expect((await one.PATCH(review(), { params: Promise.resolve({ id: excuse.id }) })).status).toBe(409)
    expect(await (await bulk.PATCH(review())).json()).toEqual({ updated: 0 })
    expect(await db.attendanceExcuseRequest.findUniqueOrThrow({ where: { id: excuse.id } })).toMatchObject({ status: 'PENDING' })
  })
})
