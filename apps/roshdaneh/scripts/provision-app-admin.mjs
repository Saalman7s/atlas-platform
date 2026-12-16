// Trusted offline operator only. Never authorize a request based on the phone number.
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient as Social } from '@prisma/roshdaneh-client'
import { PrismaClient as Foundation } from '@prisma/bonyad-roshd-client'

const { ROSHDANEH_ADMIN_PHONE: phone, ROSHDANEH_ADMIN_USER_ID: id, ROSHDANEH_ADMIN_ORG_ID: organizationId,
  ROSHDANEH_DATABASE_URL: socialURL, BONYAD_ROSHD_DATABASE_URL: foundationURL } = process.env
const apply = process.argv[2] === '--apply'
if (!/^09\d{9}$/.test(phone || '') || !id?.trim() || !organizationId?.trim() || !socialURL || !foundationURL ||
    process.argv.length !== (apply ? 3 : 2)) throw new Error('Invalid offline provisioning configuration')

const social = new Social({ adapter: new PrismaPg({ connectionString: socialURL }) })
const foundation = new Foundation({ adapter: new PrismaPg({ connectionString: foundationURL }) })
const audit = { actorId: 'offline-operator', targetId: id, scopeId: organizationId, action: 'APP_ADMIN_PROVISION' }
const serial = { isolationLevel: 'Serializable' }

async function account(tx) {
  return tx.user.findFirstOrThrow({
    where: { id, organizationId, phone, isActive: true, accountStatus: 'active', approvalStatus: 'approved' },
    select: { role: true, isSuperuser: true },
  })
}

async function membership(tx) {
  await tx.registrationApplication.findFirstOrThrow({
    where: { userId: id, organizationId, user: { phone, isActive: true }, organization: { active: true }, status: 'APPROVED',
      reviewedById: { not: id, notIn: [''] }, reviewedAt: { lte: new Date() },
      identityDocumentMime: { in: ['image/jpeg', 'image/png', 'image/webp'] },
      OR: [{ identityDocumentFileId: { not: null } }, { identityDocument: { not: new Uint8Array() } }] },
    select: { id: true },
  })
  return tx.organizationMembership.findFirstOrThrow({
    where: { organizationId, userId: id, active: true }, select: { id: true, role: true },
  })
}

try {
  await account(social)
  await foundation.$transaction(async tx => {
    await membership(tx)
    if (!apply) return
    const owner = await tx.user.findUniqueOrThrow({ where: { id }, select: { role: true } })
    if (owner.role === 'SUPER_ADMIN') return
    await tx.user.update({ where: { id }, data: { role: 'SUPER_ADMIN' } })
    await tx.governanceAudit.create({ data: { ...audit, details: { previousRole: owner.role, role: 'SUPER_ADMIN' } } })
  }, serial)
  if (apply) await social.$transaction(async tx => {
    const user = await account(tx)
    await membership(foundation)
    await foundation.user.findFirstOrThrow({ where: { id, role: 'SUPER_ADMIN' }, select: { id: true } })
    if (user.isSuperuser) return
    await tx.user.update({ where: { id }, data: { role: 'admin', isSuperuser: true } })
    await tx.governanceAudit.create({ data: { ...audit, details: { previousRole: user.role, role: 'admin', isSuperuser: true } } })
  }, serial)
  console.log(apply ? 'Admin roles confirmed' : 'Eligible. Dry run only.')
} catch {
  console.error('Provisioning stopped. Verify both role records and audit logs before retrying.')
  process.exitCode = 1
} finally {
  await Promise.all([social.$disconnect(), foundation.$disconnect()])
}
