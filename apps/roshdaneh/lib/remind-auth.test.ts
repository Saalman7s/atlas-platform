import { describe, it, expect, beforeAll, vi } from 'vitest'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn(async () => null) }
})

describe('remind endpoint auth', () => {
  beforeAll(() => { delete process.env.CRON_SECRET })

  it('returns 403 without auth', async () => {
    const { POST } = await import('../app/api/attendance/remind/route')
    const req = new Request('http://localhost/api/attendance/remind', { method: 'POST' })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it('allows with cron secret', async () => {
    process.env.CRON_SECRET = 'secret123'
    const { POST } = await import('../app/api/attendance/remind/route')
    const req = new Request('http://localhost/api/attendance/remind', { method: 'POST', headers: { 'x-cron-secret': 'secret123' } })
    const res = await POST(req)
    expect(res.status).toBe(200)
    delete process.env.CRON_SECRET
  })
})
