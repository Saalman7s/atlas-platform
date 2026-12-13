import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { db } from '@/lib/db'
import { db as bonyadDb } from '@/bonyad/lib/db'

describe('push report', () => {
  let userId: string
  beforeAll(async () => {
    const u = await db.user.create({ data: { username: `pr${Date.now()}`, email: `pr${Date.now()}@example.com`, password: '!', role: 'personal', approvalStatus: 'approved', accountStatus: 'active' }, select: { id: true } })
    userId = u.id
    await bonyadDb.pushJob.create({ data: { userId, endpoint: 'https://example.com/push', p256dh: 'a', auth: 'b', title: 't', body: 'b', status: 'sent' } })
  })

  afterAll(async () => {
    if (userId) await bonyadDb.pushJob.deleteMany({ where: { userId } })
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
