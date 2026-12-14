import { guardianAccess, type GuardianAccess } from '@/lib/governance/guardian'

export function guardianDeliveryGroups(links: GuardianAccess[]) {
  const groups = new Map<string, string[]>()
  for (const { id, guardianId } of links) {
    const group = groups.get(guardianId)
    if (group) group.push(id)
    else groups.set(guardianId, [id])
  }
  return groups
}

export async function parentsOfAbsentMembers(organizationId: string, childIds: string[]) {
  if (!childIds.length) return new Map<string, string[]>()
  const { links } = await guardianAccess({ organizationId, childIds, notification: 'ATTENDANCE' })
  return guardianDeliveryGroups(links)
}
