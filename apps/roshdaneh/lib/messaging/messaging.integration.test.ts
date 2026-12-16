import { audience } from './recipients'
import { randomUUID } from 'node:crypto'
import { getServerSession } from 'next-auth'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { db as foundation } from '@/bonyad/lib/db'
import { db } from '@/lib/db'
import { seedLevelTwo, governanceTestHash, governanceTestPassword } from '@/lib/governance/fixtures.test-helper'
import { GET as legacy } from '@/app/api/messages/[id]/route'
import { GET as list, POST as create } from '@/app/api/conversations/route'
import { GET, POST, PATCH, DELETE } from '@/app/api/conversations/[id]/[[...action]]/route'
import { notificationInbox } from '@/lib/governance/notifications'
import { eligiblePushRecipients } from '@/lib/governance/push-recipient'

vi.mock('next-auth', async original => ({ ...await original<typeof import('next-auth')>(), getServerSession: vi.fn() }))
// No delivery worker or external push service is used in these database tests.
vi.mock('@/lib/push-queue', () => ({ startPushWorker: vi.fn() }))
const org = randomUUID(), foreign = randomUUID(), club = randomUUID(), other = randomUUID()
const admin = randomUUID(), manager = randomUUID(), alice = randomUUID(), bob = randomUUID(), outside = randomUUID()
const users = [admin, manager, alice, bob, outside]
const as = (id: string, organizationId: string = org) => vi.mocked(getServerSession).mockResolvedValue({
  user: { id, organizationId, role: 'OPERATOR', name: 'Test', email: 'test@example.invalid' }, expires: new Date(Date.now() + 60000).toISOString(),
})
const request = (body?: object, method = body ? 'POST' : 'GET', query = '') =>
  new Request('http://localhost/api/conversations' + query, { method, body: body ? JSON.stringify(body) : undefined })
const call = (id: string, action: string, body?: object, query = '', method = body ? 'POST' : 'GET') =>
  ({ GET, POST, PATCH, DELETE }[method]!)(request(body, method, query), { params: Promise.resolve({ id, action: action ? action.split('/') : [] }) })
async function make(body: object) {
  const res = await create(request(body))
  expect(res.status).toBe(201)
  return (await res.json()).id as string
}
const write = (id: string, content: string, clientId: string = randomUUID()) => call(id, 'messages', { content, clientId })

beforeAll(async () => {
  for (const id of [org, foreign]) await foundation.organization.create({ data: { id, name: 'Synthetic', slug: id } })
  for (const id of users) {
    const organizationId = id === outside ? foreign : org
    await db.user.create({ data: { id, username: id, email: id + '@example.invalid', password: governanceTestHash } })
    await foundation.user.create({ data: { id, name: 'Synthetic', password: '!', organizationId,
      memberships: { create: { organizationId, role: id === admin ? 'ADMIN' : 'OPERATOR' } } } })
    await seedLevelTwo(id, organizationId)
  }
  for (const id of [club, other]) await foundation.growthClub.create({ data: { id, slug: id, organizationId: org, name: 'Synthetic', summary: 'Test' } })
  await foundation.growthClubMember.createMany({ data: [{ clubId: club, userId: manager, role: 'MANAGER' },
    { clubId: club, userId: alice }, { clubId: other, userId: bob }] })
}, 20000)

afterAll(async () => {
  await foundation.pushJob.deleteMany({ where: { userId: { in: users } } })
  await foundation.pushSubscription.deleteMany({ where: { userId: { in: users } } })
  await db.conversation.deleteMany({ where: { organizationId: org } })
  await db.user.deleteMany({ where: { id: { in: users } } })
  await foundation.organization.deleteMany({ where: { id: { in: [org, foreign] } } })
  await foundation.user.deleteMany({ where: { id: { in: users } } })
})

