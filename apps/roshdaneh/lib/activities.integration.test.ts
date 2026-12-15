import { randomUUID } from 'node:crypto'
import { getServerSession } from 'next-auth'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { db } from '@/lib/db'
import { db as foundation } from '@/bonyad/lib/db'
import { GET as own, POST as record } from '@/app/api/activities/route'
import { GET as catalog, POST as configure } from '@/app/api/activities/catalog/route'
import { PATCH as discovery } from '@/app/api/activities/discovery/route'
import { GET as explore } from '@/app/api/activities/explore/route'
import { GET as publicHistory } from '@/app/api/activities/people/[id]/route'
import { governanceTestHash, governanceTestPassword, seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(),
  getServerSession: vi.fn(),
}))

const [owner, viewer, admin, unverified] = Array.from({ length: 4 }, () => randomUUID())
const users = [owner, viewer, admin, unverified]
const organization = randomUUID()
const suffix = randomUUID().split('-')[0]
const categoryKey = `test_${suffix}`
const typeKey = `fixture_${suffix}`
const occurredAt = new Date(Date.now() - 172800000).toISOString()
const context = { params: Promise.resolve({ id: owner }) }
let bookId: string
let categoryId: string
let typeId: string

function signIn(id: string) {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id, name: id, email: `${id}@example.invalid` }, expires: new Date(Date.now() + 60_000).toISOString(),
  })
}

