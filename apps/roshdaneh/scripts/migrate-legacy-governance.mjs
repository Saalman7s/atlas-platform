// Legacy role migration is dry-run by default. It never removes or changes legacy roles.
import { writeFile } from 'node:fs/promises'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bonyad-roshd-client'

const apply = process.argv.includes('--apply')
const rollbackIndex = process.argv.indexOf('--rollback')
const rollbackFile = rollbackIndex >= 0 ? process.argv[rollbackIndex + 1] : null
const reportIndex = process.argv.indexOf('--report')
const reportFile = reportIndex >= 0 ? process.argv[reportIndex + 1] : null
const url = process.env.BONYAD_ROSHD_DATABASE_URL
const expiry = process.env.LEGACY_GOVERNANCE_EXPIRES_AT
if (!url) throw new Error('BONYAD_ROSHD_DATABASE_URL is required')
if (apply && !expiry) throw new Error('LEGACY_GOVERNANCE_EXPIRES_AT is required for --apply')
if (apply && (!Number.isFinite(Date.parse(expiry)) || Date.parse(expiry) <= Date.now())) throw new Error('LEGACY_GOVERNANCE_EXPIRES_AT must be a future ISO timestamp')

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) })
const rules = [
  ['view', 'organization'], ['manage', 'organization'], ['audit', 'organization'],
  ['view', 'club'], ['manage', 'club'], ['view', 'subdivision'], ['manage', 'subdivision'],
  ['view', 'attendance'], ['export', 'attendance'], ['manage', 'attendance'],
  ['view', 'registration-review'], ['approve', 'registration-review'], ['reject', 'registration-review'],
  ['manage', 'payment'], ['inspect', 'payment'], ['approve', 'payment'],
  ['manage', 'messaging'], ['view', 'file-storage'],
].map(([action, resource]) => ({ action, resource, effect: 'ALLOW', delegable: false }))

async function findCandidates() {
  return db.organizationMembership.findMany({
    where: { active: true, role: { in: ['ADMIN', 'SUPER_ADMIN'] }, organization: { active: true }, user: { isActive: true } },
    select: { organizationId: true, userId: true, role: true, organization: { select: { name: true } }, user: { select: { name: true } } },
  })
}

async function runMigration() {
  const candidates = await findCandidates()
  const actions = []
  for (const candidate of candidates) {
    const existing = await db.governanceAssignment.findFirst({
      where: { organizationId: candidate.organizationId, userId: candidate.userId, revokedAt: null, role: { is: { name: `Legacy ${candidate.role} compatibility`, retiredAt: null } } },
      select: { id: true },
    })
    if (existing) continue
    actions.push({ organizationId: candidate.organizationId, organizationName: candidate.organization.name, userId: candidate.userId, userName: candidate.user.name, legacyRole: candidate.role })
  }
  const report = { version: 1, mode: apply ? 'apply' : 'dry-run', expiresAt: expiry ?? null, createdAt: new Date().toISOString(), actions: [] }
  if (!apply) {
    report.actions = actions
    if (reportFile) await writeFile(reportFile, JSON.stringify(report, null, 2) + '\n')
    console.log(JSON.stringify({ mode: 'dry-run', candidates: actions.length, suggestedExpiry: new Date(Date.now() + 90 * 86400000).toISOString(), report: reportFile ?? null }, null, 2))
    return
  }
  await db.$transaction(async (tx) => {
    for (const item of actions) {
      const roleName = `Legacy ${item.legacyRole} compatibility`
      const role = await tx.governanceRole.upsert({
        where: { organizationId_id: { organizationId: item.organizationId, id: `legacy-${item.organizationId}-${item.legacyRole.toLowerCase()}` } },
        update: { retiredAt: null },
        create: { id: `legacy-${item.organizationId}-${item.legacyRole.toLowerCase()}`, organizationId: item.organizationId, name: roleName, rules: { create: rules } },
      })
      const assignment = await tx.governanceAssignment.create({ data: {
        organizationId: item.organizationId, userId: item.userId, roleId: role.id, assignedById: 'legacy-migration', startsAt: new Date(), expiresAt: new Date(expiry),
      }, select: { id: true } })
      await tx.governanceAudit.create({ data: { actorId: 'legacy-migration', targetId: item.userId, scopeId: item.organizationId, action: 'LEGACY_ROLE_MIGRATE', details: { assignmentId: assignment.id, roleId: role.id, legacyRole: item.legacyRole, expiresAt: expiry } } })
      report.actions.push({ ...item, assignmentId: assignment.id, roleId: role.id })
    }
  }, { isolationLevel: 'Serializable' })
  if (reportFile) await writeFile(reportFile, JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ mode: 'apply', migrated: report.actions.length, report: reportFile ?? null }, null, 2))
}

async function rollback() {
  if (!rollbackFile) throw new Error('rollback report path is required')
  const report = JSON.parse(await (await import('node:fs/promises')).readFile(rollbackFile, 'utf8'))
  if (!apply) { console.log(JSON.stringify({ mode: 'rollback-dry-run', assignments: report.actions?.length ?? 0 }, null, 2)); return }
  await db.$transaction(async (tx) => {
    for (const item of report.actions ?? []) {
      if (item.assignmentId) await tx.governanceAssignment.updateMany({ where: { id: item.assignmentId, revokedAt: null }, data: { revokedAt: new Date(), revokedById: 'legacy-migration-rollback' } })
      if (item.roleId) await tx.governanceRole.updateMany({ where: { id: item.roleId, retiredAt: null }, data: { retiredAt: new Date() } })
      await tx.governanceAudit.create({ data: { actorId: 'legacy-migration-rollback', targetId: item.userId, scopeId: item.organizationId, action: 'LEGACY_ROLE_ROLLBACK', details: { assignmentId: item.assignmentId ?? null, roleId: item.roleId ?? null } } })
    }
  }, { isolationLevel: 'Serializable' })
  console.log(JSON.stringify({ mode: 'rollback', revoked: report.actions?.length ?? 0 }, null, 2))
}

try { if (rollbackFile) await rollback(); else await runMigration() } finally { await db.$disconnect() }
