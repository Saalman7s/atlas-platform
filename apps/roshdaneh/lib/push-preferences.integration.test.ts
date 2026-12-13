import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => ({ user: { id: 'USER_ID_PLACEHOLDER' } })) }
})

describe('push preferences', () => {
  let userId: string

  beforeAll(async () => {
    const u = await db.user.create({ data: { username: `ppt${Date.now()}`, email: `ppt${Date.now()}@example.com`, password: '!', role: 'personal', approvalStatus: 'approved', accountStatus: 'active' }, select: { id: true } })
    userId = u.id
    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: userId } })
  })

  afterAll(async () => {
    if (userId) await db.user.deleteMany({ where: { id: userId } })
  })

  it('GET returns default preferences', async () => {
    const { GET } = await import('../app/api/push/preferences/route')
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.preferences).toBeDefined()
  })

  it('PATCH updates preferences', async () => {
    const { PATCH } = await import('../app/api/push/preferences/route')
    const req = new Request('http://localhost/api/push/preferences', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: false, quietStart: '22:00', quietEnd: '07:00' }) })
    const res = await PATCH(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.preferences.enabled).toBe(false)
    expect(body.preferences.quietStart).toBe('22:00')
  })

  it('PATCH rejects invalid time format', async () => {
    const { PATCH } = await import('../app/api/push/preferences/route')
    const req = new Request('http://localhost/api/push/preferences', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quietStart: '25:00' }) })
    const res = await PATCH(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    // invalid time should not be stored
    expect(body.preferences.quietStart).toBe('22:00')
  })
})
