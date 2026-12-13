import { seedLevelTwo } from './governance/fixtures.test-helper'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { db } from '@/bonyad/lib/db'
import { GET as search } from '@/app/api/search/route'
import { GET as profile } from '@/app/api/profile/[userId]/route'
import { GET as activities } from '@/app/api/clubs/[id]/activities/route'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(),
  getServerSession: vi.fn(),
}))

const key = randomUUID()
const organizations: string[] = []
const users: string[] = []
let orgId: string
let foreignOrgId: string
let managerId: string
let authorId: string
let ownClubId: string
let adjacentClubId: string
let foreignClubId: string

function authenticate(organizationId: string) {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id: managerId, organizationId, role: 'OPERATOR', email: 'tenant-test@example.com', name: 'Manager' },
    expires: new Date(Date.now() + 60_000).toISOString(),
  })
}

beforeAll(async () => {
  for (const suffix of ['own', 'foreign']) {
    const organization = await db.organization.create({ data: { name: suffix, slug: `${key}-${suffix}` } })
    organizations.push(organization.id)
  }
  ;[orgId, foreignOrgId] = organizations as [string, string]
  for (const name of ['Manager', key]) {
    const user = await db.user.create({ data: { name, email: `${name}-${key}@example.com`, password: '!', organizationId: orgId } })
    users.push(user.id)
    await db.organizationMembership.create({ data: { organizationId: orgId, userId: user.id, role: 'OPERATOR', active: true } })
  }
  ;[managerId, authorId] = users as [string, string]
  await seedLevelTwo(managerId, orgId)
  const clubs = []
  for (const [organizationId, suffix] of [[orgId, 'own'], [orgId, 'adjacent'], [foreignOrgId, 'foreign']] as const) {
    const club = await db.growthClub.create({ data: { organizationId, name: `${key} ${suffix}`, slug: suffix, summary: 'fixture' } })
    clubs.push(club.id)
    await db.growthClubAttendanceSession.create({ data: { organizationId, clubId: club.id, title: `${key} ${suffix}`, createdById: managerId, sessionDate: new Date() } })
  }
  ;[ownClubId, adjacentClubId, foreignClubId] = clubs as [string, string, string]
  await db.growthClubMember.createMany({ data: [
    { clubId: ownClubId, userId: managerId, role: 'MANAGER' },
    { clubId: adjacentClubId, userId: authorId },
  ] })
  await db.growthPost.create({ data: { organizationId: orgId, clubId: adjacentClubId, authorId, content: 'Private club activity' } })
})

afterAll(async () => {
  await db.organization.deleteMany({ where: { id: { in: organizations } } })
  await db.user.deleteMany({ where: { id: { in: users } } })
})

it('filters the roster, attendance search, and profile totals to the viewer’s grants', async () => {
  authenticate(orgId)
  const request = new Request(`http://localhost/api/search?q=${key}`)
  const result = await search(request)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  const body = await result.json()
  expect(body.members).toEqual([])
  expect(body.sessions.map((session: { club: { id: string } }) => session.club.id)).toEqual([ownClubId])
  expect(body.clubs.map((club: { id: string }) => club.id)).not.toContain(foreignClubId)
  const subject = await profile(request, { params: Promise.resolve({ userId: authorId }) })
  expect((await subject.json()).profile.stats).toEqual({ posts: 0, clubs: 0, likesReceived: 0 })
})

it('denies activity access without a club grant or without membership in the selected tenant', async () => {
  const request = new Request('http://localhost/api/clubs/activities')
  authenticate(orgId)
  expect((await activities(request, { params: Promise.resolve({ id: adjacentClubId }) })).status).toBe(403)
  expect((await activities(request, { params: Promise.resolve({ id: foreignClubId }) })).status).toBe(404)
  authenticate(foreignOrgId)
  expect((await search(request)).status).toBe(403)
})

it('bounds administrative jobs to the current tenant and reserves parent digests for platform operators', async () => {
  await db.organizationMembership.update({ where: { userId_organizationId: { userId: managerId, organizationId: orgId } }, data: { role: 'ADMIN' } })
  authenticate(orgId)
  const { POST: remind } = await import('@/app/api/attendance/remind/route')
  const { POST: digest } = await import('@/app/api/attendance/digest/route')
  const request = new Request('http://localhost/api/attendance/remind', { method: 'POST' })
  const result = await remind(request)
  expect(result.status).toBe(200)
  expect(await result.json()).toMatchObject({ processed: 1, nextCursor: null })
  expect((await digest(request)).status).toBe(403)
})
