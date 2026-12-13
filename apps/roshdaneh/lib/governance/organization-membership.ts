import { db, type Prisma, type Role } from '@/bonyad/lib/db'
import { auditFoundation, beginFoundationChange, isOrganizationAdministrator, requireAlternateAdministrator, requireVerifiedTarget } from './foundation-admin'
import { GovernanceError } from './errors'

type Assignment = Pick<Prisma.OrganizationMembershipUncheckedCreateInput, 'hostingModules'> & {
  role?: Role; active?: boolean; create?: boolean; remove?: boolean
}

export async function changeOrganizationMembership(input: {
  actorId: string; organizationId: string; targetId: string; password: unknown; assignment: Assignment
}) {
  const { actorId, organizationId, targetId, password, assignment } = input
  if (actorId === targetId) throw new GovernanceError('SELF_ACTION')
  const verify = await beginFoundationChange(actorId, organizationId, password)
  return db.$transaction(async (tx) => {
    const actor = await verify(tx)
    const current = await tx.organizationMembership.findUnique({
      where: { userId_organizationId: { userId: targetId, organizationId } },
    })
    if (!current && !assignment.create) return null
    const role = assignment.role ?? current?.role ?? 'OPERATOR'
    const active = assignment.active ?? current?.active ?? true
    if (!assignment.remove && active && isOrganizationAdministrator(role)) await requireVerifiedTarget(tx, targetId)
    if (current?.active && isOrganizationAdministrator(current.role) && (assignment.remove || !active || !isOrganizationAdministrator(role))) {
      await requireAlternateAdministrator(tx, organizationId, targetId)
    }
    const fields = { role, active, hostingModules: assignment.hostingModules }
    const membership = assignment.remove && current ? await tx.organizationMembership.delete({ where: { id: current.id } })
      : current ? await tx.organizationMembership.update({ where: { id: current.id }, data: fields })
      : await tx.organizationMembership.create({ data: { organizationId, userId: targetId, ...fields } })
    await auditFoundation(tx, actor, targetId, assignment.remove ? 'ORGANIZATION_MEMBERSHIP_REMOVE' : 'ORGANIZATION_MEMBERSHIP_SET', {
      previous: current ? { role: current.role, active: current.active, modules: current.hostingModules } : null,
      next: assignment.remove ? null : { role: membership.role, active: membership.active, modules: membership.hostingModules },
    })
    return membership
  }, { isolationLevel: 'Serializable' })
}
