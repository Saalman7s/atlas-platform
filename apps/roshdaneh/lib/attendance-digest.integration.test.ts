import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db as roshdanehDb } from '@/lib/db'
import { db as bonyadDb } from '@/bonyad/lib/db'
import { attendanceToday } from '@/lib/guardians/dashboard'
import { seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => null) }
})

describe('attendance digest endpoint', () => {
  let parentId: string
  let childId: string
  let bonyadUserId: string
  let orgId: string
  let clubId: string
  let membershipId: string
  let adminId: string

  beforeAll(async () => {
    process.env.CRON_SECRET = 'digestsecret'
    const org = await bonyadDb.organization.create({ data: { name: 'Dig Org', slug: `dig-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id

    const parent = await roshdanehDb.user.create({ data: { username: `parent-${Date.now()}`, email: `parent-${Date.now()}@example.com`, password: '!', displayName: 'Parent' }, select: { id: true } })
    parentId = parent.id
    const child = await roshdanehDb.user.create({ data: { username: `child-${Date.now()}`, email: `child-${Date.now()}@example.com`, password: '!', displayName: 'Child', parentId: parent.id }, select: { id: true } })
    childId = child.id

    const bUser = await bonyadDb.user.create({ data: { name: 'BChild', email: `bchild-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    bonyadUserId = bUser.id
    await bonyadDb.user.create({ data: { id: parentId, name: 'Guardian', password: '!' } })
    await bonyadDb.organizationMembership.createMany({ data: [
      { organizationId: orgId, userId: parentId }, { organizationId: orgId, userId: bonyadUserId },
    ] })
    await seedLevelTwo(parentId, orgId)

    const club = await bonyadDb.growthClub.create({ data: { organizationId: orgId, slug: `digclub-${Date.now()}`, name: 'Dig Club', summary: 'd' }, select: { id: true } })
    clubId = club.id
    const gm = await bonyadDb.growthClubMember.create({ data: { clubId, userId: bonyadUserId, role: 'MEMBER', status: 'ACTIVE' }, select: { id: true } })
    membershipId = gm.id
    const admin = await bonyadDb.user.create({ data: { name: 'AdminDig', email: `admindig-${Date.now()}@example.com`, password: '!', role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    await bonyadDb.guardianLink.create({ data: {
      organizationId: orgId, guardianId: parentId, childId: bonyadUserId, createdById: adminId,
      approvedById: adminId, createdAt: new Date(Date.now() - 1_000), approvedAt: new Date(),
      permissions: ['SUMMARY', 'NOTIFICATIONS'], verificationRef: 'weekly fixture',
    } })
    await bonyadDb.growthClubAttendanceSession.create({ data: { organizationId: orgId, clubId, createdById: admin.id, title: 'Dig Sess', sessionDate: attendanceToday(), records: { create: [{ membershipId, status: 'PRESENT' }] } } })
  })

  afterAll(async () => {
    if (orgId) await bonyadDb.growthClubAttendanceSession.deleteMany({ where: { organizationId: orgId } })
    if (clubId) await bonyadDb.growthClubMember.deleteMany({ where: { clubId } })
    if (clubId) await bonyadDb.growthClub.deleteMany({ where: { id: clubId } })
    if (orgId) await bonyadDb.guardianLink.deleteMany({ where: { organizationId: orgId } })
    await roshdanehDb.user.deleteMany({ where: { id: { in: [parentId, childId] } } })
    if (orgId) await bonyadDb.organization.deleteMany({ where: { id: orgId } })
    await bonyadDb.user.deleteMany({ where: { id: { in: [parentId, bonyadUserId, adminId].filter(Boolean) } } })
    delete process.env.CRON_SECRET
  })

  it('returns ok and processes parent', async () => {
    const { POST } = await import('../app/api/attendance/digest/route')
    const req = new Request('http://localhost/api/attendance/digest', { method: 'POST', headers: { 'x-cron-secret': 'digestsecret' } })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
    expect(body.parents).toBeGreaterThanOrEqual(1)
  })
})