it('orders concurrent DMs and retries once, validates both cursors and monotone read positions', async () => {
  as(alice)
  const id = await make({ kind: 'DIRECT', toUserId: bob })
  const key = randomUUID()
  const attempts = await Promise.all([write(id,'retry',key), write(id,'retry',key)])
  expect(attempts.map(r => r.status).sort()).toEqual([200,201])
  expect((await write(id, 'collision', key)).status).toBe(409)
  expect((await write(id, ' '.repeat(10))).status).toBe(400)
  expect((await write(id, 'a'.repeat(4001))).status).toBe(400)
  expect((await Promise.all(['one','two','three'].map(t => write(id,t)))).every(r => r.status === 201)).toBe(true)
  const rows = await db.message.findMany({ where: { conversationId: id }, orderBy: { sequence: 'asc' } })
  // A second pool connection cannot see an uncommitted revocation and can exhaust the pool.
  await db.$transaction(async tx => {
    const room = await tx.conversation.findUniqueOrThrow({ where: { id } })
    expect((await audience(tx, room, alice)).map(member => member.userId)).toEqual([bob])
    await tx.user.update({ where: { id: bob }, data: { isActive: false } })
    expect(await audience(tx, room, alice)).toEqual([])
    await tx.user.update({ where: { id: bob }, data: { isActive: true } })
  })
  expect(rows.map(r => r.sequence)).toEqual([1,2,3,4])
  expect(await db.notification.count({ where: { userId: bob, actorId: alice } })).toBe(4)
  as(bob)
  const page = await (await call(id, 'messages', undefined, '?after=' + rows[0].id + '&limit=2')).json()
  expect(page.messages.map((m: { sequence: number }) => m.sequence)).toEqual([2,3])
  expect(page.hasMore).toBe(true)
  expect((await (await call(id, 'messages', undefined, '?before=' + rows[2].id)).json()).messages).toHaveLength(2)
  const auth = { kind: 'chat', messageId: rows[3].id }
  expect(await eligiblePushRecipients([bob, outside], auth)).toEqual([bob])
  for (const row of [rows[3], rows[0]]) expect((await call(id,'read',{ messageId: row.id })).status).toBe(200)
  expect(await eligiblePushRecipients([bob], auth)).toEqual([])
  expect((await (await list(request(undefined,'GET','?summary=unread'))).json()).unreadCount).toBe(0)
  as(outside, foreign)
  expect((await call(id,'messages')).status).toBe(404)
  expect((await call(id,'realtime-token',{})).status).toBe(404)
  expect((await call(id,'read',{ messageId: rows[0].id })).status).toBe(404)
}, 20000)

it('requires explicit enrollment and revokes the old grant even across an unseen leave and rejoin', async () => {
  as(manager)
  const id = await make({ kind: 'GROUP', growthClubId: club })
  expect(await make({ kind: 'GROUP', growthClubId: club })).toBe(id)
  expect((await create(request({ kind: 'GROUP', growthClubId: other }))).status).toBe(403)
  expect((await create(request({ kind: 'CHANNEL', title: 'Denied' }))).status).toBe(403)
  expect((await call(id,'members',{ userId: bob, clubId: club })).status).toBe(403)
  expect((await call(id,'members',{ userId: outside, clubId: club })).status).toBe(403)
  const old = (await (await write(id,'before joining')).json()).message
  as(alice)
  expect((await call(id,'messages')).status).toBe(404)
  as(manager)
  expect((await call(id,'members',{ userId: alice, clubId: club })).status).toBe(200)
  const visible = (await (await write(id,'current')).json()).message
  as(alice)
  const result = await (await call(id,'messages')).json()
  expect(result.messages.map((m: {body: string}) => m.body)).not.toContain('before joining')
  expect(result.messages.at(-1).body).toBe('current')
  expect((await call(id,'messages',undefined,'?after=' + old.id)).status).toBe(400)
  expect((await legacy(request(), { params: Promise.resolve({ id }) })).status).toBe(404)
  expect((await call(id,'',{ muted: true },'','PATCH')).status).toBe(200)
  expect(await eligiblePushRecipients([alice], { kind: 'chat', messageId: visible.id })).toEqual([])
  expect((await notificationInbox(alice,false)).notifications?.some(n => 'url' in n && n.url?.endsWith(id))).toBe(true)
  as(alice, foreign)
  expect((await call(id,'messages')).status).toBe(404)
  as(alice)
  for (const status of ['INACTIVE','ACTIVE'] as const) {
    await foundation.growthClubMember.update({ where: { clubId_userId: { clubId: club, userId: alice } }, data: { status } })
    expect((await call(id,'messages')).status).toBe(404)
    expect((await write(id,'blocked')).status).toBe(404)
    expect((await call(id,'realtime-token',{})).status).toBe(404)
  }
  expect((await notificationInbox(alice,false)).notifications?.some(n => 'url' in n && n.url?.endsWith(id))).toBe(false)
  as(manager)
  await call(id,'members',{ userId: alice })
  as(alice)
  expect((await (await call(id,'messages')).json()).messages.some((m: {id:string}) => m.id === visible.id)).toBe(false)
  expect((await write(id,'joined again')).status).toBe(201)
}, 20000)

