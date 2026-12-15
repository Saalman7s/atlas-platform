import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { db } from '@/lib/db'
import { db as foundation } from '@/bonyad/lib/db'
import { governanceTestHash, governanceTestPassword, seedLevelTwo } from './governance/fixtures.test-helper'
import { GET as history, POST as record } from '@/app/api/activities/route'
import { POST as change, GET as challenges } from '@/app/api/reading-challenges/route'
import { POST as plan, GET as tasks } from '@/app/api/planner/route'
import { GET as growth } from '@/app/api/profile/growth/route'
import { distinctDays } from './activities/challenges'
import { readingCalendar } from './reading-calendar'

vi.mock('next-auth', async (original) => ({ ...await original<typeof import('next-auth')>(), getServerSession: vi.fn() }))
const org = randomUUID()
const club = randomUUID()
const reader = randomUUID()
const manager = randomUUID()
const bookId = randomUUID()
const challengeId = randomUUID()
const url = 'http://localhost/api/'
const post = (body: object) => new Request(url, { method: 'POST', body: JSON.stringify(body) })
function login(id: string) {
  vi.mocked(getServerSession).mockResolvedValue({ user: { id, organizationId: org, role: 'OPERATOR',
    name: 'Reader', email: id + '@example.invalid' }, expires: new Date(Date.now() + 60_000).toISOString() })
}
beforeAll(async () => {
  await foundation.organization.create({ data: { id: org, name: org, slug: org } })
  for (const id of [manager, reader]) {
    const email = id + '@example.invalid'
    await foundation.user.create({ data: { id, email, name: id, organizationId: org, password: governanceTestHash } })
    await foundation.organizationMembership.create({ data: { organizationId: org, userId: id, role: 'OPERATOR' } })
    await db.user.create({ data: { id, email, username: id, password: governanceTestHash } })
  }
  await seedLevelTwo(manager, org)
  await db.book.create({ data: { id: bookId, title: bookId, author: 'Writer', searchText: bookId, pages: 95 } })
  await db.club.create({ data: { id: club, name: club, managerId: manager,
    memberships: { create: { userId: reader, status: 'approved' } },
    challenges: { create: { id: challengeId, title: 'آزمون مطالعه', target: 1, readingDays: true, points: 12 } } } })
})
afterAll(async () => {
  const ids = [reader, manager]
  await db.governanceAudit.deleteMany({ where: { scopeId: club } })
  await db.club.deleteMany({ where: { id: club } })
  await db.book.deleteMany({ where: { id: bookId } })
  await db.user.deleteMany({ where: { id: { in: ids } } })
  await foundation.governanceReauthBudget.deleteMany({ where: { id: 'social:' + manager } })
  await foundation.organization.deleteMany({ where: { id: org } })
  await foundation.user.deleteMany({ where: { id: { in: ids } } })
})

it('counts distinct eligible days through both endpoints', () => {
  const day = (n: number) => new Date(Date.UTC(2026, 1, n))
  for (const [days, count, met] of [
    [[4, 5, 4, 6, 7], 4, true], [[], 0, false], [[1, 2, 3, 10, 11], 0, false],
    [[4, 9, 4, 9], 2, false], [[4, 5, 6, 10], 3, true],
  ] as [number[], number, boolean][]) {
    const total = distinctDays(days.map(day), day(4), day(9))
    expect(total).toBe(count)
    expect(total >= 3).toBe(met)
  }
})

it('links real book activity, daily progress, awards, manager approval, points and audit', async () => {
  login(reader)
  expect((await change(post({ action: 'join', challengeId }))).ok).toBe(true)
  const input = { requestId: randomUUID(), formId: 'activity_form_book_1', occurredAt: new Date().toISOString(), bookId, endingPage: 5 }
  expect((await record(post(input))).status).toBe(201)
  expect((await record(post(input))).status).toBe(200)
  expect((await record(post({ ...input, requestId: randomUUID(), endingPage: 6 }))).status).toBe(201)
  expect((await (await history(new Request(url))).json()).activities).toHaveLength(2)
  expect(await db.readingDay.count({ where: { userId: reader } })).toBe(1)
  expect(await db.growthAward.count({ where: { userId: reader } })).toBe(2)
  login(manager)
  const list = (await (await challenges()).json()).challenges
  expect(list[0].candidates[0].userId).toBe(reader)
  const issue = () => change(post({ action: 'award', userId: reader, challengeId, reauthPassword: governanceTestPassword }))
  expect((await issue()).status).toBe(200)
  expect((await issue()).status).toBe(409)
  expect(await db.governanceAudit.count({ where: { scopeId: club, action: 'CHALLENGE_TROPHY_ISSUED' } })).toBe(1)
  login(reader)
  const data = await (await growth()).json()
  expect(data.summary).toMatchObject({ activityCount: 2, points: 12 })
  expect(data.summary.awards.map((a: { kind: string }) => a.kind).sort()).toEqual(['ACHIEVEMENT', 'MEDAL', 'TROPHY'])
  expect(data.days.at(-1).read).toBe(true)
})

it('persists dated plans and reflects completion and undo in growth', async () => {
  login(reader)
  const date = readingCalendar().today.toISOString().slice(0, 10)
  expect((await plan(post({ action: 'add', title: 'تمرین', date }))).status).toBe(201)
  const { tasks: [task] } = await (await tasks(new Request(url))).json()
  for (const done of [true, false]) {
    expect((await plan(post({ action: 'set', id: task.id, done }))).ok).toBe(true)
    expect((await (await growth()).json()).summary.completedTasks).toBe(Number(done))
  }
  expect((await plan(post({ action: 'remove', id: task.id }))).ok).toBe(true)
  expect((await (await tasks(new Request(url))).json()).tasks).toEqual([])
})

it('issues one seven-day medal across public and private entries, even after another same-day entry', async () => {
  login(manager)
  const now = Date.now()
  for (const offset of [6, 5, 4, 3, 2, 1, 0, 0]) {
    const response = await record(post({
      requestId: randomUUID(), formId: 'activity_form_book_1', bookId, endingPage: 5,
      occurredAt: new Date(now - offset * 86400000).toISOString(),
      visibility: offset % 2 ? 'PUBLIC' : 'PRIVATE',
    }))
    expect(response.status).toBe(201)
    expect(await db.growthAward.count({ where: { userId: manager, source: 'seven-reading-days' } }))
      .toBe(offset === 0 ? 1 : 0)
  }
  expect(await db.readingDay.count({ where: { userId: manager } })).toBe(7)
})
