import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { NextRequest } from 'next/server'
import { db as foundation } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'
import { PATCH as manageUser } from '@/app/api/admin/users/route'
import { PATCH as manageMembership } from '@/app/api/hosting/memberships/[membershipId]/route'
import { POST as review } from '@/app/api/registration/[applicationId]/review/route'
import { GET as pushJobs } from '@/app/api/push/jobs/route'
import { POST as retryPushJobs } from '@/app/api/push/jobs/retry/route'
import { GET as getNotifications, POST as broadcast } from '@/app/api/notifications/route'
import { governanceTestHash, governanceTestPassword, seedLevelTwo } from './governance/fixtures.test-helper'
import { hasLevelTwo } from './governance/level-two'
import { verifyCurrentPassword } from './governance/reauth'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))

const ids = Object.fromEntries(['platform', 'admin', 'candidate', 'other', 'ordinary', 'foreign'].map((key) => [key, randomUUID()]))
const userIds = Object.values(ids)
const orgId = randomUUID()
const otherOrgId = randomUUID()
let adminMembership: string
let candidateMembership: string
let foreignMembership: string
let evidenceId: string

function authenticate(id: string) {
  vi.mocked(getServerSession).mockResolvedValue({ user: { id, organizationId: orgId, role: 'SUPER_ADMIN', email: `${id}@example.invalid`, name: 'Fixture' }, expires: new Date(Date.now() + 60_000).toISOString() })
}