it('keeps official channels private, scopes club managers and requires reauthentication for publishers', async () => {
  as(admin)
  const id = await make({ kind: 'CHANNEL', title: 'Private', official: true })
  await write(id,'early')
  as(manager)
  expect((await call(id,'messages')).status).toBe(404)
  expect((await call(id,'members',{ userId: bob, clubId: other })).status).toBe(403)
  expect((await call(id,'members',{ userId: alice, role: 'ADMIN' })).status).toBe(403)
  expect((await call(id,'members',{ userId: alice, clubId: club })).status).toBe(200)
  as(alice)
  expect((await write(id,'no')).status).toBe(403)
  expect(JSON.stringify(await (await call(id,'messages')).json())).not.toContain('early')
  expect((await call(id,'',{ title: 'no' },'','PATCH')).status).toBe(403)
  as(admin)
  expect((await call(id,'members',{ userId: bob, role: 'ADMIN' })).status).toBe(428)
  expect((await call(id,'members',{ userId: bob, role: 'ADMIN', reauthPassword: governanceTestPassword })).status).toBe(200)
  as(bob)
  expect((await write(id,'published')).status).toBe(201)
  as(manager)
  expect((await call(id,'members/' + alice,{ clubId: club },'','DELETE')).status).toBe(200)
  as(alice)
  expect((await call(id,'messages')).status).toBe(404)
  expect((await (await list(request(undefined,'GET','?kind=CHANNEL'))).json()).conversations).toHaveLength(0)
}, 20000)


it('queues a generic delayed DM once, with no push for the sender, muted member or revoked account', async () => {
  vi.stubEnv('VAPID_PUBLIC_KEY', 'test-public')
  vi.stubEnv('VAPID_PRIVATE_KEY', 'test-private')
  try {
    for (const userId of [bob, alice]) await foundation.pushSubscription.create({ data: {
      userId, endpoint: 'https://example.invalid/' + userId, p256dh: 'synthetic', auth: 'synthetic',
    } })
    as(alice)
    const id = await make({ kind: 'DIRECT', toUserId: bob })
    const key = randomUUID()
    const message = (await (await write(id,'not present in notification',key)).json()).message
    expect((await write(id,'not present in notification',key)).status).toBe(200)
    const jobs = await foundation.pushJob.findMany({ where: { userId: { in: [bob, alice] } } })
    expect(jobs).toHaveLength(1)
    expect(jobs[0].userId).toBe(bob)
    expect(jobs[0].body).not.toContain(message.body)
    expect(jobs[0].nextAttemptAt.getTime()).toBeGreaterThan(Date.now())
    expect(await eligiblePushRecipients([bob], jobs[0].authorization)).toEqual([bob])
    await db.user.update({ where: { id: bob }, data: { deniedTabs: ['messages'] } })
    expect(await eligiblePushRecipients([bob], jobs[0].authorization)).toEqual([])
    const notices = await db.notification.count({ where: { userId: bob } })
    expect((await write(id, 'restricted delivery')).status).toBe(201)
    expect(await db.notification.count({ where: { userId: bob } })).toBe(notices)
    expect(await foundation.pushJob.count({ where: { userId: bob } })).toBe(1)
    await db.user.update({ where: { id: bob }, data: { deniedTabs: [] } })
    expect(await eligiblePushRecipients([bob], jobs[0].authorization)).toEqual([bob])
    as(bob)
    expect((await call(id, '', { muted: true }, '', 'PATCH')).status).toBe(200)
    as(alice)
    expect((await write(id,'no push')).status).toBe(201)
    expect(await foundation.pushJob.count({ where: { userId: bob } })).toBe(1)
    expect(await eligiblePushRecipients([bob], jobs[0].authorization)).toEqual([])
    as(bob)
    await call(id, '', { muted: false }, '', 'PATCH')
    await db.user.update({ where: { id: bob }, data: { isActive: false } })
    expect((await call(id, 'messages')).status).toBe(401)
    expect(await eligiblePushRecipients([bob], jobs[0].authorization)).toEqual([])
  } finally {
    vi.unstubAllEnvs()
    await db.user.update({ where: { id: bob }, data: { isActive: true } })
  }
}, 15000)