function request(path: string, method = 'GET', body?: object) {
  return new Request('http://localhost' + path, { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
}

async function body(result: Promise<Response>, status = 200) {
  const response = await result
  const payload = await response.json()
  expect(response.status, JSON.stringify(payload)).toBe(status)
  expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  return payload
}

const settings = (action: object) => configure(request('/api/activities/catalog', 'POST', action))
const submit = (data: object) => record(request('/api/activities', 'POST', data))
const entry = (formId: string, data: object = {}) => ({ requestId: randomUUID(), formId, occurredAt, ...data })

beforeAll(async () => {
  await db.user.createMany({ data: users.map((id) => ({ id, username: id, email: `${id}@example.invalid`, password: governanceTestHash,
    ...(id === admin || id === unverified ? { role: 'admin', isSuperuser: true } : {}) })) })
  await foundation.organization.create({ data: { id: organization, name: 'Synthetic activity organization', slug: organization } })
  await foundation.user.createMany({ data: [admin, unverified].map((id) => ({ id, name: id, password: governanceTestHash })) })
  await seedLevelTwo(admin, organization)
  bookId = (await db.book.create({ data: { title: 'Synthetic activity book', author: 'Fixture author', searchText: 'synthetic activity book', pages: 180 } })).id
})

afterAll(async () => {
  await db.governanceAudit.deleteMany({ where: { actorId: { in: users } } })
  await db.user.deleteMany({ where: { id: { in: users } } })
  if (bookId) await db.book.deleteMany({ where: { id: bookId } })
  if (typeId) await db.personalActivityForm.deleteMany({ where: { typeId } })
  if (typeId) await db.personalActivityType.deleteMany({ where: { id: typeId } })
  if (categoryId) await db.personalActivityCategory.deleteMany({ where: { id: categoryId } })
  await foundation.governanceReauthBudget.deleteMany({ where: { id: { in: users.map((id) => 'social:' + id) } } })
  await foundation.organization.deleteMany({ where: { id: organization } })
  await foundation.user.deleteMany({ where: { id: { in: [admin, unverified] } } })
})

it('registers a real reading event once and updates private reading statistics using the existing book', async () => {
  signIn(owner)
  const { types } = await body(catalog())
  const formId = types.find(({ key }: { key: string }) => key === 'reading_book').form.id
  const input = entry(formId, { bookId, endingPage: 24, values: { reflection: 'private reading detail' } })
  await body(submit({ ...input, endingPage: 181 }), 422)
  await body(submit({ ...input, userId: viewer }), 422)
  const { activity } = await body(submit(input), 201)
  expect(activity).toMatchObject({ book: { id: bookId }, endingPage: 24, visibility: 'PRIVATE' })
  expect((await body(submit(input))).activity.id).toBe(activity.id)
  await body(submit({ ...input, endingPage: 25 }), 409)
  expect(await db.progressUpdate.count({ where: { userId: owner, bookId } })).toBe(1)
  expect(await db.readingDay.count({ where: { userId: owner } })).toBe(1)
  expect(await db.shelfEntry.count({ where: { userId: owner, bookId } })).toBe(0)
  expect((await body(own(request('/api/activities?category=reading')))).activities[0]).toMatchObject({
    id: activity.id, values: { reflection: 'private reading detail' },
  })
})

it('requires both explicit discovery opt-in and public records and applies blocks to cards and profile history', async () => {
  signIn(owner)
  const { types } = await body(catalog())
  const formId = types.find(({ key }: { key: string }) => key === 'sport_training').form.id
  for (const discipline of ['fixture one', 'fixture two', 'fixture three']) {
    await body(submit(entry(formId, { visibility: 'PUBLIC', values: { discipline } })), 201)
  }

  signIn(viewer)
  const path = `/api/activities/explore?search=${owner}`
  expect((await body(explore(request(path)))).people).toEqual([])
  expect(await body(publicHistory(request('/api/activities/people'), context))).toEqual({ activities: [] })
  expect((await body(own(request(`/api/activities?userId=${owner}`)))).activities).toEqual([])

  signIn(owner)
  await body(discovery(request('/api/activities/discovery', 'PATCH', { enabled: true })))
  signIn(viewer)
  const { people } = await body(explore(request(path)))
  expect(people).toEqual([expect.objectContaining({ id: owner, days: 1, style: 'foundation', categories: [{ key: 'sport', label: 'ورزش' }] })])
  const publicRows = await body(publicHistory(request('/api/activities/people'), context))
  expect(publicRows.activities).toHaveLength(3)
  expect(Object.keys(publicRows.activities[0]).sort()).toEqual(['category', 'day'])
  for (const hidden of ['private reading detail', 'fixture one', 'recordedAt', 'endingPage', bookId]) {
    expect(JSON.stringify({ people, publicRows })).not.toContain(hidden)
  }

  await db.block.create({ data: { blockerId: owner, blockedId: viewer } })
  expect((await body(explore(request(path)))).people).toEqual([])
  expect(await body(publicHistory(request('/api/activities/people'), context))).toEqual({ activities: [] })
  await db.block.deleteMany({ where: { blockerId: owner, blockedId: viewer } })
  signIn(owner)
  await body(discovery(request('/api/activities/discovery', 'PATCH', { enabled: false })))
  signIn(viewer)
  expect((await body(explore(request(path)))).people).toEqual([])
})

it('requires current L2 and password confirmation to publish versioned forms and preserves historical activities', async () => {
  const category = { action: 'category', key: categoryKey, label: 'Synthetic category' }
  signIn(viewer)
  await body(settings(category), 403)
  signIn(unverified)
  expect((await body(settings(category), 403)).code).toBe('L2_REQUIRED')
  signIn(admin)
  expect((await body(settings(category), 428)).code).toBe('REAUTH_REQUIRED')
  categoryId = (await body(settings({ ...category, reauthPassword: governanceTestPassword }), 201)).id
  typeId = (await body(settings({ action: 'type', key: typeKey, label: 'Synthetic form', categoryId, reauthPassword: governanceTestPassword,
    fields: [{ key: 'detail', kind: 'text', label: 'Detail', required: true, max: 60 }] }), 201)).id

  signIn(owner)
  const before = (await body(catalog())).types.find(({ id }: { id: string }) => id === typeId).form
  await body(submit(entry(before.id, { values: {} })), 422)
  await body(submit(entry(before.id, { values: { detail: 'Original version' } })), 201)
  signIn(admin)
  await body(settings({ action: 'version', typeId, reauthPassword: governanceTestPassword,
    fields: [{ key: 'minutes', label: 'Minutes', kind: 'number', required: true, min: 1, max: 30 }] }), 201)
  expect(await db.governanceAudit.count({ where: { targetId: typeId, action: 'ACTIVITY_CATALOG_PUBLISH' } })).toBe(2)
  signIn(owner)
  const after = (await body(catalog())).types.find(({ id }: { id: string }) => id === typeId).form
  expect(after.version).toBe(2)
  await body(submit(entry(before.id, { values: { detail: 'Stale form' } })), 409)
  await body(submit(entry(after.id, { values: { minutes: 10 } })), 201)
  const timeline = await body(own(request(`/api/activities?category=${categoryKey}`)))
  expect(timeline.activities.map(({ form }: { form: { version: number } }) => form.version).sort()).toEqual([1, 2])
})
