import { randomUUID } from 'node:crypto'
import { afterAll, expect, it, vi } from 'vitest'
import { getServerSession } from 'next-auth'
import { readingCalendar } from '@/lib/reading-calendar'
import { db } from '@/lib/db'
import { GET } from '@/app/api/profile/growth/route'

vi.mock('next-auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('next-auth')>(), getServerSession: vi.fn(),
}))
vi.mock('@/bonyad/lib/clubs/access', () => ({ getClubScope: vi.fn().mockResolvedValue(null) }))

const users: string[] = []

afterAll(async () => { await db.user.deleteMany({ where: { id: { in: users } } }) })

it('returns reading history only for the signed-in account and disables shared caching', async () => {
  vi.mocked(getServerSession).mockResolvedValue(null)
  expect((await GET()).status).toBe(401)
  for (let i = 0; i < 2; i++) {
    const username = randomUUID()
    const user = await db.user.create({ data: { username, email: `${username}@example.com`, password: '!' } })
    users.push(user.id)
  }
  const [viewer, other] = users as [string, string]
  const { today: day } = readingCalendar()
  await db.readingDay.create({ data: { userId: other, day } })
  vi.mocked(getServerSession).mockResolvedValue({ user: { id: viewer, name: 'Reader', email: 'reader@example.com', role: 'OPERATOR' }, expires: new Date(Date.now() + 60_000).toISOString() })
  const response = await GET()
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const body = await response.json()
  expect(body.days.filter((entry: { read: boolean }) => entry.read)).toHaveLength(0)
  await db.readingDay.create({ data: { userId: viewer, day } })
  expect((await (await GET()).json()).days.at(-1)).toMatchObject({ read: true })
})
