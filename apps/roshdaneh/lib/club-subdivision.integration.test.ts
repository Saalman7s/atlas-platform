import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { db } from '@/bonyad/lib/db'
import { GET, PATCH, POST } from '@/app/api/organizations/clubs/[clubId]/subdivisions/route'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))

const seed = randomUUID()
let organizationId: string
let userId: string
let clubId: string
let otherClubId: string
const path = 'http://localhost/api/organizations/clubs/subdivisions'
const context = (clubId: string) => ({ params: Promise.resolve({ clubId }) })
const request = (method: string, body: object) => new Request(path, { method, body: JSON.stringify(body) })

beforeAll(async () => {
  const organization = await db.organization.create({ data: { slug: seed, name: 'Subdivision test' } })
  organizationId = organization.id
  const account = await db.user.create({ data: { name: 'Manager', email: `${seed}@example.com`, password: '!', organizationId } })
  userId = account.id
  await db.organizationMembership.create({ data: { userId, organizationId, role: 'OPERATOR', active: true } })
  const club = await db.growthClub.create({ data: { organizationId, slug: `${seed}-own`, name: 'Own club', summary: 'test' } })
  const other = await db.growthClub.create({ data: { organizationId, slug: `${seed}-other`, name: 'Other club', summary: 'test' } })
  clubId = club.id
  otherClubId = other.id
  await db.growthClubMember.create({ data: { clubId, userId, role: 'MANAGER' } })
  vi.mocked(getServerSession).mockResolvedValue({ user: { id: userId, role: 'OPERATOR', organizationId, email: `${seed}@example.com`, name: 'Manager' }, expires: new Date(Date.now() + 60_000).toISOString() })
})

afterAll(async () => {
  if (organizationId) await db.organization.delete({ where: { id: organizationId } })
  if (userId) await db.user.delete({ where: { id: userId } })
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
