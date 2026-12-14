import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { db } from '@/bonyad/lib/db'
import { GET as directory, POST as createList } from '@/app/api/attendance/lists/route'
import { GET as detail, PATCH as changeList } from '@/app/api/attendance/lists/[listId]/route'
import { POST as createSession } from '@/app/api/attendance/lists/[listId]/sessions/route'
import { GET as readSession, PATCH as changeSession, POST as downloadSession } from '@/app/api/attendance/lists/[listId]/sessions/[sessionId]/route'
import { GET as sources } from '@/app/api/attendance/lists/sources/route'
import { GET as search } from '@/app/api/search/route'
import { governanceTestHash, governanceTestPassword, seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))

const orgId = randomUUID()
const otherOrgId = randomUUID()
const admin = randomUUID()
const otherAdmin = randomUUID()
const recoveryAdmin = randomUUID()
const mentor = randomUUID()
const peer = randomUUID()
const exporter = randomUUID()
const unverified = randomUUID()
const oldMember = randomUUID()
const fresh = randomUUID()
const manual = randomUUID()
const groupMember = randomUUID()
const dynamicGroupMember = randomUUID()
const excluded = randomUUID()
const outsider = randomUUID()
const users = [admin, otherAdmin, recoveryAdmin, mentor, peer, exporter, unverified, oldMember, fresh, manual, groupMember, dynamicGroupMember, excluded, outsider]
const clubId = randomUUID()
const groupClub = randomUUID()
const foreignClub = randomUUID()
const staticGroup = randomUUID()
const dynamicGroup = randomUUID()
let oldMembership: string
let newMembership: string
const route = 'http://localhost/api/attendance/lists'
const today = '2026-01-15'
const context = (listId: string) => ({ params: Promise.resolve({ listId }) })
const sessionContext = (listId: string, sessionId: string) => ({ params: Promise.resolve({ listId, sessionId }) })

