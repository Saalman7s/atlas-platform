import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { db as foundation } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'
import { ensureAttendanceBot } from '@/lib/attendance-bot'
import { drainPushQueue, processPushJob } from '@/lib/push-queue'
import { sendWebPush } from '@/lib/web-push'
import { seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('@/lib/web-push', async (original) => ({
  ...await original<typeof import('@/lib/web-push')>(),
  sendWebPush: vi.fn().mockResolvedValue({ ok: true, status: 201 }),
}))

const organizationId = randomUUID()
const coaches = Array.from({ length: 3 }, () => randomUUID())
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000)
let clubId: string
let membershipId: string

beforeAll(async () => {
  await foundation.organization.create({ data: { id: organizationId, name: 'Synthetic P7 organization', slug: organizationId } })
  await foundation.user.createMany({ data: coaches.map((id) => ({ id, name: id, password: '!', organizationId })) })
  await foundation.organizationMembership.createMany({ data: coaches.map((userId) => ({ userId, organizationId })) })
  await social.user.createMany({ data: coaches.map((id) => ({ id, username: id, email: `${id}@example.invalid`, password: '!' })) })
  const club = await foundation.growthClub.create({ data: { organizationId, name: 'Synthetic P7 club', slug: 'synthetic', summary: 'Test fixture' } })
  clubId = club.id
  for (const userId of coaches) {
    await seedLevelTwo(userId, organizationId)
    const membership = await foundation.growthClubMember.create({ data: { clubId, userId, role: 'MANAGER' } })
    if (userId === coaches[0]) membershipId = membership.id
  }
})

afterAll(async () => {
  await foundation.pushJob.deleteMany({ where: { userId: { in: coaches } } })
  await foundation.pushSubscription.deleteMany({ where: { userId: { in: coaches } } })
  await foundation.growthClubAttendanceSession.deleteMany({ where: { organizationId } })
  await foundation.organization.deleteMany({ where: { id: organizationId } })
  await foundation.user.deleteMany({ where: { id: { in: coaches } } })
  await social.user.deleteMany({ where: { id: { in: coaches } } })
})

async function subscription(userId: string) {
  return foundation.pushSubscription.create({
    data: { userId, endpoint: `https://fcm.googleapis.com/synthetic-p7/${randomUUID()}`, p256dh: 'synthetic-key', auth: 'synthetic-auth' },
  })
}

async function pushJob(device: Awaited<ReturnType<typeof subscription>>, createdAt?: Date) {
  const { userId, endpoint, p256dh, auth } = device
  return foundation.pushJob.create({ data: { userId, endpoint, p256dh, auth, createdAt, clubId,
    title: 'Synthetic notice', body: 'Test fixture', authorization: { kind: 'club-attendance', clubId },
  } })
}

it('initializes a single system sender under concurrent notifications', async () => {
  const senders = await Promise.all(Array.from({ length: 12 }, () => ensureAttendanceBot()))
  expect(new Set(senders).size).toBe(1)
  expect(await social.user.count({ where: { username: 'attendance-bot' } })).toBe(1)
})

it('preserves a refreshed subscription when the old send returns gone, and removes only the unchanged stale device', async () => {
  const refreshed = await subscription(coaches[0])
  const stale = await subscription(coaches[0])
  const oldJob = await pushJob(refreshed)
  const staleJob = await pushJob(stale)
  vi.mocked(sendWebPush).mockImplementationOnce(async () => {
    await foundation.pushSubscription.update({ where: { id: refreshed.id }, data: { p256dh: 'synthetic-new-key', auth: 'synthetic-new-auth' } })
    return { ok: false, status: 410, gone: true }
  }).mockResolvedValueOnce({ ok: false, status: 410, gone: true })

  await processPushJob(oldJob.id)
  await processPushJob(staleJob.id)

  expect(await foundation.pushSubscription.findUnique({ where: { id: refreshed.id } }))
    .toMatchObject({ p256dh: 'synthetic-new-key', auth: 'synthetic-new-auth' })
  expect(await foundation.pushSubscription.findUnique({ where: { id: stale.id } })).toBeNull()
  expect(await foundation.pushJob.findUnique({ where: { id: oldJob.id } })).toMatchObject({ status: 'failed', lastError: 'gone 410' })
})

it('delivers the last allowed daily push and enforces the limit after a delivery', async () => {
  const device = await subscription(coaches[1])
  const first = await pushJob(device)
  const second = await pushJob(device)
  vi.stubEnv('PUSH_DAILY_CAP_USER', '1')
  try {
    await processPushJob(first.id)
    await processPushJob(second.id)
  } finally { vi.unstubAllEnvs() }

  expect(await foundation.pushJob.findUnique({ where: { id: first.id } })).toMatchObject({ status: 'sent' })
  expect(await foundation.pushJob.findUnique({ where: { id: second.id } }))
    .toMatchObject({ status: 'failed', lastError: 'daily user cap reached' })
})

it('counts deliveries made today even if the notification was queued on an earlier day', async () => {
  const device = await subscription(coaches[2])
  const delivered = await pushJob(device, daysAgo(2))
  await foundation.pushJob.update({ where: { id: delivered.id }, data: { status: 'sent' } })
  const pending = await pushJob(device, daysAgo(1))
  vi.stubEnv('PUSH_DAILY_CAP_USER', '1')
  try {
    await processPushJob(pending.id)
  } finally { vi.unstubAllEnvs() }

  expect(await foundation.pushJob.findUnique({ where: { id: pending.id } }))
    .toMatchObject({ status: 'failed', lastError: 'daily user cap reached' })
})

it('defers a notice when another worker holds the last daily slot', async () => {
  const device = await subscription(coaches[2])
  const reserved = await pushJob(device)
  await foundation.pushJob.update({ where: { id: reserved.id }, data: { status: 'processing', lockedAt: new Date(), lockToken: randomUUID() } })
  const waiting = await pushJob(device)
  vi.stubEnv('PUSH_DAILY_CAP_USER', '2')
  try {
    await processPushJob(waiting.id)
  } finally { vi.unstubAllEnvs() }
  expect(await foundation.pushJob.findUnique({ where: { id: waiting.id } }))
    .toMatchObject({ status: 'pending', attempts: 0, lockToken: null })
  await foundation.pushJob.update({ where: { id: reserved.id }, data: { status: 'failed', lockedAt: null, lockToken: null } })
  await foundation.pushJob.update({ where: { id: waiting.id }, data: { status: 'failed' } })
})

it('archives old live attendance and preserves archived sessions and their attendance history', async () => {
  const archived = await foundation.growthClubAttendanceSession.create({ data: {
    organizationId, clubId, createdById: coaches[0], title: 'Synthetic archived P7', sessionDate: daysAgo(400), archivedAt: daysAgo(370),
    records: { create: { membershipId, status: 'PRESENT' } },
  } })
  const live = await foundation.growthClubAttendanceSession.create({ data: {
    organizationId, clubId, createdById: coaches[0], title: 'Synthetic live P7', sessionDate: daysAgo(190),
    records: { create: { membershipId, status: 'ABSENT' } },
  } })

  await drainPushQueue()

  expect(await foundation.growthClubAttendanceSession.findUnique({ where: { id: archived.id } }))
    .toMatchObject({ archivedAt: archived.archivedAt })
  expect(await foundation.growthClubAttendanceSession.findUnique({ where: { id: live.id } }))
    .toMatchObject({ archivedAt: expect.any(Date) })
  expect(await foundation.growthClubAttendanceRecord.count({ where: { sessionId: { in: [archived.id, live.id] } } })).toBe(2)
})
