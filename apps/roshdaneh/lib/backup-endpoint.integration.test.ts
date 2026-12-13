import { seedLevelTwo } from './governance/fixtures.test-helper'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { db } from '@/bonyad/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

describe('backup endpoint', () => {
  let orgId: string
  let adminId: string
  let clubId: string
  let backupDir: string | undefined

  beforeAll(async () => {
    backupDir = await mkdtemp(join(tmpdir(), 'roshdaneh-backup-test-'))
    vi.stubEnv('BACKUP_DIR', backupDir)
    const org = await db.organization.create({ data: { name: 'Bak Org', slug: `bak-org-${Date.now()}` }, select: { id: true } })
    orgId = org.id
    const admin = await db.user.create({ data: { name: 'AdminBak', email: `adminbak-${Date.now()}@example.com`, password: '!', role: 'ADMIN' }, select: { id: true } })
    adminId = admin.id
    await seedLevelTwo(adminId, orgId)
    await db.organizationMembership.create({ data: { userId: adminId, organizationId: orgId, role: 'ADMIN', active: true } })
    const club = await db.growthClub.create({ data: { organizationId: orgId, slug: `club-${Date.now()}`, name: "Bak Club", summary: "s" }, select: { id: true } })
    clubId = club.id

    const { getServerSession } = await import('next-auth')
    ;(getServerSession as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue({ user: { id: adminId, organizationId: orgId, role: 'ADMIN', actualRole: 'ADMIN' } })
  })

  afterAll(async () => {
    try {
      if (orgId) await db.growthClub.deleteMany({ where: { organizationId: orgId } })
      if (orgId) await db.organizationMembership.deleteMany({ where: { organizationId: orgId } })
      if (adminId) await db.user.deleteMany({ where: { id: adminId } })
      if (orgId) await db.organization.deleteMany({ where: { id: orgId } })
    } finally {
      vi.unstubAllEnvs()
      if (backupDir) await rm(backupDir, { recursive: true, force: true })
    }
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
    const snapshot = (body.files as string[]).find((file) => file.startsWith(join(backupDir!, `backup-${orgId}-`)))
    expect(snapshot).toBeDefined()
    expect((await stat(snapshot!)).mode & 0o777).toBe(0o600)
    expect((await readdir(backupDir!)).some((file) => file.endsWith('.tmp'))).toBe(false)
    delete process.env.CRON_SECRET
  })

  it('ورودی JSON بدون ساختار بازیابی را رد می‌کند', async () => {
    const { POST } = await import('../app/api/attendance/backup/route')
    const request = new Request('http://localhost/api/attendance/backup', { method: 'POST', body: 'null' })
    expect((await POST(request)).status).toBe(400)
  })
})
