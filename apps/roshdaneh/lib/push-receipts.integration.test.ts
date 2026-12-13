import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

describe('push receipts endpoint', () => {
  let userId: string

  beforeAll(async () => {
    const user = await db.user.create({ data: { name: 'PushUser', email: `pushuser-${Date.now()}@example.com`, password: '!', role: 'PERSONNEL' }, select: { id: true } })
    userId = user.id
    await db.pushJob.create({ data: { userId, endpoint: 'https://example.com/push', p256dh: 'k', auth: 'a', title: 'Hi', body: 'there', status: 'sent' } })

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: userId, organizationId: null, role: 'PERSONNEL', actualRole: 'PERSONNEL' } })
  })

  afterAll(async () => {
    if (userId) await db.pushJob.deleteMany({ where: { userId } })
    if (userId) await db.user.deleteMany({ where: { id: userId } })
  })

  it('returns jobs for the user', async () => {
    const { GET } = await import('../app/api/push/receipts/route')
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body.jobs)).toBe(true)
    expect(body.jobs.length).toBeGreaterThan(0)
  })

  it('returns 403 without session', async () => {
    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue(null)
    const { GET } = await import('../app/api/push/receipts/route')
    const res = await GET()
    expect(res.status).toBe(403)
  })
})
