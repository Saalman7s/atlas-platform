import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { db as foundation } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'
import { clubAccessWhere, getClubScope, attendanceView } from '@/bonyad/lib/clubs/access'
import { clubScope } from '@/lib/governance/policy'
import { eligiblePushRecipients } from '@/lib/governance/push-recipient'
import { processPushJob } from '@/lib/push-queue'
import { queuePushToUsers } from '@/lib/push'
import { sendWebPush } from '@/lib/web-push'
import { GET as search } from '@/app/api/search/route'
import { GET as exportAttendance } from '@/app/api/attendance/export/route'
import { GET as document } from '@/app/api/registration/[applicationId]/document/route'
import { POST as digest } from '@/app/api/attendance/digest/route'
import { GET as children } from '@/app/api/attendance/children/route'
import { POST as requestExcuse } from '@/app/api/attendance/excuse-requests/route'
import { PATCH as reviewExcuse } from '@/app/api/attendance/excuse-requests/[id]/route'
import { seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))
vi.mock('@/lib/web-push', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/web-push')>(), hasVapidKeys: () => true,
  sendWebPush: vi.fn().mockResolvedValue({ ok: true, status: 201 }),
}))
vi.mock('@/lib/push-queue', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/push-queue')>(), startPushWorker: vi.fn(),
}))

const fixture = randomUUID()
const organizations: string[] = []
const foundationUsers: string[] = []
const socialUsers: string[] = []
let orgId: string
let alternateOrgId: string
let clubId: string
let peerClubId: string
let foreignClubId: string
let coachId: string
let secondCoachId: string
let membershipId: string
let attendanceSessionId: string
let otherSessionId: string
let approvedFile: string
let foreignFile: string
let parentId: string
let childId: string
let foundationChildId: string

function authenticate(id: string, organizationId = orgId, role: 'OPERATOR' | 'ADMIN' | 'SUPER_ADMIN' = 'OPERATOR') {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id, organizationId, role, actualRole: role, email: `${id}@example.invalid`, name: 'Governance test' },
    expires: new Date(Date.now() + 60_000).toISOString(),
  })
}

beforeAll(async () => {
  for (const tag of ['a', 'b']) {
    const org = await foundation.organization.create({ data: { name: tag, slug: `${fixture}-${tag}` } })
    organizations.push(org.id)
  }
  ;[orgId, alternateOrgId] = organizations as [string, string]
  for (const tag of ['coach-a', 'coach-b']) {
    const user = await foundation.user.create({ data: { name: tag, email: `${fixture}-${tag}@example.invalid`, password: '!' } })
    foundationUsers.push(user.id)
    await foundation.organizationMembership.create({ data: { userId: user.id, organizationId: orgId, role: 'OPERATOR' } })
    await social.user.create({ data: { id: user.id, username: `${fixture}-${tag}`, email: `${fixture}-${tag}@example.invalid`, password: '!' } })
    socialUsers.push(user.id)
  }
  ;[coachId, secondCoachId] = foundationUsers as [string, string]
  for (const tag of ['parent', 'child']) {
    const user = await social.user.create({ data: { username: `${fixture}-${tag}`, email: `${fixture}-${tag}@example.invalid`, password: '!' } })
    socialUsers.push(user.id)
  }
  ;[, , parentId, childId] = socialUsers as [string, string, string, string]
  await social.user.update({ where: { id: childId }, data: { parentId } })
  await foundation.user.create({ data: { id: parentId, name: 'Guardian', password: '!' } })
  foundationUsers.push(parentId)
  await foundation.organizationMembership.create({ data: { userId: parentId, organizationId: orgId } })
  await seedLevelTwo(parentId, orgId)
  const clubs = []
  for (const [organizationId, suffix] of [[orgId, 'own'], [orgId, 'peer'], [alternateOrgId, 'foreign']] as const) {
    const club = await foundation.growthClub.create({ data: { organizationId, slug: `${fixture}-${suffix}`, name: suffix, summary: 'Test' } })
    clubs.push(club.id)
  }
  ;[clubId, peerClubId, foreignClubId] = clubs as [string, string, string]
  const membership = await foundation.growthClubMember.create({ data: { clubId, userId: coachId, role: 'MANAGER' } })
  membershipId = membership.id
  await foundation.growthClubMember.create({ data: { clubId: peerClubId, userId: secondCoachId, role: 'MANAGER' } })
  const attendance = await foundation.growthClubAttendanceSession.create({ data: {
    organizationId: orgId, clubId, title: `${fixture} confidential`, sessionDate: new Date(), createdById: coachId,
    records: { create: { membershipId, status: 'PRESENT', note: fixture } },
  } })
  attendanceSessionId = attendance.id
  otherSessionId = (await foundation.growthClubAttendanceSession.create({ data: {
    organizationId: orgId, clubId: peerClubId, title: 'Unrelated fixture', sessionDate: new Date(), createdById: secondCoachId,
  } })).id
  const child = await foundation.user.create({ data: { name: 'Child fixture', email: `${fixture}-child@example.invalid`, password: '!' } })
  foundationUsers.push(child.id)
  foundationChildId = child.id
  await foundation.organizationMembership.create({ data: { userId: child.id, organizationId: orgId, role: 'OPERATOR' } })
  const childMembership = await foundation.growthClubMember.create({ data: { clubId, userId: child.id } })
  await foundation.growthClubAttendanceRecord.create({ data: { sessionId: attendanceSessionId, membershipId: childMembership.id, status: 'PRESENT' } })
  await social.userIdentityMap.create({ data: { bonyadUserId: child.id, roshdanehUserId: childId } })
  for (const [id, organizationId] of [[coachId, orgId], [secondCoachId, alternateOrgId]]) {
    const entry = await foundation.registrationApplication.create({ data: {
      userId: id, organizationId, membershipKind: 'fixture', membershipReason: 'test', consentAt: new Date(),
      status: 'APPROVED', reviewedById: `independent-${fixture}`, reviewedAt: new Date(),
      identityDocument: new Uint8Array([1, 2, 3]), identityDocumentMime: 'image/png',
    } })
    if (organizationId === orgId) approvedFile = entry.id
    else foreignFile = entry.id
  }
})

