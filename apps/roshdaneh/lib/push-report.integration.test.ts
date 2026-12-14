import { randomUUID } from 'node:crypto'
import { getServerSession } from 'next-auth'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/lib/db'
import { db as bonyadDb } from '@/bonyad/lib/db'
import { seedLevelTwo } from './governance/fixtures.test-helper'

vi.mock('next-auth', async (original) => ({ ...await original<typeof import('next-auth')>(), getServerSession: vi.fn() }))

describe('push report', () => {
  const organizationId = randomUUID()
  let userId: string
  beforeAll(async () => {
    const u = await db.user.create({ data: { username: `pr${Date.now()}`, email: `pr${Date.now()}@example.com`, password: '!', role: 'admin', isSuperuser: true, approvalStatus: 'approved', accountStatus: 'active' }, select: { id: true } })
    userId = u.id
    await bonyadDb.organization.create({ data: { id: organizationId, name: 'Synthetic push report', slug: organizationId } })
    await bonyadDb.user.create({ data: { id: userId, name: 'Synthetic push admin', password: '!' } })
    await seedLevelTwo(userId, organizationId)
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: userId, email: `${userId}@example.invalid`, name: 'Synthetic push admin' }, expires: new Date(Date.now() + 60_000).toISOString(),
    })
    await bonyadDb.pushJob.create({ data: { userId, endpoint: 'https://example.com/push', p256dh: 'a', auth: 'b', title: 't', body: 'b', status: 'sent' } })
  })

  afterAll(async () => {
    if (userId) await bonyadDb.pushJob.deleteMany({ where: { userId } })
    await bonyadDb.organization.deleteMany({ where: { id: organizationId } })
    if (userId) await bonyadDb.user.deleteMany({ where: { id: userId } })
    if (userId) await db.user.deleteMany({ where: { id: userId } })
  })

  it('returns counts', async () => {
    const { GET } = await import('../app/api/push/report/route')
    const req = new Request('http://localhost/api/push/report?days=7')
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.total).toBeGreaterThanOrEqual(1)
    expect(body.sent).toBeGreaterThanOrEqual(1)
  })
})
