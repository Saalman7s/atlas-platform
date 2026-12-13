import { seedLevelTwo } from './governance/fixtures.test-helper'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { db } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'
import { GET, PATCH, POST } from '@/app/api/organizations/clubs/[clubId]/subdivisions/route'
import { DELETE as unassign, POST as assign } from '@/app/api/organizations/clubs/[clubId]/subdivisions/memberships/route'
import { GET as growthProfile } from '@/app/api/profile/growth/route'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))

const seed = randomUUID()
let organizationId: string
let userId: string
let clubId: string
let otherClubId: string
let membershipId: string
let ordinaryUserId: string
const path = 'http://localhost/api/organizations/clubs/subdivisions'
const context = (clubId: string) => ({ params: Promise.resolve({ clubId }) })
const request = (method: string, body: object) => new Request(path, { method, body: JSON.stringify(body) })

beforeAll(async () => {
  const organization = await db.organization.create({ data: { slug: seed, name: 'Subdivision test' } })
  organizationId = organization.id
  const account = await db.user.create({ data: { name: 'Manager', email: `${seed}@example.com`, password: '!', organizationId } })
  userId = account.id
  await seedLevelTwo(userId, organizationId)
  await db.organizationMembership.create({ data: { userId, organizationId, role: 'OPERATOR', active: true } })
  const club = await db.growthClub.create({ data: { organizationId, slug: `${seed}-own`, name: 'Own club', summary: 'test' } })
  const other = await db.growthClub.create({ data: { organizationId, slug: `${seed}-other`, name: 'Other club', summary: 'test' } })
  clubId = club.id
  otherClubId = other.id
  const manager = await db.growthClubMember.create({ data: { clubId, userId, role: 'MANAGER' } })
  membershipId = manager.id
  const member = await db.user.create({ data: { name: 'Member', email: `${seed}-member@example.com`, password: '!', organizationId } })
  ordinaryUserId = member.id
  await db.organizationMembership.create({ data: { userId: ordinaryUserId, organizationId, role: 'OPERATOR' } })
  await db.growthClubMember.create({ data: { clubId, userId: ordinaryUserId } })
  await social.user.createMany({ data: [account, member].map(({ id, email }) => ({ id, email: email!, username: `p1-${id}`, password: '!' })) })
  vi.mocked(getServerSession).mockResolvedValue({ user: { id: userId, role: 'OPERATOR', organizationId, email: `${seed}@example.com`, name: 'Manager' }, expires: new Date(Date.now() + 60_000).toISOString() })
})

afterAll(async () => {
  if (organizationId) {
    await db.attendanceAuditLog.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
  }
  await social.user.deleteMany({ where: { id: { in: [userId, ordinaryUserId].filter(Boolean) } } })
  await db.user.deleteMany({ where: { id: { in: [userId, ordinaryUserId].filter(Boolean) } } })
})

it('prevents assigning a parent outside the authorized club in both the API and database', async () => {
  const other = await db.growthClubSubdivision.create({ data: { clubId: otherClubId, name: 'Other team', kind: 'TEAM' } })
  expect((await GET(new Request(path), context(otherClubId))).status).toBe(404)
  const body = { parentId: other.id, name: 'New group', kind: 'GROUP' }
  expect((await POST(request('POST', body), context(clubId))).status).toBe(422)
  await expect(db.growthClubSubdivision.create({ data: { clubId, parentId: other.id, name: 'New group', kind: 'GROUP' } }))
    .rejects.toMatchObject({ code: 'P2003' })
})

it('allows hierarchy changes and serializes concurrent moves that would form a cycle', async () => {
  const responses = await Promise.all(['Department', 'Team'].map((name) => POST(request('POST', { name, kind: 'TEAM' }), context(clubId))))
  expect(responses.map(({ status }) => status)).toEqual([201, 201])
  const [a, b] = await Promise.all(responses.map(async (response) => (await response.json()).subdivision as { id: string }))
  const updates = await Promise.all([
    PATCH(request('PATCH', { id: a.id, parentId: b.id }), context(clubId)),
    PATCH(request('PATCH', { id: b.id, parentId: a.id }), context(clubId)),
  ])
  expect(updates.map(({ status }) => status).sort()).toEqual([200, 409])
  expect(await db.growthClubSubdivision.count({ where: { clubId, parentId: null } })).toBe(1)
})


it('prevents cross-club placements and keeps transfer results private to the assigned account', async () => {
  const [from, to, foreign] = await Promise.all(['Placement A', 'Placement B', 'Foreign placement'].map((name, index) => (
    db.growthClubSubdivision.create({ data: { clubId: index === 2 ? otherClubId : clubId, name, kind: 'TEAM' } })
  )))
  const requestPlacement = (subdivisionId: string, fromSubdivisionId?: string) => (
    request('POST', { membershipId, subdivisionId, fromSubdivisionId })
  )
  expect((await assign(requestPlacement(foreign.id), context(clubId))).status).toBe(404)
  await expect(db.growthClubSubdivisionMember.create({ data: { clubId, membershipId, subdivisionId: foreign.id } }))
    .rejects.toMatchObject({ code: 'P2003' })
  expect((await assign(requestPlacement(from.id), context(clubId))).status).toBe(200)
  expect((await assign(requestPlacement(to.id, from.id), context(clubId))).status).toBe(200)
  expect((await assign(requestPlacement(to.id, from.id), context(clubId))).status).toBe(200)
  expect(await db.growthClubSubdivisionMember.count({ where: { clubId, membershipId } })).toBe(1)
  expect(await db.attendanceAuditLog.count({ where: { organizationId, clubId, actorId: userId, action: 'SUBDIVISION_ASSIGN' } })).toBe(2)

  const ownProfile = await growthProfile()
  expect(ownProfile.headers.get('cache-control')).toBe('private, no-store')
  expect((await ownProfile.json()).memberships[0].subdivisionMemberships).toEqual([{ subdivision: { id: to.id, name: to.name } }])
  const session = await getServerSession()
  vi.mocked(getServerSession).mockResolvedValue({ user: { id: ordinaryUserId, role: 'OPERATOR', organizationId, email: `${seed}-member@example.com`, name: 'Member' }, expires: new Date(Date.now() + 60_000).toISOString() })
  expect((await assign(requestPlacement(from.id), context(clubId))).status).toBe(403)
  expect((await (await growthProfile()).json()).memberships[0].subdivisionMemberships).toEqual([])
  vi.mocked(getServerSession).mockResolvedValue(await session)
  expect((await unassign(request('DELETE', { membershipId, subdivisionId: to.id }), context(clubId))).status).toBe(200)
  expect(await db.growthClubSubdivisionMember.count({ where: { clubId, membershipId } })).toBe(0)

  const alternative = await db.growthClubSubdivision.create({ data: { clubId, name: 'Placement C', kind: 'GROUP' } })
  expect((await assign(requestPlacement(from.id), context(clubId))).status).toBe(200)
  const transfers = await Promise.all([to.id, alternative.id].map((id) => assign(requestPlacement(id, from.id), context(clubId))))
  expect(transfers.map(({ status }) => status).sort()).toEqual([200, 409])
  const [remaining] = await db.growthClubSubdivisionMember.findMany({ where: { clubId, membershipId }, select: { subdivisionId: true } })
  expect(await db.growthClubSubdivisionMember.count({ where: { clubId, membershipId } })).toBe(1)
  expect([to.id, alternative.id]).toContain(remaining?.subdivisionId)
})