afterAll(async () => {
  await foundation.pushJob.deleteMany({ where: { userId: { in: socialUsers } } })
  await foundation.pushSubscription.deleteMany({ where: { userId: { in: socialUsers } } })
  await social.userIdentityMap.deleteMany({ where: { roshdanehUserId: { in: socialUsers } } })
  await social.user.deleteMany({ where: { id: { in: socialUsers } } })
  await foundation.guardianLink.deleteMany({ where: { organizationId: { in: organizations } } })
  await foundation.organization.deleteMany({ where: { id: { in: organizations } } })
  await foundation.user.deleteMany({ where: { id: { in: foundationUsers } } })
})

it('filters club lists and reports identically and revokes access in the same login session', async () => {
  authenticate(coachId, orgId, 'SUPER_ADMIN')
  const request = new Request(`http://localhost/api/search?q=${fixture}`)
  const exportRequest = (id: string) => new Request(`http://localhost/api/attendance/export?clubId=${id}`)
  expect((await (await search(request)).json()).sessions).toHaveLength(1)
  expect((await exportAttendance(exportRequest(clubId))).status).toBe(200)
  expect((await exportAttendance(exportRequest(peerClubId))).status).toBe(403)
  expect((await exportAttendance(exportRequest(foreignClubId))).status).toBe(403)
  await foundation.growthClubMember.update({ where: { id: membershipId }, data: { status: 'INACTIVE' } })
  try {
    expect((await (await search(request)).json()).sessions).toHaveLength(0)
    expect((await exportAttendance(exportRequest(clubId))).status).toBe(403)
  } finally {
    await foundation.growthClubMember.update({ where: { id: membershipId }, data: { status: 'ACTIVE' } })
  }
})

it('keeps scoped admin privileges local and compiles explicit club denies into Prisma filters', async () => {
  authenticate(coachId, orgId, 'SUPER_ADMIN')
  await foundation.organizationMembership.update({ where: { userId_organizationId: { userId: coachId, organizationId: orgId } }, data: { role: 'SUPER_ADMIN' } })
  try {
    const scope = (await getClubScope())!
    expect(scope.role).toBe('ADMIN')
    expect((await digest(new Request('http://localhost/attendance/digest', { method: 'POST' }))).status).toBe(403)
    const narrowed = { ...scope, actor: { ...scope.actor, grants: [...scope.actor.grants,
      { ...attendanceView, scope: clubScope(orgId, peerClubId), effect: 'deny' as const }] } }
    const visible = await foundation.growthClub.findMany({ where: clubAccessWhere(narrowed, attendanceView), select: { id: true } })
    expect(visible.map(({ id }) => id)).toEqual([clubId])
    expect(await foundation.growthClub.findMany({ where: { ...clubAccessWhere(narrowed, attendanceView), id: peerClubId } })).toEqual([])
    expect((await document(new Request('http://localhost/document'), { params: Promise.resolve({ applicationId: approvedFile }) })).status).toBe(200)
    expect((await document(new Request('http://localhost/document'), { params: Promise.resolve({ applicationId: foreignFile }) })).status).toBe(404)
  } finally {
    await foundation.organizationMembership.update({ where: { userId_organizationId: { userId: coachId, organizationId: orgId } }, data: { role: 'OPERATOR' } })
  }
  expect((await document(new Request('http://localhost/document'), { params: Promise.resolve({ applicationId: approvedFile }) })).status).toBe(403)
})

