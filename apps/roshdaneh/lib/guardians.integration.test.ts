import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { NextRequest } from 'next/server'
import { db as foundation } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'
import { GET as dashboard } from '@/app/api/attendance/children/route'
import { GET as directory, POST as propose, PATCH as change } from '@/app/api/governance/guardian-links/route'
import { POST as exportList } from '@/app/api/attendance/lists/[listId]/sessions/[sessionId]/route'
import { GET as publicProfile } from '@/app/api/users/[id]/route'
import { GET as search } from '@/app/api/search/route'
import { parentsOfAbsentMembers } from '@/lib/attendance-parents'
import { attendanceToday } from '@/lib/guardians/dashboard'
import { eligiblePushRecipients } from '@/lib/governance/push-recipient'
import { processPushJob } from '@/lib/push-queue'
import { queuePushToUsers } from '@/lib/push'
import { sendWebPush } from '@/lib/web-push'
import { governanceTestHash, governanceTestPassword, seedLevelTwo } from './governance/fixtures.test-helper'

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

const organizationId = randomUUID()
const foreignOrganizationId = randomUUID()
const [admin, foreignAdmin, unverifiedAdmin, guardian, otherGuardian, unverifiedGuardian, child, sibling, outsider] =
  Array.from({ length: 9 }, () => randomUUID())
const users = [admin, foreignAdmin, unverifiedAdmin, guardian, otherGuardian, unverifiedGuardian, child, sibling, outsider]
const organizations = [organizationId, foreignOrganizationId]
const path = 'http://localhost/api/governance/guardian-links'
const childPath = 'http://localhost/api/attendance/children'
let ownList: string
let ownSession: string
let foreignLink: string

function signIn(id: string, org = organizationId) {
  vi.mocked(getServerSession).mockResolvedValue({ user: { id, organizationId: org, role: 'SUPER_ADMIN', email: `${id}@example.invalid`, name: 'Synthetic account' },
    expires: new Date(Date.now() + 120_000).toISOString() })
}

