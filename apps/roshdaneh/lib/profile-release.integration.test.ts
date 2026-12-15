import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { NextRequest } from 'next/server'
import { readingCalendar } from '@/lib/reading-calendar'
import { db } from '@/lib/db'
import { GET as goals, POST as save } from '@/app/api/goals/route'
import { GET as profile, POST as follow, DELETE as unfollow } from '@/app/api/users/[id]/route'
import { GET as followers } from '@/app/api/users/[id]/followers/route'
import { GET as following } from '@/app/api/users/[id]/following/route'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))

const viewer = randomUUID()
const peer = randomUUID()
const context = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  await db.user.createMany({ data: [viewer, peer].map(id => ({
    id, username: id, email: id + '@example.invalid', password: '!',
  })) })
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id: viewer, name: 'Reader', email: viewer + '@example.invalid', role: 'OPERATOR' },
    expires: new Date(Date.now() + 60_000).toISOString(),
  })
})
afterAll(async () => { await db.user.deleteMany({ where: { id: { in: [viewer, peer] } } }) })

it('switches days and Jalali months at midnight in Tehran', () => {
  const before = readingCalendar(new Date('2025-03-20T20:29:59Z'))
  const after = readingCalendar(new Date('2025-03-20T20:30:00Z'))
  expect(before.today.toISOString()).toBe('2025-03-20T00:00:00.000Z')
  expect(before.start.toISOString()).toBe('2025-02-19T00:00:00.000Z')
  expect(after.today.toISOString()).toBe('2025-03-21T00:00:00.000Z')
  expect(after.start).toEqual(after.today)
})

it('saves whole monthly goals and counts only this reader’s days in the current Tehran month', async () => {
  const today = new Date(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tehran' }).format(new Date()) + 'T00:00:00Z')
  const lastYear = new Date(today)
  lastYear.setUTCFullYear(lastYear.getUTCFullYear() - 1)
  await db.readingDay.createMany({ data: [
    { userId: viewer, day: today }, { userId: viewer, day: lastYear }, { userId: peer, day: today },
  ] })
  const post = (daysPerMonth: unknown) => save(new NextRequest('http://localhost/api/goals', {
    method: 'POST', body: JSON.stringify({ daysPerMonth }),
  }))
  for (const n of [1, 15, 31]) expect((await post(n)).status).toBe(201)
  for (const n of [-1, 0, 32, 33, 1.5, null, 'invalid']) expect((await post(n)).status).toBe(422)
  expect(await (await goals()).json()).toMatchObject({ recordedDays: 1, goals: [{ daysPerMonth: 31 }] })
})

it('resolves async route parameters and keeps both sides of a follow in sync', async () => {
  const req = new NextRequest('http://localhost/api/users/' + peer)
  for (let i = 0; i < 2; i++) expect((await follow(req, context(peer))).ok).toBe(true)
  expect(await (await profile(req, context(peer))).json()).toMatchObject({ isFollowing: true, user: { id: peer } })
  expect((await (await followers(req, context(peer))).json()).users).toMatchObject([{ id: viewer }])
  expect((await (await following(req, context(viewer))).json()).users).toMatchObject([{ id: peer }])
  await db.user.update({ where: { id: peer }, data: { isActive: false } })
  expect((await (await following(req, context(viewer))).json()).users).toEqual([])
  expect(await (await profile(req, context(viewer))).json()).toMatchObject({ user: { _count: { following: 0 } } })
  expect((await unfollow(req, context(peer))).ok).toBe(true)
  expect((await (await followers(req, context(peer))).json()).users).toEqual([])
  expect((await (await following(req, context(viewer))).json()).users).toEqual([])
})
