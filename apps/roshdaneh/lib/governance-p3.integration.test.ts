import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { db } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'
import { GET as history, POST as change } from '@/app/api/governance/scoped-roles/route'
import { GET as exportAttendance } from '@/app/api/attendance/export/route'
import { GET as publicProfile } from '@/app/api/profile/[userId]/route'
import { GET as search } from '@/app/api/search/route'
import { GET as sections } from '@/app/api/organizations/clubs/[clubId]/subdivisions/route'
import { GET as roster, DELETE as unassign } from '@/app/api/organizations/clubs/[clubId]/subdivisions/memberships/route'
import { eligiblePushRecipients } from './governance/push-recipient'
import { governanceTestHash, governanceTestPassword, seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))

const orgId = randomUUID()
const otherOrgId = randomUUID()
const admin = randomUUID()
const coach = randomUUID()
const peer = randomUUID()
const childCoach = randomUUID()
const unverified = randomUUID()
const foreign = randomUUID()
const users = [admin, coach, peer, childCoach, unverified, foreign]
const clubId = randomUUID()
const peerClub = randomUUID()
const foreignClub = randomUUID()
const department = randomUUID()
const team = randomUUID()
const sibling = randomUUID()
const secretName = `synthetic-other-family-${randomUUID()}`
let ownMember: string
let privateMember: string
const route = 'http://localhost/api/governance/scoped-roles'

function signIn(id: string) {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id, organizationId: orgId, role: 'SUPER_ADMIN', email: `${id}@example.invalid`, name: 'Synthetic account' },
    expires: new Date(Date.now() + 120_000).toISOString(),
  })
}

function mutate(data: Record<string, unknown>, reauthPassword: string | null = governanceTestPassword) {
  const bounded = data.action === 'assign' && data.expiresAt === undefined && data.delegatedFromId === undefined
    ? { expiresAt: new Date(Date.now() + 24 * 60 * 60_000).toISOString() }
    : {}
  return change(new Request(route, { method: 'POST', body: JSON.stringify({ ...data, ...bounded, reauthPassword: reauthPassword ?? undefined }) }))
}

async function saved(data: Record<string, unknown>): Promise<{ id: string }> {
  const response = await mutate(data)
  const body = await response.json()
  expect(response.status, JSON.stringify(body)).toBe(200)
  return body
}

function scope(clubId: string) { return { params: Promise.resolve({ clubId }) } }
function exportClub(club = clubId) { return exportAttendance(new Request(`http://localhost/api/attendance/export?clubId=${club}`)) }
function listRoster(node: string) { return roster(new Request(`http://localhost/api/subdivisions/memberships?subdivisionId=${node}`), scope(clubId)) }
const csv = { resource: 'attendance', action: 'export', effect: 'ALLOW' }
const notify = { resource: 'attendance-notification', action: 'view', effect: 'ALLOW' }
const role = (rules: object[]) => saved({ action: 'createRole', name: 'Synthetic role', rules })

beforeAll(async () => {
  await db.organization.createMany({ data: [orgId, otherOrgId].map((id) => ({ id, name: 'P3 fixture', slug: id })) })
  await db.user.createMany({ data: users.map((id) => ({ id, name: id === peer ? secretName : `P3 ${id}`, organizationId: id === foreign ? otherOrgId : orgId, email: `${id}@example.invalid`, password: governanceTestHash })) })
  await db.organizationMembership.createMany({ data: users.map((userId) => ({
    userId, organizationId: userId === foreign ? otherOrgId : orgId, role: userId === admin ? 'ADMIN' : 'OPERATOR',
  })) })
  for (const id of [admin, coach, peer, childCoach, foreign]) await seedLevelTwo(id, id === foreign ? otherOrgId : orgId)
  await social.user.create({ data: { id: coach, username: coach, email: `${coach}@example.invalid`, password: governanceTestHash } })
  await db.growthClub.createMany({ data: [clubId, peerClub, foreignClub].map((id) => ({ id, name: `Club ${id}`, slug: id, summary: 'Synthetic', organizationId: id === foreignClub ? otherOrgId : orgId })) })
  await db.growthClubSubdivision.create({ data: { id: department, name: 'P3 Department', clubId, kind: 'DEPARTMENT' } })
  await db.growthClubSubdivision.createMany({ data: [team, sibling].map((id) => ({ id, name: `P3 ${id}`, clubId, parentId: department, kind: 'TEAM' })) })
  ownMember = (await db.growthClubMember.create({ data: { userId: childCoach, clubId } })).id
  privateMember = (await db.growthClubMember.create({ data: { userId: peer, clubId } })).id
  await db.growthClubSubdivisionMember.createMany({ data: [
    { clubId, subdivisionId: team, membershipId: ownMember }, { clubId, subdivisionId: sibling, membershipId: privateMember },
  ] })
})