function request(method: 'POST' | 'PATCH', data: object) {
  return new Request(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
function proposal(data: object = {}) {
  return propose(request('POST', { guardian, child, permissions: ['ATTENDANCE'], reauthPassword: governanceTestPassword, ...data }))
}
function mutate(id: string, action: string, data: object = {}) {
  return change(request('PATCH', { id, action, reauthPassword: governanceTestPassword, ...data }))
}
async function result(response: Promise<Response>, status = 200) {
  const res = await response
  const body = await res.json()
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(res.status, JSON.stringify(body)).toBe(status)
  return body
}

async function approve(id: string) {
  return result(mutate(id, 'approve', { verificationRef: 'SYNTHETIC-CASE' }))
}

beforeAll(async () => {
  await foundation.organization.createMany({ data: organizations.map((id) => ({ id, slug: id, name: id === organizationId ? 'Own organization' : 'Foreign organization' })) })
  await foundation.user.createMany({ data: users.map((id, index) => ({
    id, name: `Fixture ${index}`, organizationId: id === outsider || id === foreignAdmin ? foreignOrganizationId : organizationId,
    password: governanceTestHash,
  })) })
  await foundation.organizationMembership.createMany({ data: [
    ...[admin, unverifiedAdmin, guardian, otherGuardian, unverifiedGuardian, child, sibling].map((userId) => ({
      organizationId, userId, role: [admin, unverifiedAdmin].includes(userId) ? 'ADMIN' as const : 'OPERATOR' as const,
    })),
    ...[foreignAdmin, outsider, child, otherGuardian].map((userId) => ({
      organizationId: foreignOrganizationId, userId, role: userId === foreignAdmin ? 'ADMIN' as const : 'OPERATOR' as const,
    })),
  ] })
  await social.user.createMany({ data: users.map((id) => ({ id, email: `${id}@example.invalid`, username: id, password: governanceTestHash })) })
  await social.user.update({ where: { id: child }, data: { parentId: guardian } })
  await Promise.all([[admin, organizationId], [foreignAdmin, foreignOrganizationId], [guardian, organizationId], [otherGuardian, organizationId]]
    .map(([id, org]) => seedLevelTwo(id, org)))
  const date = attendanceToday()
  const next = new Date(date.getTime() + 86_400_000)
  for (const org of organizations) {
    const isOwn = org === organizationId
    const list = await foundation.attendanceList.create({ data: { organizationId: org, title: isOwn ? 'Group A' : 'Foreign attendance list', createdById: admin } })
    const session = await foundation.attendanceListSession.create({
      data: { listId: list.id, title: isOwn ? 'Own session' : 'Foreign session', sessionDate: date, createdById: admin,
        records: { create: [
          { userId: child, name: 'Child snapshot', statusCode: 'PRESENT', statusLabel: 'Present', note: 'Private mentor evaluation text' },
          ...(isOwn ? [{ userId: sibling, name: 'Unrelated roster name', statusCode: 'ABSENT', statusLabel: 'Absent', note: 'Other family record' }] : []),
        ] } },
    })
    if (isOwn) {
      ownList = list.id
      ownSession = session.id
      await foundation.attendanceListSession.create({
        data: { listId: list.id, title: 'Linked child upcoming', sessionDate: next, createdById: admin, records: { create: { userId: child, name: 'Child snapshot' } } },
      })
      const club = await foundation.growthClub.create({ data: { organizationId: org, slug: 'guardian-club', name: 'Own club', summary: 'Synthetic club', meetingDay: 'شنبه' } })
      const membership = await foundation.growthClubMember.create({ data: { clubId: club.id, userId: child } })
      await foundation.growthClubAttendanceSession.create({ data: {
        organizationId: org, clubId: club.id, createdById: admin, title: 'Legacy own attendance', sessionDate: date,
        records: { create: { membershipId: membership.id, status: 'LATE', lateMinutes: 5, note: 'Legacy private note' } },
      } })
    }
  }
  signIn(foreignAdmin, foreignOrganizationId)
  foreignLink = (await result(proposal({ guardian: otherGuardian, child: outsider }), 201)).link.id
})

afterAll(async () => {
  await foundation.pushJob.deleteMany({ where: { userId: { in: users } } })
  await foundation.pushSubscription.deleteMany({ where: { userId: { in: users } } })
  await foundation.governanceAudit.deleteMany({ where: { scopeId: { in: organizations } } })
  await foundation.governanceReauthBudget.deleteMany({ where: { id: { in: users.map((id) => 'social:' + id) } } })
  await foundation.guardianAnnouncement.deleteMany({ where: { organizationId: { in: organizations } } })
  await foundation.guardianLink.deleteMany({ where: { organizationId: { in: organizations } } })
  await foundation.organization.deleteMany({ where: { id: { in: organizations } } })
  await foundation.user.deleteMany({ where: { id: { in: users } } })
  await social.user.deleteMany({ where: { id: { in: users } } })
})

it('requires explicit scoped approval, verified administrators and proof on sensitive changes', async () => {
  signIn(unverifiedAdmin)
  expect((await result(proposal(), 403)).code).toBe('L2_REQUIRED')
  signIn(guardian)
  await result(directory(new Request(path)), 403)
  await result(proposal(), 403)
  expect(await result(dashboard(new Request(childPath)))).toEqual({ children: [] })

  signIn(admin)
  expect((await result(proposal({ reauthPassword: undefined }), 428)).code).toBe('REAUTH_REQUIRED')
  expect((await result(proposal({ reauthPassword: 'wrong-synthetic-password' }), 401)).code).toBe('REAUTH_INVALID')
  expect((await result(proposal({ guardian: unverifiedGuardian }), 422)).code).toBe('GUARDIAN_L2_REQUIRED')
  expect((await result(proposal({ child: admin }), 403)).code).toBe('SELF_ACTION')
  await result(proposal({ child: outsider }), 404)
  await result(directory(new Request(`${path}?id=${foreignLink}`)), 404)
  await result(mutate(foreignLink, 'approve', { verificationRef: 'outside-tenant' }), 404)
  const pending = (await result(proposal({ guardian: guardian, child: sibling }), 201)).link
  await result(proposal({ child: sibling }), 409)
  signIn(guardian)
  expect(await result(dashboard(new Request(childPath)))).toEqual({ children: [] })
  expect(await eligiblePushRecipients([guardian], { kind: 'guardian-attendance', linkIds: [pending.id], capability: 'ATTENDANCE' })).toEqual([])
  signIn(admin)
  expect((await result(mutate(pending.id, 'approve', { verificationRef: 'valid reference', reauthPassword: undefined }), 428)).code).toBe('REAUTH_REQUIRED')
  await approve(pending.id)
  await result(mutate(pending.id, 'revoke'))
  const history = (await result(directory(new Request(`${path}?id=${pending.id}`)))).history
  expect(history.map(({ action }: { action: string }) => action)).toEqual(['GUARDIAN_LINK_REVOKE', 'GUARDIAN_LINK_APPROVE', 'GUARDIAN_LINK_PROPOSE'])
  const replacement = (await result(proposal({ child: sibling }), 201)).link
  expect(replacement.id).not.toBe(pending.id)
  await result(mutate(replacement.id, 'revoke'))
})

it('confines each capability to the approved link and keeps full attendance lists and profile data isolated', async () => {
  signIn(admin)
  const primary = (await result(proposal({ permissions: ['ATTENDANCE', 'SCHEDULE', 'ANNOUNCEMENTS'] }), 201)).link
  const second = (await result(proposal({ guardian: otherGuardian, permissions: ['SUMMARY', 'REPORTS'] }), 201)).link
  const anotherChild = (await result(proposal({ child: sibling, permissions: ['SUMMARY'] }), 201)).link
  for (const link of [primary, second, anotherChild]) await approve(link.id)
  await result(mutate(primary.id, 'announce', { title: 'For linked child', body: 'Synthetic targeted notice' }))

  signIn(guardian)
  const allChildren = (await result(dashboard(new Request(childPath)))).children
  expect(allChildren.map((item: { child: { id: string } }) => item.child.id).sort()).toEqual([child, sibling].sort())
  const payload = (await result(dashboard(new Request(`${childPath}?childId=${child}`)))).children
  expect(payload).toHaveLength(1)
  expect(payload[0]).toMatchObject({
    child: { id: child },
    sessions: expect.arrayContaining([expect.objectContaining({ sessionTitle: 'Own session', status: 'PRESENT' }),
      expect.objectContaining({ sessionTitle: 'Legacy own attendance', status: 'LATE' })]),
    schedule: { sessions: expect.arrayContaining([expect.objectContaining({ title: 'Linked child upcoming' })]) },
    announcements: [{ id: expect.any(String), title: 'For linked child', body: 'Synthetic targeted notice', publishedAt: expect.any(String) }],
  })
  const serialized = JSON.stringify(payload)
  for (const text of ['Foreign', 'roster', 'Private', 'Legacy private', 'SYNTHETIC-CASE', otherGuardian, 'markedById', 'evaluation']) expect(serialized).not.toContain(text)
  expect(payload[0]).not.toHaveProperty('summary')
  expect(payload[0]).not.toHaveProperty('reports')
  expect(await result(dashboard(new Request(`${childPath}?childId=${outsider}`)))).toEqual({ children: [] })
  expect((await exportList(request('POST', { action: 'export', reauthPassword: governanceTestPassword }), { params: Promise.resolve({ listId: ownList, sessionId: ownSession }) })).status).toBe(404)
  const visibleProfile = await publicProfile(new NextRequest('http://localhost/api/users/' + child), { params: Promise.resolve({ id: child }) })
  expect(visibleProfile.status).toBe(200)
  const profileJson = JSON.stringify(await visibleProfile.json())
  for (const string of [guardian, otherGuardian, 'parentId', 'children', primary.id, 'SYNTHETIC-CASE']) expect(profileJson).not.toContain(string)
  const searchJson = JSON.stringify(await (await search(new Request('http://localhost/api/search?q=SYNTHETIC-CASE'))).json())
  expect(searchJson).not.toContain(primary.id)

  signIn(otherGuardian)
  const restricted = (await result(dashboard(new Request(childPath)))).children
  expect(restricted).toHaveLength(1)
  expect(restricted[0].summary.counts).toEqual(expect.arrayContaining([{ label: 'Present', count: 1 }, { label: 'با تأخیر', count: 1 }]))
  expect(restricted[0].reports).toHaveLength(1)
  for (const field of ['sessions', 'schedule', 'announcements']) expect(restricted[0]).not.toHaveProperty(field)
})

it('rejects queued delivery after replacing a grant and immediately reflects permission changes, L2 loss, expiry and revocation', async () => {
  signIn(admin)
  const { link } = await result(proposal({ child: sibling, guardian: otherGuardian, permissions: ['ATTENDANCE', 'NOTIFICATIONS'] }), 201)
  await approve(link.id)
  const authorization = { kind: 'guardian-attendance', linkIds: [link.id], capability: 'ATTENDANCE' } as const
  expect([...await parentsOfAbsentMembers(organizationId, [sibling])]).toEqual([[otherGuardian, [link.id]]])
  expect([...await parentsOfAbsentMembers(foreignOrganizationId, [sibling])]).toEqual([])
  expect(await eligiblePushRecipients([otherGuardian, guardian], authorization)).toEqual([otherGuardian])
  expect(await eligiblePushRecipients([otherGuardian], { ...authorization, capability: 'SUMMARY' })).toEqual([])
  await foundation.pushSubscription.create({ data: { userId: otherGuardian, endpoint: `https://fcm.googleapis.com/${otherGuardian}`, auth: 'synthetic', p256dh: 'synthetic' } })
  await queuePushToUsers([otherGuardian], { title: 'حضور', body: 'حساب کاربری خود را بررسی کنید.', authorization: { ...authorization, linkIds: [link.id] } })
  const job = await foundation.pushJob.findFirstOrThrow({ where: { userId: otherGuardian, status: 'pending' } })
  expect(job.body).not.toContain(sibling)
  await result(mutate(link.id, 'permissions', { permissions: ['SUMMARY'] }))
  signIn(otherGuardian)
  const permitted = (await result(dashboard(new Request(`${childPath}?childId=${sibling}`)))).children[0]
  expect(permitted).toHaveProperty('summary')
  expect(permitted).not.toHaveProperty('sessions')
  await processPushJob(job.id)
  expect(sendWebPush).not.toHaveBeenCalled()
  expect(await foundation.pushJob.findUnique({ where: { id: job.id } })).toMatchObject({ status: 'failed', lastError: 'recipient not authorized' })

  await foundation.registrationApplication.update({ where: { userId: otherGuardian }, data: { reviewedById: null } })
  expect(await result(dashboard(new Request(childPath)))).toEqual({ children: [] })
  await foundation.registrationApplication.update({ where: { userId: otherGuardian }, data: { reviewedById: admin } })
  const earlier = new Date(Date.now() - 3_000)
  await foundation.guardianLink.update({ where: { id: link.id }, data: {
    createdAt: earlier, approvedAt: earlier, expiresAt: new Date(Date.now() - 500),
  } })
  expect(await result(dashboard(new Request(`${childPath}?childId=${sibling}`)))).toEqual({ children: [] })
  signIn(admin)
  await result(mutate(link.id, 'revoke'))
  const renewed = (await result(proposal({ child: sibling, guardian: otherGuardian, permissions: ['ATTENDANCE', 'NOTIFICATIONS'] }), 201)).link
  await approve(renewed.id)
  expect(await eligiblePushRecipients([otherGuardian], authorization)).toEqual([])
  expect(await eligiblePushRecipients([otherGuardian], { ...authorization, linkIds: [renewed.id] })).toEqual([otherGuardian])
  await result(mutate(renewed.id, 'revoke'))
  signIn(otherGuardian)
  expect(await result(dashboard(new Request(`${childPath}?childId=${sibling}`)))).toEqual({ children: [] })
})
