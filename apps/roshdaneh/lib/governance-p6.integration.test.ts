import { randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { db as foundation } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'
import { GET as navigation } from '@/app/api/governance/navigation/route'
import { GET as roles } from '@/app/api/governance/scoped-roles/route'
import { GET as receipts } from '@/app/api/push/receipts/route'
import { GET as pushReport } from '@/app/api/push/report/route'
import { GET as pushJobs } from '@/app/api/push/jobs/route'
import { GET as inbox, PATCH as markRead } from '@/app/api/notifications/route'
import { PATCH as markSession } from '@/app/api/attendance/lists/[listId]/sessions/[sessionId]/route'
import { publishGovernanceNotice } from '@/lib/governance/notifications'
import { processPushJob } from '@/lib/push-queue'
import { sendWebPush } from '@/lib/web-push'
import { seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('next-auth', async (original) => ({ ...await original<typeof import('next-auth')>(), getServerSession: vi.fn() }))
vi.mock('@/lib/web-push', async (original) => ({
  ...await original<typeof import('@/lib/web-push')>(), hasVapidKeys: () => true,
  sendWebPush: vi.fn().mockResolvedValue({ ok: true, status: 201 }),
}))
vi.mock('@/lib/push-queue', async (original) => ({ ...await original<typeof import('@/lib/push-queue')>(), startPushWorker: vi.fn() }))

const org = randomUUID()
const foreign = randomUUID()
const [admin, coach, peer, viewer, guardian, child, outsider] = Array.from({ length: 7 }, () => randomUUID())
const users = [admin, coach, peer, viewer, guardian, child, outsider]
let listId: string
let sessionId: string
let guardianLinkId: string
let supervisorId: string
let coachClubId: string
let denyRoleId: string
const notes = '/api/notifications'
const request = (path: string, method = 'GET', body?: object) => new NextRequest('http://localhost' + path,
  { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })

function signIn(id: string, organizationId = id === outsider ? foreign : org) {
  vi.mocked(getServerSession).mockResolvedValue({ user: { id, organizationId, role: 'SUPER_ADMIN', email: `${id}@example.invalid`, name: 'Synthetic account' },
    expires: new Date(Date.now() + 120_000).toISOString() })
}

async function body(action: Promise<Response>, status = 200) {
  const response = await action
  const json = await response.json()
  expect(response.status, JSON.stringify(json)).toBe(status)
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  return json
}

beforeAll(async () => {
  await foundation.organization.createMany({ data: [org, foreign].map((id) => ({ id, slug: id, name: id })) })
  await foundation.user.createMany({ data: users.map((id) => ({ id, name: id, password: '!', organizationId: id === outsider ? foreign : org })) })
  await foundation.organizationMembership.createMany({ data: users.map((userId) => ({
    organizationId: userId === outsider ? foreign : org, userId, role: userId === admin ? 'ADMIN' : 'OPERATOR',
  })) })
  await social.user.createMany({ data: users.map((id) => ({ id, username: id, email: `${id}@example.invalid`, password: '!' })) })
  for (const id of [admin, coach, peer, viewer, guardian]) await seedLevelTwo(id, org)
  const list = await foundation.attendanceList.create({ data: {
    organizationId: org, title: 'Synthetic list', createdById: admin,
    statuses: { create: [{ code: 'ABSENT', label: 'غایب' }, { code: 'PRESENT', label: 'حاضر' }] },
    supervisors: { create: [{ userId: admin, grantedById: admin, access: 'MANAGE' }, { userId: viewer, grantedById: admin, access: 'VIEW' }] },
  } })
  listId = list.id
  supervisorId = (await foundation.attendanceListSupervisor.findFirstOrThrow({ where: { userId: viewer, listId } })).id
  sessionId = (await foundation.attendanceListSession.create({ data: {
    listId, title: 'Synthetic session', createdById: admin, sessionDate: new Date(),
    records: { create: { userId: child, name: 'Synthetic minor', note: 'Private mentor note' } },
  } })).id
  guardianLinkId = (await foundation.guardianLink.create({ data: {
    guardianId: guardian, childId: child, organizationId: org, createdById: admin, verificationRef: 'Synthetic receipt',
    approvedById: admin, createdAt: new Date(Date.now() - 10_000), approvedAt: new Date(), permissions: ['ATTENDANCE', 'NOTIFICATIONS'],
  } })).id
  for (const [manager, subject] of [[coach, child], [peer, peer]]) {
    const club = await foundation.growthClub.create({ data: { organizationId: org, slug: manager, name: manager, summary: 'Synthetic' } })
    if (manager === coach) coachClubId = club.id
    await foundation.growthClubMember.create({ data: { clubId: club.id, userId: manager, role: 'MANAGER' } })
    if (subject !== manager) await foundation.growthClubMember.create({ data: { clubId: club.id, userId: subject } })
  }
  denyRoleId = (await foundation.governanceRole.create({ data: { organizationId: org, name: 'Synthetic deny',
    rules: { create: { action: 'view', resource: 'attendance-notification', effect: 'DENY' } },
  } })).id
})

afterAll(async () => {
  await social.userIdentityMap.deleteMany({ where: { bonyadUserId: { in: users.filter(Boolean) } } })
  await social.notification.deleteMany({ where: { userId: { in: users.filter(Boolean) } } })
  await social.user.deleteMany({ where: { id: { in: users.filter(Boolean) } } })
  await foundation.pushSubscription.deleteMany({ where: { userId: { in: users.filter(Boolean) } } })
  await foundation.pushJob.deleteMany({ where: { userId: { in: users.filter(Boolean) } } })
  await foundation.governanceAudit.deleteMany({ where: { scopeId: { in: [org, foreign, ...(listId ? [listId] : [])] } } })
  await foundation.guardianLink.deleteMany({ where: { organizationId: org } })
  await foundation.organization.deleteMany({ where: { id: { in: [org, foreign] } } })
  await foundation.user.deleteMany({ where: { id: { in: users.filter(Boolean) } } })
})

it('projects fresh scope into navigation for verified admins, P4 observers, coaches, members and guardians', async () => {
  signIn(admin)
  expect(await body(navigation())).toMatchObject({ attendance: true, lists: true, scopedRoles: true, guardianManagement: true, registrationReview: true, guardian: false })
  expect(await body(roles(request('/api/governance/scoped-roles')))).toMatchObject({ canManage: true })
  signIn(viewer)
  expect(await body(navigation())).toMatchObject({ attendance: false, lists: true, guardian: false, guardianManagement: false, scopedRoles: false })
  await foundation.attendanceListSupervisor.update({ where: { id: supervisorId }, data: { revokedAt: new Date(), revokedById: admin } })
  expect(await body(navigation())).toMatchObject({ lists: false })

  signIn(coach)
  expect(await body(navigation())).toMatchObject({ attendance: true, personalAttendance: true, guardianManagement: false })
  signIn(child)
  expect(await body(navigation())).toMatchObject({ attendance: false, personalAttendance: true, guardian: false })
  signIn(guardian)
  expect(await body(navigation())).toMatchObject({ guardian: true, guardianManagement: false, lists: false })
  signIn(outsider)
  expect(Object.values(await body(navigation())).every((value) => value === false)).toBe(true)
})

it('delivers P4 absence only to authorized guardians, and hides prior delivery from both inbox and badge after revocation', async () => {
  await foundation.pushSubscription.create({ data: { userId: guardian, endpoint: `https://fcm.googleapis.com/${guardian}`, auth: 'synthetic', p256dh: 'synthetic' } })
  signIn(admin)
  const result = await body(markSession(request('/list-session', 'PATCH', {
    action: 'mark', version: 1, records: [{ userId: child, statusCode: 'ABSENT', note: 'Private mentor note' }],
  }), { params: Promise.resolve({ listId, sessionId }) }))
  expect(result.session.version).toBe(2)
  const job = await foundation.pushJob.findFirstOrThrow({ where: { userId: guardian, status: 'pending' } })
  const raw = await social.notification.findFirstOrThrow({ where: { userId: guardian, type: 'governance' } })
  signIn(outsider)
  expect(await body(inbox(request(notes)))).toEqual({ notifications: [], unreadCount: 0 })
  expect(await body(markRead(request(notes, 'PATCH', { id: raw.id })))).toEqual({ ok: true, unreadCount: 0 })
  expect(await social.notification.findUnique({ where: { id: raw.id } })).toMatchObject({ readAt: null })

  signIn(guardian)
  const messages = await body(inbox(request(notes)))
  expect(messages).toMatchObject({ notifications: [{ id: raw.id, type: 'governance', url: '/dashboard/roshdaneh/attendance/children' }], unreadCount: 1 })
  for (const secret of [child, org, listId, guardianLinkId, 'Private mentor note', 'Synthetic receipt', 'authorization']) {
    expect(JSON.stringify(messages)).not.toContain(secret)
    expect(job.body).not.toContain(secret)
  }
  await foundation.guardianLink.update({ where: { id: guardianLinkId }, data: { revokedAt: new Date(), revokedById: admin } })
  expect(await body(navigation())).toMatchObject({ guardian: false })
  expect(await body(inbox(request(notes + '?summary=unread')))).toEqual({ unreadCount: 0 })
  expect(await body(inbox(request(notes)))).toEqual({ notifications: [], unreadCount: 0 })
  expect(await body(receipts())).toEqual({ jobs: [] })
  await processPushJob(job.id)
  expect(sendWebPush).not.toHaveBeenCalled()
  expect(await foundation.pushJob.findUnique({ where: { id: job.id } })).toMatchObject({ status: 'failed', lastError: 'recipient not authorized' })
})

it('honors explicit denial, coach isolation and recipient authentication across all copies of a notice', async () => {
  const context = { kind: 'club-attendance', clubId: coachClubId } as const
  await social.userIdentityMap.create({ data: { bonyadUserId: coach, roshdanehUserId: outsider } })
  expect(await publishGovernanceNotice([coach, peer, outsider], context, 'synthetic-club-session')).toBe(1)
  expect(await publishGovernanceNotice([coach, peer, outsider], context, 'synthetic-club-session')).toBe(0)
  signIn(peer)
  expect(await body(inbox(request(notes)))).toEqual({ notifications: [], unreadCount: 0 })
  signIn(coach)
  expect(await body(inbox(request(notes + '?summary=unread')))).toEqual({ unreadCount: 1 })
  await foundation.governanceAssignment.create({ data: { organizationId: org, roleId: denyRoleId, userId: coach,
    clubId: coachClubId, assignedById: admin, startsAt: new Date(Date.now() - 1000) } })
  expect(await body(inbox(request(notes)))).toEqual({ notifications: [], unreadCount: 0 })
  expect(await publishGovernanceNotice([coach], context, 'synthetic-second-session')).toBe(0)
  await social.user.update({ where: { id: coach }, data: { accountStatus: 'blocked' } })
  await body(inbox(request(notes)), 401)
})

it('requires explicit platform push-audit authority for queue diagnostics', async () => {
  vi.mocked(getServerSession).mockResolvedValue(null)
  await body(pushReport(request('/api/push/report')), 403)
  await social.user.update({ where: { id: viewer }, data: { role: 'admin' } })
  signIn(viewer)
  await body(pushJobs(), 403)
  await body(pushReport(request('/api/push/report')), 403)
  await social.user.update({ where: { id: admin }, data: { role: 'admin', isSuperuser: true } })
  signIn(admin)
  expect(await body(pushReport(request('/api/push/report')))).toMatchObject({ days: 7, total: expect.any(Number) })
  expect(await body(pushJobs())).toMatchObject({ summary: expect.any(Object), recent: expect.any(Array) })
})