afterAll(async () => {
  await db.attendanceAuditLog.deleteMany({ where: { organizationId: orgId } })
  await db.governanceAudit.deleteMany({ where: { scopeId: orgId } })
  await db.governanceReauthBudget.deleteMany({ where: { id: { in: users.flatMap((id) => [`foundation:${id}`, `social:${id}`]) } } })
  await db.organization.deleteMany({ where: { id: { in: [orgId, otherOrgId] } } })
  await db.user.deleteMany({ where: { id: { in: users } } })
  await social.user.deleteMany({ where: { id: coach } })
})

it('separates a position from permissions and limits history to the signed-in member', async () => {
  signIn(admin)
  const { id: positionId } = await saved({ action: 'createPosition', name: 'Synthetic coach position' })
  const position = await saved({ action: 'assign', positionId, userId: coach, clubId })
  signIn(coach)
  expect((await exportClub()).status).toBe(403)
  const own = await (await history(new Request(route))).json()
  expect(own.assignments.map(({ id }: { id: string }) => id)).toEqual([position.id])
  expect(own.roles).toEqual([])
  signIn(peer)
  expect((await (await history(new Request(route))).json()).assignments).toEqual([])
})

it('rejects unverified targets, self-assignment, mismatched domains and unconfirmed writes', async () => {
  signIn(admin)
  const { id: roleId } = await role([csv])
  expect((await mutate({ action: 'assign', roleId, userId: coach, clubId }, null)).status).toBe(428)
  expect((await (await mutate({ action: 'assign', roleId, userId: admin, clubId })).json()).code).toBe('SELF_ACTION')
  expect((await (await mutate({ action: 'assign', roleId, userId: unverified, clubId })).json()).code).toBe('TARGET_L2_REQUIRED')
  expect((await mutate({ action: 'assign', roleId, userId: foreign, clubId })).status).toBe(404)
  expect((await mutate({ action: 'assign', roleId, userId: coach, clubId: foreignClub })).status).toBe(404)
  expect((await mutate({ action: 'assign', roleId, userId: coach, clubId: peerClub, subdivisionId: team })).status).toBe(404)
  expect((await mutate({ action: 'assign', roleId, userId: coach, clubId, subdivisionId: team })).status).toBe(422)
  signIn(unverified)
  expect((await mutate({ action: 'createRole', name: 'No authority', rules: [csv] })).status).toBe(403)
})

