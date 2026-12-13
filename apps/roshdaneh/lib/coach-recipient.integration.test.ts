import { randomUUID } from 'node:crypto'
import { db as foundation } from '@/bonyad/lib/db'
import { seedLevelTwo, governanceTestHash, governanceTestPassword } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { db } from '@/lib/db'
import { attendanceRecipientsOf } from './attendance-bot'

// Mock next-auth so the admin route sees an authenticated admin session.
vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return {
    ...actual,
    getServerSession: vi.fn(async () => ({ user: { id: 'ADMIN_ID_PLACEHOLDER' } })),
  }
})

describe('coach recipient management (end-to-end)', () => {
  let organizationId: string
  let adminId: string
  let coachId: string
  let recipientId: string

  beforeAll(async () => {
    const admin = await db.user.create({
      data: { username: `admintest${Date.now()}`, email: `admintest${Date.now()}@example.com`, password: governanceTestHash, role: 'admin', isSuperuser: true, approvalStatus: 'approved', accountStatus: 'active' },
      select: { id: true },
    })
    adminId = admin.id

    const coach = await db.user.create({
      data: { username: `coahtest${Date.now()}`, email: `coahtest${Date.now()}@example.com`, password: '!', role: 'coach', approvalStatus: 'approved', accountStatus: 'active' },
      select: { id: true },
    })
    coachId = coach.id

    const recipient = await db.user.create({
      data: { username: `rectest${Date.now()}`, email: `rectest${Date.now()}@example.com`, password: '!', role: 'guide', approvalStatus: 'approved', accountStatus: 'active' },
      select: { id: true },
    })
    recipientId = recipient.id

    organizationId = (await foundation.organization.create({ data: { name: 'Coach fixtures', slug: randomUUID() } })).id
    for (const id of [adminId, coachId]) {
      await foundation.user.create({ data: { id, name: 'Coach fixture', email: `${id}@example.invalid`, password: governanceTestHash } })
      await seedLevelTwo(id, organizationId)
    }

    // Inject admin id into the mock.
    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId } })
  })

  afterAll(async () => {
    await db.governanceAudit.deleteMany({ where: { actorId: adminId } })
    await foundation.governanceReauthBudget.deleteMany({ where: { id: `social:${adminId}` } })
    if (organizationId) await foundation.organization.delete({ where: { id: organizationId } })
    await foundation.user.deleteMany({ where: { id: { in: [adminId, coachId].filter(Boolean) } } })
    await db.user.deleteMany({ where: { id: { in: [adminId, coachId, recipientId] } } })
  })

  it('accepts role coach on a real user', async () => {
    const u = await db.user.findUnique({ where: { id: coachId }, select: { role: true } })
    expect(u?.role).toBe('coach')
  })

  it('PATCH /api/admin/users sets attendanceRecipients on the coach', async () => {
    const { PATCH } = await import('../app/api/admin/users/route')
    const req = new Request('http://localhost/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: coachId, attendanceRecipients: [recipientId], reauthPassword: governanceTestPassword }),
    })
    const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
    expect(res.status).toBe(200)

    const updated = await db.user.findUnique({ where: { id: coachId }, select: { profileData: true } })
    expect(attendanceRecipientsOf(updated?.profileData)).toEqual([recipientId])
  })

  it('rejects invalid role via the API', async () => {
    const { PATCH } = await import('../app/api/admin/users/route')
    const req = new Request('http://localhost/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: coachId, role: 'superadmin' }),
    })
    const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
    expect(res.status).toBe(422)
  })

  it('rejects invalid attendanceRecipients via the API', async () => {
    const { PATCH } = await import('../app/api/admin/users/route')
    const req = new Request('http://localhost/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: coachId, attendanceRecipients: [123] }),
    })
    const res = await PATCH(req as unknown as Parameters<typeof PATCH>[0])
    expect(res.status).toBe(422)
  })
})
