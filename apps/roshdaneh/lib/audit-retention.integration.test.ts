import { seedLevelTwo, governanceTestHash, governanceTestPassword } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

describe('audit retention endpoint', () => {
  let orgId: string
  let adminId: string
  const oldDate = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000)

  beforeAll(async () => {
    const org = await db.organization.create({ data: { name: 'Ret Org', slug: `ret-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminRet', email: `adminret-${Date.now()}@example.com`, password: governanceTestHash, role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    await db.organizationMembership.create({ data: { userId: adminId, organizationId: orgId, role: 'ADMIN', active: true } })
    await db.attendanceAuditLog.create({ data: { organizationId: orgId, actorId: adminId, action: 'UPDATE', createdAt: oldDate } })

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'ADMIN', actualRole: 'ADMIN' } })
  })

  afterAll(async () => {
    if (orgId) await db.governanceAudit.deleteMany({ where: { scopeId: orgId } })
    if (adminId) await db.governanceReauthBudget.deleteMany({ where: { id: `foundation:${adminId}` } })
    if (orgId) await db.attendanceAuditLog.deleteMany({ where: { organizationId: orgId } })
    if (orgId) await db.organizationMembership.deleteMany({ where: { organizationId: orgId } })
    if (adminId) await db.user.deleteMany({ where: { id: adminId } })
    if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
  })

  it('admin mode purges old logs', async () => {
    const { POST } = await import('../app/api/attendance/audit/retention/route')
    const req = new Request('http://localhost/api/attendance/audit/retention', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ days: 30, reauthPassword: governanceTestPassword }) })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.deleted).toBeGreaterThanOrEqual(1)
    expect(await db.governanceAudit.findFirst({ where: { scopeId: orgId, actorId: adminId, action: 'ATTENDANCE_AUDIT_PURGE' } })).not.toBeNull()
  })

  it('cron mode purges across orgs with secret', async () => {
    process.env.CRON_SECRET = 'test-secret'
    // re-create an old log
    await db.attendanceAuditLog.create({ data: { organizationId: orgId, actorId: adminId, action: 'UPDATE', createdAt: oldDate } })
    const { POST } = await import('../app/api/attendance/audit/retention/route')
    const req = new Request('http://localhost/api/attendance/audit/retention', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-cron-secret': 'test-secret' }, body: JSON.stringify({ days: 30 }) })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.mode).toBe('cron')
    delete process.env.CRON_SECRET
  })
})