it('enforces scheduled starts, expiry, explicit deny and immediate revocation on the same session', async () => {
  signIn(admin)
  const { id: roleId } = await role([csv, notify])
  const future = new Date(Date.now() + 60_000).toISOString()
  const assignment = await saved({ action: 'assign', roleId, userId: coach, clubId, startsAt: future })
  const context = { kind: 'club-attendance', clubId }
  signIn(coach)
  expect((await exportClub()).status).toBe(403)
  expect(await eligiblePushRecipients([coach], context)).toEqual([])
  const earlier = new Date(Date.now() - 10_000)
  await db.governanceAssignment.update({ where: { id: assignment.id }, data: { startsAt: earlier } })
  expect((await exportClub()).status).toBe(200)
  expect((await exportClub(peerClub)).status).toBe(403)
  expect(await eligiblePushRecipients([coach], context)).toEqual([coach])
  await db.registrationApplication.update({ where: { userId: coach }, data: { status: 'REJECTED' } })
  try {
    expect((await exportClub()).status).toBe(403)
    expect(await eligiblePushRecipients([coach], context)).toEqual([])
  } finally {
    await db.registrationApplication.update({ where: { userId: coach }, data: { status: 'APPROVED' } })
  }
  await db.governanceAssignment.update({ where: { id: assignment.id }, data: { expiresAt: new Date(Date.now() - 1000) } })
  expect((await exportClub()).status).toBe(403)
  await db.governanceAssignment.update({ where: { id: assignment.id }, data: { expiresAt: null } })
  signIn(admin)
  expect((await mutate({ action: 'assign', roleId, userId: coach, clubId })).status).toBe(409)
  const { id: denyId } = await role([{ ...csv, effect: 'DENY' }])
  const deny = await saved({ action: 'assign', roleId: denyId, userId: coach })
  signIn(coach)
  expect((await exportClub()).status).toBe(403)
  expect(await eligiblePushRecipients([coach], context)).toEqual([coach])
  signIn(admin)
  await saved({ action: 'revoke', id: deny.id })
  signIn(coach)
  expect((await exportClub()).status).toBe(200)
  signIn(admin)
  await saved({ action: 'revoke', id: assignment.id })
  await saved({ action: 'revoke', id: assignment.id })
  signIn(coach)
  expect((await exportClub()).status).toBe(403)
  expect(await eligiblePushRecipients([coach], context)).toEqual([])
  expect(await db.governanceAudit.count({ where: { scopeId: orgId, targetId: coach, action: 'SCOPED_ASSIGNMENT_REVOKE', details: { path: ['id'], equals: assignment.id } } })).toBe(1)
})

it('limits delegation to its recorded role, live scope and interval', async () => {
  signIn(admin)
  const { id: delegationRole } = await role([{ ...csv, delegable: true }])
  const { id: recipientRole } = await role([csv])
  const expiresAt = new Date(Date.now() + 600_000).toISOString()
  const parent = await saved({ action: 'assign', roleId: delegationRole, userId: coach, clubId, expiresAt })
  signIn(coach)
  const input = { action: 'assign', roleId: recipientRole, userId: childCoach, delegatedFromId: parent.id }
  expect((await mutate({ ...input, clubId })).status).toBe(422)
  expect((await mutate({ ...input, clubId: peerClub, expiresAt })).status).toBe(403)
  expect((await mutate({ ...input, clubId, expiresAt, roleId: delegationRole })).status).toBe(403)
  const child = await saved({ ...input, clubId, expiresAt })
  signIn(childCoach)
  expect((await exportClub()).status).toBe(200)
  expect((await mutate({ ...input, clubId, expiresAt, userId: peer, delegatedFromId: child.id })).status).toBe(403)
  signIn(admin)
  await saved({ action: 'revoke', id: parent.id })
  signIn(childCoach)
  expect((await exportClub()).status).toBe(403)
  expect(await db.governanceAssignment.findUnique({ where: { id: child.id }, select: { revokedAt: true } })).toEqual({ revokedAt: null })

  signIn(admin)
  const { id: limitedSource } = await role([
    { resource: 'subdivision', action: 'view', effect: 'ALLOW', delegable: true },
    { resource: 'subdivision', action: 'manage', effect: 'ALLOW' },
  ])
  const { id: manageRole } = await role([{ resource: 'subdivision', action: 'manage', effect: 'ALLOW' }])
  const sectionParent = await saved({ action: 'assign', roleId: limitedSource, userId: coach, clubId, subdivisionId: department, expiresAt })
  signIn(coach)
  expect((await mutate({ action: 'assign', roleId: manageRole, userId: childCoach, clubId, subdivisionId: team,
    delegatedFromId: sectionParent.id, expiresAt,
  })).status).toBe(403)
  signIn(admin)
  await saved({ action: 'revoke', id: sectionParent.id })
})