it('denies a cross-club session identifier and a coach approving their own excuse', async () => {
  authenticate(coachId)
  const request = (sessionId: string) => new Request('http://localhost/attendance/excuses', {
    method: 'POST', body: JSON.stringify({ clubId, membershipId, sessionId, reason: 'Fixture reason' }),
  })
  expect((await requestExcuse(request(otherSessionId))).status).toBe(404)
  const submission = await requestExcuse(request(attendanceSessionId))
  expect(submission.status).toBe(201)
  const { request: { id } } = await submission.json()
  const approval = await reviewExcuse(new Request('http://localhost/attendance/excuses', {
    method: 'PATCH', body: JSON.stringify({ action: 'approve' }),
  }), { params: Promise.resolve({ id }) })
  expect(approval.status).toBe(403)
  expect(await foundation.attendanceExcuseRequest.findUnique({ where: { id } })).toMatchObject({ status: 'PENDING' })
})

it('filters guardian data and invalidates a queued guardian notification when the link is removed', async () => {
  authenticate(parentId)
  expect(await (await children(new Request('http://localhost/api/attendance/children'))).json()).toEqual({ children: [] })
  expect(await eligiblePushRecipients([parentId], { kind: 'guardian-attendance', childIds: [childId] })).toEqual([])
  const link = await foundation.guardianLink.create({ data: {
    organizationId: orgId, guardianId: parentId, childId: foundationChildId, createdById: coachId,
    approvedAt: new Date(), createdAt: new Date(Date.now() - 1_000), approvedById: coachId,
    verificationRef: 'synthetic review', permissions: ['ATTENDANCE', 'NOTIFICATIONS'],
  } })
  const context = { kind: 'guardian-attendance', linkIds: [link.id], capability: 'ATTENDANCE' }
  authenticate(secondCoachId)
  expect(await (await children(new Request('http://localhost/api/attendance/children'))).json()).toEqual({ children: [] })
  authenticate(parentId)
  expect((await (await children(new Request('http://localhost/api/attendance/children'))).json()).children[0].child.id).toBe(foundationChildId)
  expect(await eligiblePushRecipients([secondCoachId, parentId], context)).toEqual([parentId])
  await foundation.guardianLink.update({ where: { id: link.id }, data: { revokedAt: new Date(), revokedById: coachId } })
  expect(await (await children(new Request('http://localhost/api/attendance/children'))).json()).toEqual({ children: [] })
  expect(await eligiblePushRecipients([parentId], context)).toEqual([])
})

it('filters at enqueue and checks the actual worker after club access is revoked', async () => {
  for (const id of [coachId, secondCoachId]) {
    await foundation.pushSubscription.create({ data: { userId: id, endpoint: `https://fcm.googleapis.com/${fixture}/${id}`, p256dh: 'test-public', auth: 'test-auth' } })
  }
  const authorization = { kind: 'club-attendance' as const, clubId }
  await queuePushToUsers([coachId, secondCoachId], { title: 'Test', body: 'Synthetic payload', clubId, authorization })
  const jobs = await foundation.pushJob.findMany({ where: { clubId, userId: { in: [coachId, secondCoachId] } } })
  expect(jobs.map(({ userId }) => userId)).toEqual([coachId])
  const [job] = jobs
  await foundation.growthClubMember.update({ where: { id: membershipId }, data: { status: 'INACTIVE' } })
  try {
    await processPushJob(job.id)
    expect(sendWebPush).not.toHaveBeenCalled()
    expect(await foundation.pushJob.findUnique({ where: { id: job.id } })).toMatchObject({ status: 'failed', lastError: 'recipient not authorized' })
  } finally {
    await foundation.growthClubMember.update({ where: { id: membershipId }, data: { status: 'ACTIVE' } })
  }
  await queuePushToUsers([coachId], { title: 'Test again', body: 'Synthetic payload', clubId, authorization })
  const next = await foundation.pushJob.findFirstOrThrow({ where: { clubId, userId: coachId, status: 'pending' } })
  await processPushJob(next.id)
  expect(sendWebPush).toHaveBeenCalledTimes(1)
  expect(await foundation.pushJob.findUnique({ where: { id: next.id } })).toMatchObject({ status: 'sent' })
})