function mutation(path: string, method: string, body: object) {
  return new NextRequest(`http://localhost${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

const socialRole = (id: string, role: string, reauthPassword?: string) => manageUser(mutation('/api/admin/users', 'PATCH', { id, role, reauthPassword }))
const orgRole = (membershipId: string, role: string, reauthPassword?: string) => manageMembership(
  mutation(`/api/hosting/memberships/${membershipId}`, 'PATCH', { role, reauthPassword }), { params: Promise.resolve({ membershipId }) },
)

beforeAll(async () => {
  await foundation.organization.createMany({ data: [orgId, otherOrgId].map((id) => ({ id, slug: id, name: 'P2 fixture organization' })) })
  await foundation.user.createMany({ data: userIds.map((id) => ({
    id, name: 'P2 fixture user', email: `${id}@example.invalid`, password: governanceTestHash,
    role: id === ids.platform ? 'SUPER_ADMIN' : 'OPERATOR',
  })) })
  await social.user.createMany({ data: userIds.map((id) => ({
    id, username: id, email: `${id}@example.invalid`, password: governanceTestHash,
    role: id === ids.admin || id === ids.platform ? 'admin' : 'personal', isSuperuser: id === ids.platform,
  })) })
  adminMembership = (await foundation.organizationMembership.create({ data: { userId: ids.admin, organizationId: orgId, role: 'ADMIN' } })).id
  candidateMembership = (await foundation.organizationMembership.create({ data: { userId: ids.candidate, organizationId: orgId, role: 'OPERATOR' } })).id
  foreignMembership = (await foundation.organizationMembership.create({ data: { userId: ids.foreign, organizationId: otherOrgId, role: 'OPERATOR' } })).id
  await seedLevelTwo(ids.platform, orgId)
  const evidence = await seedLevelTwo(ids.candidate, orgId, ids.admin)
  evidenceId = evidence.id
  await foundation.registrationApplication.update({ where: { id: evidence.id }, data: { status: 'PENDING', reviewedAt: null, reviewedById: null } })
}, 120_000)

afterAll(async () => {
  await social.notification.deleteMany({ where: { userId: { in: userIds } } })
  await social.governanceAudit.deleteMany({ where: { actorId: { in: userIds } } })
  await foundation.pushJob.deleteMany({ where: { userId: { in: userIds } } })
  await foundation.governanceAudit.deleteMany({ where: { actorId: { in: userIds } } })
  await foundation.governanceReauthBudget.deleteMany({ where: { id: { in: userIds.flatMap((id) => [`social:${id}`, `foundation:${id}`]) } } })
  await foundation.organization.deleteMany({ where: { id: { in: [orgId, otherOrgId] } } })
  await foundation.user.deleteMany({ where: { id: { in: userIds } } })
  await social.user.deleteMany({ where: { id: { in: userIds } } })
})

it('restricts tabs only after reauthentication and records revocation and restoration', async () => {
  const update = (id: string, deniedTabs: string[], reauthPassword?: string) =>
    manageUser(mutation('/api/admin/users', 'PATCH', { id, deniedTabs, reauthPassword }))
  authenticate(ids.candidate)
  expect((await update(ids.foreign, ['messages'], governanceTestPassword)).status).toBe(403)
  authenticate(ids.platform)
  expect((await update(ids.platform, ['messages'], governanceTestPassword)).status).toBe(403)
  expect((await update(ids.foreign, ['unknown'], governanceTestPassword)).status).toBe(422)
  expect((await update(ids.foreign, ['messages'])).status).toBe(428)
  expect((await update(ids.foreign, ['messages', 'messages'], governanceTestPassword)).status).toBe(200)
  const target = () => social.user.findUniqueOrThrow({ where: { id: ids.foreign }, select: { deniedTabs: true } })
  expect((await target()).deniedTabs).toEqual(['messages'])
  expect((await update(ids.foreign, [], governanceTestPassword)).status).toBe(200)
  expect((await target()).deniedTabs).toEqual([])
  expect(await social.governanceAudit.count({ where: { actorId: ids.platform, targetId: ids.foreign, action: 'SOCIAL_USER_UPDATE' } })).toBe(2)
})

it('separates the L2 gate, password confirmation and assignment authority on social roles', async () => {
  authenticate(ids.admin)
  expect(await (await socialRole(ids.candidate, 'coach')).json()).toMatchObject({ code: 'L2_REQUIRED' })
  await seedLevelTwo(ids.admin, orgId, ids.platform)
  expect(await (await socialRole(ids.admin, 'coach')).json()).toMatchObject({ code: 'SELF_ACTION' })
  expect(await (await socialRole(ids.candidate, 'coach')).json()).toMatchObject({ code: 'REAUTH_REQUIRED' })
  expect(await (await socialRole(ids.candidate, 'coach', 'synthetic-wrong-password')).json()).toMatchObject({ code: 'REAUTH_INVALID' })
  expect(await (await socialRole(ids.candidate, 'admin', governanceTestPassword)).json()).toMatchObject({ code: 'FORBIDDEN' })
  expect(await (await socialRole(ids.candidate, 'coach', governanceTestPassword)).json()).toMatchObject({ code: 'TARGET_L2_REQUIRED' })
  expect(await social.governanceAudit.count({ where: { actorId: ids.admin } })).toBe(0)
})

it('requires independent review and preserves the existing role and activation when granting L2', async () => {
  const context = { params: Promise.resolve({ applicationId: evidenceId }) }
  const approve = (reauthPassword?: string) => review(mutation('/api/registration/review', 'POST', { status: 'APPROVED', identityVerified: true, reauthPassword }), context)
  authenticate(ids.candidate)
  expect((await approve(governanceTestPassword)).status).toBe(403)
  authenticate(ids.admin)
  expect((await approve()).status).toBe(428)
  await foundation.organizationMembership.update({ where: { id: candidateMembership }, data: { role: 'PERSONNEL', active: false } })
  expect((await approve(governanceTestPassword)).status).toBe(200)
  expect(await hasLevelTwo(ids.candidate)).toBe(true)
  expect(await foundation.organizationMembership.findUnique({ where: { id: candidateMembership } })).toMatchObject({ role: 'PERSONNEL', active: false })
  expect(await foundation.governanceAudit.findFirst({ where: { actorId: ids.admin, action: 'LEVEL_TWO_APPROVE' } })).toMatchObject({ targetId: ids.candidate, scopeId: orgId })
  expect((await socialRole(ids.candidate, 'coach', governanceTestPassword)).status).toBe(200)
  expect(await social.governanceAudit.findFirst({ where: { actorId: ids.admin, action: 'SOCIAL_USER_UPDATE' } })).toMatchObject({ targetId: ids.candidate })
})

it('rejects future, self-reviewed and empty evidence and revokes an ongoing session immediately', async () => {
  const fake = await seedLevelTwo(ids.other, orgId, ids.other)
  expect(await hasLevelTwo(ids.other)).toBe(false)
  await foundation.registrationApplication.update({ where: { id: fake.id }, data: { reviewedById: ids.admin, reviewedAt: new Date(Date.now() + 60_000) } })
  expect(await hasLevelTwo(ids.other)).toBe(false)
  await foundation.registrationApplication.update({ where: { id: fake.id }, data: { reviewedAt: new Date(), identityDocument: new Uint8Array() } })
  expect(await hasLevelTwo(ids.other)).toBe(false)
  authenticate(ids.admin)
  await foundation.registrationApplication.update({ where: { userId: ids.admin }, data: { status: 'REJECTED' } })
  try {
    expect(await (await socialRole(ids.candidate, 'guide', governanceTestPassword)).json()).toMatchObject({ code: 'L2_REQUIRED' })
  } finally {
    await foundation.registrationApplication.update({ where: { userId: ids.admin }, data: { status: 'APPROVED' } })
  }
})

it('isolates tenant assignments and preserves the last verified tenant administrator', async () => {
  authenticate(ids.admin)
  expect((await orgRole(foreignMembership, 'tenant-admin', governanceTestPassword)).status).toBe(404)
  authenticate(ids.platform)
  expect(await (await orgRole(adminMembership, 'operator', governanceTestPassword)).json()).toMatchObject({ code: 'LAST_ELIGIBLE_ADMIN' })
  expect((await orgRole(candidateMembership, 'tenant-admin')).status).toBe(428)
  await foundation.organizationMembership.update({ where: { id: candidateMembership }, data: { active: true } })
  expect((await orgRole(candidateMembership, 'tenant-admin', governanceTestPassword)).status).toBe(200)
  expect((await orgRole(adminMembership, 'operator', governanceTestPassword)).status).toBe(200)
  expect(await foundation.governanceAudit.count({ where: { actorId: ids.platform, action: 'ORGANIZATION_MEMBERSHIP_SET' } })).toBe(2)
})

it('limits wrong passwords across requests and invalidates a proof after credential changes', async () => {
  const verify = (password: string) => verifyCurrentPassword(ids.ordinary, 'foundation', password)
  const proof = await verify(governanceTestPassword)
  await social.user.update({ where: { id: ids.ordinary }, data: { password: '!' } })
  await expect(proof.assertCurrent()).rejects.toMatchObject({ code: 'GOVERNANCE_CONFLICT' })
  await social.user.update({ where: { id: ids.ordinary }, data: { password: governanceTestHash } })
  for (let attempt = 0; attempt < 5; attempt++) await expect(verify('synthetic-wrong-password')).rejects.toMatchObject({ code: 'REAUTH_INVALID' })
  await expect(verify(governanceTestPassword)).rejects.toMatchObject({ code: 'REAUTH_LIMIT' })
  await foundation.governanceReauthBudget.update({ where: { id: `social:${ids.ordinary}` }, data: { windowStart: new Date(Date.now() - 6 * 60_000) } })
  await expect(verify(governanceTestPassword)).resolves.toHaveProperty('assertCurrent')
})

it('returns only the caller’s unread count without payloads and blocks unprivileged broadcasts', async () => {
  authenticate(ids.ordinary)
  expect((await broadcast(mutation('/api/notifications', 'POST', { body: 'synthetic broadcast', reauthPassword: governanceTestPassword }))).status).toBe(403)
  await social.notification.createMany({ data: [
    ...Array.from({ length: 50 }, () => ({ userId: ids.ordinary, actorId: ids.admin, type: 'message' as const, snippet: 'my synthetic message' })),
    { userId: ids.other, actorId: ids.admin, type: 'message', snippet: 'private other message' },
  ] })
  const summary = await getNotifications(new NextRequest('http://localhost/api/notifications?summary=unread'))
  const inbox = await getNotifications(new NextRequest('http://localhost/api/notifications'))
  const compact = await summary.text()
  const full = await inbox.text()
  expect(JSON.parse(compact)).toEqual({ unreadCount: 50 })
  expect(JSON.parse(full).notifications).toHaveLength(50)
  expect(full).not.toContain('private other message')
  expect(summary.headers.get('cache-control')).toBe('private, no-store')
  expect(Buffer.byteLength(compact) * 100).toBeLessThan(Buffer.byteLength(full))
  console.info(`Synthetic notifications response size: ${Buffer.byteLength(compact)} B vs ${Buffer.byteLength(full)} B`)
})


it('restricts queue monitoring and requires reauthentication for an audited retry', async () => {
  const job = await foundation.pushJob.create({ data: {
    userId: ids.ordinary, title: 'Synthetic push job', body: 'Test only', endpoint: 'https://example.invalid/push',
    p256dh: 'synthetic', auth: 'synthetic', status: 'failed', attempts: 5,
  } })
  const retry = (reauthPassword?: string) => retryPushJobs(mutation('/api/push/jobs/retry', 'POST', { reauthPassword }))
  authenticate(ids.ordinary)
  expect((await pushJobs()).status).toBe(403)
  expect((await retry(governanceTestPassword)).status).toBe(403)
  authenticate(ids.admin)
  expect((await pushJobs()).status).toBe(403)
  expect((await retry(governanceTestPassword)).status).toBe(403)
  authenticate(ids.platform)
  expect((await pushJobs()).status).toBe(200)
  expect((await retry()).status).toBe(428)
  expect((await retry(governanceTestPassword)).status).toBe(200)
  expect(await foundation.pushJob.findUnique({ where: { id: job.id } })).toMatchObject({ status: 'pending', attempts: 0 })
  expect(await foundation.governanceAudit.findFirst({ where: { actorId: ids.platform, action: 'PUSH_JOBS_RETRY' } })).not.toBeNull()
})