it('returns only the assigned subtree roster and denies an unrelated coach access to its identities', async () => {
  signIn(admin)
  const { id: roleId } = await role([
    { resource: 'subdivision', action: 'view', effect: 'ALLOW' }, { resource: 'subdivision', action: 'manage', effect: 'ALLOW' },
    { resource: 'subdivision-roster', action: 'view', effect: 'ALLOW' },
  ])
  await saved({ action: 'assign', roleId, userId: coach, clubId, subdivisionId: team })
  await saved({ action: 'assign', roleId, userId: peer, clubId, subdivisionId: sibling })
  signIn(coach)
  const directory = await (await sections(new Request('http://localhost/api/subdivisions'), scope(clubId))).json()
  expect(directory.subdivisions.map(({ id, parentId }: { id: string; parentId: string | null }) => [id, parentId])).toEqual([[team, null]])
  const ownRoster = await (await listRoster(team)).json()
  expect(ownRoster.members.map(({ membershipId }: { membershipId: string }) => membershipId)).toEqual([ownMember])
  expect(JSON.stringify(ownRoster)).not.toContain(secretName)
  const searchResult = await search(new Request(`http://localhost/api/search?q=${secretName}`))
  expect((await searchResult.json()).members).toEqual([])
  const profile = await publicProfile(new Request('http://localhost/api/profile'), { params: Promise.resolve({ userId: peer }) })
  expect((await profile.json()).profile.stats.clubs).toBe(0)
  expect((await listRoster(sibling)).status).toBe(404)
  expect((await listRoster(randomUUID())).status).toBe(404)
  expect((await exportClub()).status).toBe(403)
  const drop = (subdivisionId: string, membershipId: string) => unassign(new Request('http://localhost/api/subdivisions', { method: 'DELETE', body: JSON.stringify({ subdivisionId, membershipId }) }), scope(clubId))
  expect((await drop(sibling, privateMember)).status).toBe(404)
  expect((await drop(team, ownMember)).status).toBe(200)
  signIn(peer)
  expect((await listRoster(team)).status).toBe(404)
  expect(JSON.stringify(await (await listRoster(sibling)).json())).toContain(secretName)
  signIn(admin)
  await saved({ action: 'retireRole', id: roleId })
  signIn(peer)
  expect((await listRoster(sibling)).status).toBe(404)
})

it('lists one-hop recipient choices and atomically replaces a scoped assignment', async () => {
  signIn(admin)
  const plain = await role([csv])
  const donor = await role([{ ...csv, delegable: true }])
  const source = await saved({ action: 'assign', roleId: donor.id, userId: coach, clubId })
  signIn(coach)
  const data = await (await history(new Request(route))).json()
  const assigned = data.assignments.find((item: { id: string }) => item.id === source.id)
  const choices = assigned.recipients.map((item: { id: string }) => item.id)
  expect(choices).toContain(plain.id)
  expect(choices).not.toContain(donor.id)
  const delegated = await saved({ action: 'assign', roleId: plain.id, userId: peer, clubId, delegatedFromId: source.id, expiresAt: source.expiresAt })
  signIn(admin)
  const changed = await saved({ action: 'replaceRole', id: source.id, roleId: plain.id })
  const next = await db.governanceAssignment.findUniqueOrThrow({ where: { id: changed.id } })
  expect(next).toMatchObject({ clubId, userId: coach, roleId: plain.id })
  const audit = await db.governanceAudit.findFirst({ where: { scopeId: orgId, targetId: coach,
    action: 'SCOPED_ASSIGNMENT_REPLACE', details: { path: ['replacementId'], equals: changed.id } } })
  expect(audit?.actorId).toBe(admin)
  signIn(peer)
  const own = await (await history(new Request(route))).json()
  expect(own.assignments.find((item: { id: string }) => item.id === delegated.id).state).toBe('revoked')
  signIn(admin)
  await saved({ action: 'revoke', id: changed.id })
})