function signIn(id: string, organizationId = orgId) {
  vi.mocked(getServerSession).mockResolvedValue({ user: { id, organizationId, role: 'SUPER_ADMIN', email: `${id}@example.invalid`, name: 'Synthetic account' },
    expires: new Date(Date.now() + 120_000).toISOString() })
}
function request(url: string, method: 'POST' | 'PATCH', data: object) {
  return new Request(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
function mutate(listId: string, data: object, proof = true) {
  return changeList(request(route, 'PATCH', { ...data, ...(proof && { reauthPassword: governanceTestPassword }) }), context(listId))
}
async function saved(response: Promise<Response>, status = 200) {
  const res = await response
  const body = await res.json()
  expect(res.status, JSON.stringify(body)).toBe(status)
  return body
}
async function list(title: string): Promise<string> {
  return (await saved(createList(request(route, 'POST', { title, reauthPassword: governanceTestPassword })), 201)).list.id
}
async function rule(listId: string, sourceId: string, sourceType: string, effect = 'INCLUDE', mode = 'STATIC') {
  return saved(mutate(listId, { action: 'addRule', sourceId, sourceType, effect, mode }))
}
async function grant(listId: string, contact: string, access: string, expiresAt?: string) {
  return saved(mutate(listId, { action: 'setSupervisor', contact, access, expiresAt }))
}
async function session(listId: string, title: string): Promise<string> {
  return (await saved(createSession(request(route, 'POST', { title, sessionDate: today }), context(listId)), 201)).session.id
}
function marks(listId: string, sessionId: string, version: number, records: { userId: string; statusCode: string | null; note: string | null }[]) {
  return changeSession(request(route, 'PATCH', { action: 'mark', version, records }), sessionContext(listId, sessionId))
}
function view(listId: string, sessionId: string, query = '') {
  return readSession(new Request(`${route}${query}`), sessionContext(listId, sessionId))
}
function csv(listId: string, sessionId: string, proof = true) {
  return downloadSession(request(route, 'POST', { action: 'export', ...(proof && { reauthPassword: governanceTestPassword }) }), sessionContext(listId, sessionId))
}


beforeAll(async () => {
  await db.organization.createMany({ data: [orgId, otherOrgId].map((id) => ({ id, name: 'P4 synthetic tenant', slug: id })) })
  await db.user.createMany({ data: users.map((id) => ({ id, name: `P4 ${id}`, organizationId: id === otherAdmin || id === outsider ? otherOrgId : orgId,
    email: `${id}@example.invalid`, password: governanceTestHash })) })
  await db.organizationMembership.createMany({ data: users.map((userId) => ({ userId, organizationId: userId === otherAdmin || userId === outsider ? otherOrgId : orgId,
    role: userId === admin || userId === otherAdmin || userId === recoveryAdmin ? 'ADMIN' : 'OPERATOR' })) })
  for (const id of [admin, otherAdmin, recoveryAdmin, mentor, peer, exporter]) await seedLevelTwo(id, id === otherAdmin ? otherOrgId : orgId)
  await db.growthClub.createMany({ data: [clubId, groupClub, foreignClub].map((id) => ({ id, name: `P4 ${id}`, slug: id, summary: 'Synthetic', organizationId: id === foreignClub ? otherOrgId : orgId })) })
  await db.growthClubSubdivision.createMany({ data: [staticGroup, dynamicGroup].map((id) => ({ id, clubId: groupClub, name: `Group ${id}`, kind: 'GROUP' })) })
  oldMembership = (await db.growthClubMember.create({ data: { userId: oldMember, clubId } })).id
  newMembership = (await db.growthClubMember.create({ data: { userId: fresh, clubId, status: 'INACTIVE' } })).id
  await db.growthClubMember.create({ data: { userId: excluded, clubId } })
  for (const [userId, subdivisionId] of [[groupMember, staticGroup], [dynamicGroupMember, dynamicGroup]]) {
    const member = await db.growthClubMember.create({ data: { userId, clubId: groupClub } })
    await db.growthClubSubdivisionMember.create({ data: { membershipId: member.id, clubId: groupClub, subdivisionId } })
  }
})

afterAll(async () => {
  const ids = await db.attendanceList.findMany({ where: { organizationId: { in: [orgId, otherOrgId] } }, select: { id: true } })
  await db.governanceAudit.deleteMany({ where: { scopeId: { in: ids.map(({ id }) => id) } } })
  await db.governanceReauthBudget.deleteMany({ where: { id: { in: users.map((id) => `foundation:${id}`) } } })
  await db.organization.deleteMany({ where: { id: { in: [orgId, otherOrgId] } } })
  await db.user.deleteMany({ where: { id: { in: users } } })
})

it('separates supervisor visibility, editing and export across lists and rejects foreign IDs', async () => {
  signIn(admin)
  const a = await list('P4 list A')
  const b = await list('P4 list B')
  await rule(a, manual, 'USER')
  await rule(b, manual, 'USER')
  const sessionA = await session(a, 'A first session')
  const sessionB = await session(b, 'B first session')
  await grant(a, mentor, 'EDIT')
  await grant(b, mentor, 'VIEW')
  await grant(a, exporter, 'EXPORT')
  await grant(b, peer, 'EDIT')
  signIn(mentor)
  expect((await saved(directory())).lists.map(({ id }: { id: string }) => id).sort()).toEqual([a, b].sort())
  expect((await view(a, sessionA)).status).toBe(200)
  expect((await view(a, sessionB)).status).toBe(404)
  expect((await marks(b, sessionB, 1, [{ userId: manual, statusCode: 'PRESENT', note: null }])).status).toBe(404)
  expect((await csv(a, sessionA)).status).toBe(404)
  expect((await detail(new Request(`${route}?auditOffset=0`), context(a))).status).toBe(403)
  await saved(marks(a, sessionA, 1, [{ userId: manual, statusCode: 'PRESENT', note: null }]))
  signIn(exporter)
  expect((await csv(a, sessionA)).headers.get('Content-Type')).toContain('text/csv')
  expect((await marks(a, sessionA, 2, [{ userId: manual, statusCode: 'ABSENT', note: null }])).status).toBe(404)
  expect((await view(b, sessionB)).status).toBe(404)
  signIn(otherAdmin, otherOrgId)
  expect((await view(a, sessionA)).status).toBe(404)
  expect((await mutate(a, { action: 'setSupervisor', contact: outsider, access: 'MANAGE' })).status).toBe(404)
})

it('combines manual, static and dynamic sources with exclusion precedence and freezes each session roster', async () => {
  signIn(admin)
  const id = await list('Roster snapshots')
  await rule(id, manual, 'USER')
  await rule(id, excluded, 'USER', 'EXCLUDE')
  await rule(id, clubId, 'CLUB', 'INCLUDE', 'DYNAMIC')
  await rule(id, staticGroup, 'GROUP')
  await rule(id, dynamicGroup, 'GROUP', 'INCLUDE', 'DYNAMIC')
  expect((await mutate(id, { action: 'addRule', sourceId: foreignClub, sourceType: 'CLUB', effect: 'INCLUDE', mode: 'DYNAMIC' })).status).toBe(404)
  expect((await mutate(id, { action: 'addRule', sourceId: outsider, sourceType: 'USER', effect: 'INCLUDE', mode: 'STATIC' })).status).toBe(404)
  const first = await session(id, 'First snapshot')
  const readIds = async (sessionId: string) => (await saved(view(id, sessionId))).session.records.map(({ userId }: { userId: string }) => userId).sort()
  expect(await readIds(first)).toEqual([oldMember, manual, groupMember, dynamicGroupMember].sort())
  await db.growthClubMember.update({ where: { id: oldMembership }, data: { status: 'INACTIVE' } })
  await db.growthClubMember.update({ where: { id: newMembership }, data: { status: 'ACTIVE' } })
  await db.growthClubSubdivisionMember.deleteMany({ where: { subdivisionId: { in: [staticGroup, dynamicGroup] } } })
  expect(await readIds(first)).toEqual([oldMember, manual, groupMember, dynamicGroupMember].sort())
  const next = await session(id, 'Second snapshot')
  expect(await readIds(next)).toEqual([fresh, manual, groupMember].sort())
  expect((await saved(view(id, first))).session.records.every(({ statusCode }: { statusCode: string | null }) => statusCode === null)).toBe(true)
})

it('keeps corrections atomic, preserves their actor and prior label, and revokes an existing session immediately', async () => {
  signIn(admin)
  const id = await list('Versioned corrections')
  await rule(id, manual, 'USER')
  await rule(id, fresh, 'USER')
  await grant(id, mentor, 'EDIT')
  const sessionId = await session(id, 'Changes')
  await saved(mutate(id, { action: 'setStatus', status: { code: 'REMOTE', label: '=Original label', active: true } }))
  signIn(mentor)
  const valid = { userId: manual, statusCode: 'REMOTE', note: 'First mark' }
  expect((await marks(id, sessionId, 1, [valid, { userId: fresh, statusCode: 'UNKNOWN', note: null }])).status).toBe(422)
  expect((await saved(view(id, sessionId))).session.records.every(({ statusCode }: { statusCode: string | null }) => statusCode === null)).toBe(true)
  await saved(marks(id, sessionId, 1, [valid]))
  expect((await marks(id, sessionId, 1, [{ ...valid, note: 'Stale' }])).status).toBe(409)
  signIn(admin)
  await saved(mutate(id, { action: 'setStatus', status: { code: 'REMOTE', label: 'New label', active: false } }))
  expect((await csv(id, sessionId, false)).status).toBe(428)
  const exportResult = await csv(id, sessionId)
  expect(await exportResult.text()).toContain("'=Original label")
  let row = (await saved(view(id, sessionId))).session.records.find(({ userId }: { userId: string }) => userId === manual)
  expect(row).toMatchObject({ statusLabel: '=Original label', markedById: mentor, note: 'First mark' })
  signIn(mentor)
  await saved(marks(id, sessionId, 2, [{ userId: manual, statusCode: 'PRESENT', note: 'Corrected' }]))
  signIn(admin)
  const audit = (await saved(detail(new Request(`${route}?auditOffset=0`), context(id)))).audit
  expect(audit.find(({ action, details }: { action: string; details: { version?: number } }) => action === 'ATTENDANCE_LIST_SESSION_MARK' && details.version === 3)).toMatchObject({
    actorId: mentor, details: { changes: [{ userId: manual, previous: { statusLabel: '=Original label', note: 'First mark' }, current: { statusCode: 'PRESENT', note: 'Corrected' } }] },
  })
  await saved(mutate(id, { action: 'revokeSupervisor', userId: mentor }))
  signIn(mentor)
  expect((await view(id, sessionId)).status).toBe(404)
  expect((await marks(id, sessionId, 3, [valid])).status).toBe(404)
  signIn(admin)
  await saved(changeSession(request(route, 'PATCH', { action: 'archive', version: 3, reauthPassword: governanceTestPassword }), sessionContext(id, sessionId)))
  row = (await saved(view(id, sessionId))).session.records.find(({ userId }: { userId: string }) => userId === manual)
  expect(row).toMatchObject({ markedById: mentor, statusCode: 'PRESENT' })
})

it('rechecks level two and expiry, preserves the last manager, and keeps list data out of other search surfaces', async () => {
  signIn(admin)
  const id = await list(`Independent confidential ${randomUUID()}`)
  await rule(id, manual, 'USER')
  const sessionId = await session(id, 'P4 confidential session title')
  expect((await mutate(id, { action: 'setSupervisor', contact: unverified, access: 'VIEW' })).status).toBe(422)
  expect((await mutate(id, { action: 'setSupervisor', contact: peer, access: 'MANAGE' }, false)).status).toBe(428)
  await grant(id, peer, 'MANAGE', new Date(Date.now() + 60_000).toISOString())
  signIn(recoveryAdmin)
  expect((await mutate(id, { action: 'revokeSupervisor', userId: admin })).status).toBe(409)
  signIn(peer)
  expect((await mutate(id, { action: 'setSupervisor', contact: mentor, access: 'MANAGE' })).status).toBe(404)
  expect((await mutate(id, { action: 'addRule', sourceType: 'USER', sourceId: fresh, effect: 'INCLUDE', mode: 'STATIC' })).status).toBe(403)
  expect((await sources(new Request('http://localhost/api/attendance/lists/sources?q=P4'))).status).toBe(403)
  await db.registrationApplication.update({ where: { userId: peer }, data: { status: 'REJECTED' } })
  try { expect((await view(id, sessionId)).status).toBe(404) } finally {
    await db.registrationApplication.update({ where: { userId: peer }, data: { status: 'APPROVED' } })
  }
  await db.attendanceListSupervisor.updateMany({ where: { listId: id, userId: peer }, data: { grantedAt: new Date(Date.now() - 15000), expiresAt: new Date(Date.now() - 1000) } })
  expect((await view(id, sessionId)).status).toBe(404)
  const searchResult = await saved(search(new Request('http://localhost/api/search?q=P4%20confidential%20session%20title')))
  expect(searchResult.sessions).toEqual([])
  expect(await db.pushJob.count({ where: { userId: { in: users } } })).toBe(0)
})
