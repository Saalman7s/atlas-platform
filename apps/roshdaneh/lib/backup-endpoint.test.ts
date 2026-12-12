import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

describe('backup endpoint', () => {
  let orgId: string
  let adminId: string
  let clubId: string

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Bak Org', slug: `bak-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminBak', email: `adminbak-${Date.now()}@example.com`, password: '!', role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    await db.organizationMembership.create({ data: { userId: adminId, organizationId: orgId, role: 'ADMIN', active: true } })
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `club-${Date.now()}`, name: "Bak Club", summary: "s" }, select: { id: true } })
    clubId = club.id

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'ADMIN', actualRole: 'ADMIN' } })
  })

  afterAll(async () => {
    await db.growthClub.deleteMany({ where: { organizationId: orgId } })
    await db.organizationMembership.deleteMany({ where: { organizationId: orgId } })
    await db.user.deleteMany({ where: { id: adminId } })
    await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('admin mode returns clubs', async () => {
    const { GET } = await import('../app/api/attendance/backup/route')
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body.clubs)).toBe(true)
    expect(body.clubs.length).toBeGreaterThan(0)
  })

  it('cron mode returns summary with secret', async () => {
    process.env.CRON_SECRET = 'test-secret'
    const { GET } = await import('../app/api/attendance/backup/route')
    const req = new Request('http://localhost/api/attendance/backup', { headers: { 'x-cron-secret': 'test-secret' } })
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.mode).toBe('cron')
    expect(Array.isArray(body.files)).toBe(true)
    delete process.env.CRON_SECRET
  })
})
