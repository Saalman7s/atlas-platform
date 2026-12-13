import { seedLevelTwo, governanceTestHash, governanceTestPassword } from './governance/fixtures.test-helper'
import { randomInt, randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { db } from '@/bonyad/lib/db'
import { POST as add } from '@/app/api/attendance/clubs/[id]/members/route'
import { DELETE as remove, PATCH as change } from '@/app/api/attendance/clubs/[id]/members/[memberId]/route'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))

const users: { id: string; phone: string }[] = []
const organizations: string[] = []
let organizationId: string
let clubId: string
let managerId: string
let ownerMemberId: string
let secondOwnerMemberId: string

function authenticate(userId: string) {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id: userId, organizationId, name: 'Test', email: 'test@example.com', role: 'OPERATOR' },
    expires: new Date(Date.now() + 60_000).toISOString(),
  })
}

function memberContext(memberId: string) {
  return { params: Promise.resolve({ id: clubId, memberId }) }
}

function request(method: string, value?: unknown) {
  return new Request('http://localhost/api/attendance/clubs', { method, body: value ? JSON.stringify(value) : undefined })
}

beforeAll(async () => {
  for (const name of ['Local', 'Foreign']) {
    const organization = await db.organization.create({ data: { name, slug: randomUUID() } })
    organizations.push(organization.id)
  }
  organizationId = organizations[0]!
  for (const [index, name] of ['Manager', 'First owner', 'Second owner', 'Foreign', 'Admin', 'Applicant', 'Other applicant'].entries()) {
    const phone = `09${randomInt(100_000_000, 1_000_000_000)}`
    const user = await db.user.create({ data: { name, phone, email: `${randomUUID()}@example.com`, password: governanceTestHash } })
    users.push({ id: user.id, phone })
    await db.organizationMembership.create({ data: {
      userId: user.id, organizationId: organizations[index === 3 ? 1 : 0]!, role: index === 4 ? 'ADMIN' : 'OPERATOR',
    } })
  }
  await Promise.all([0, 1, 2, 4].map((index) => seedLevelTwo(users[index]!.id, organizationId)))
  managerId = users[0]!.id
  const club = await db.growthClub.create({ data: { name: 'Club', summary: 'Test fixture', slug: randomUUID(), organizationId, capacity: 4 } })
  clubId = club.id
  await db.growthClubMember.create({ data: { clubId, userId: managerId, role: 'MANAGER' } })
  ;[ownerMemberId, secondOwnerMemberId] = await Promise.all(users.slice(1, 3).map(async (user) => (
    await db.growthClubMember.create({ data: { clubId, userId: user.id, role: 'OWNER' } })
  ).id)) as [string, string]
})

afterAll(async () => {
  await db.attendanceAuditLog.deleteMany({ where: { organizationId: { in: organizations } } })
  await db.organization.deleteMany({ where: { id: { in: organizations } } })
  await db.user.deleteMany({ where: { id: { in: users.map(({ id }) => id) } } })
})

it('prevents a club manager from changing privileged memberships or identifying users outside the tenant', async () => {
  authenticate(managerId)
  expect((await change(request('PATCH', { role: 'MEMBER' }), memberContext(ownerMemberId))).status).toBe(403)
  expect((await remove(request('DELETE'), memberContext(ownerMemberId))).status).toBe(403)
  const context = { params: Promise.resolve({ id: clubId }) }
  const foreign = await add(request('POST', { phone: users[3]!.phone }), context)
  const nonexistent = await add(request('POST', { phone: '09000000000' }), context)
  expect(foreign.status).toBe(404)
  expect(await foreign.json()).toEqual(await nonexistent.json())
})

it('preserves one active owner when two removals are concurrent and audits the successful change once', async () => {
  authenticate(users[4]!.id)
  const results = await Promise.all([ownerMemberId, secondOwnerMemberId].map((id) => remove(request('DELETE', { reauthPassword: governanceTestPassword }), memberContext(id))))
  expect(results.filter((result) => result.status === 200)).toHaveLength(1)
  expect(results.filter((result) => [409, 422].includes(result.status))).toHaveLength(1)
  expect(await db.growthClubMember.count({ where: { clubId, role: 'OWNER', status: 'ACTIVE' } })).toBe(1)
  expect(await db.attendanceAuditLog.count({ where: { organizationId, clubId, action: 'MEMBER_REMOVE' } })).toBe(1)
})

it('honors available capacity when concurrent additions compete for the last club seat', async () => {
  authenticate(managerId)
  const active = await db.growthClubMember.count({ where: { clubId, status: 'ACTIVE' } })
  await db.growthClub.update({ where: { id: clubId }, data: { capacity: active + 1 } })
  const context = { params: Promise.resolve({ id: clubId }) }
  const results = await Promise.all(users.slice(5).map(({ phone }) => add(request('POST', { phone }), context)))
  expect(results.map(({ status }) => status).sort()).toEqual([201, 409])
  expect(await db.growthClubMember.count({ where: { clubId, status: 'ACTIVE' } })).toBe(active + 1)
  expect(await db.attendanceAuditLog.count({ where: { organizationId, clubId, action: 'MEMBER_ADD' } })).toBe(1)
})
