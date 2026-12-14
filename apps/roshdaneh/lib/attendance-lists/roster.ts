import { type AttendanceListRule, type AttendanceListSource, type Prisma } from '@/bonyad/lib/db'
import { GovernanceError } from '@/lib/governance/errors'

const eligible = (organizationId: string) => ({ isActive: true, memberships: { some: { organizationId, active: true } } })
const userSelect = { id: true, name: true } as const

export async function rosterSource(tx: Prisma.TransactionClient, organizationId: string, type: AttendanceListSource, id: string) {
  const source = type === 'USER' ? await tx.user.findFirst({ where: { id, ...eligible(organizationId) }, select: { name: true } })
    : type === 'CLUB' ? await tx.growthClub.findFirst({ where: { id, organizationId }, select: { name: true } })
      : await tx.growthClubSubdivision.findFirst({ where: { id, club: { organizationId } }, select: { name: true } })
  if (!source) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
  return source
}

async function currentGroupMembers(tx: Prisma.TransactionClient, organizationId: string, clubs: string[], groups: string[]) {
  const [members, placements] = await Promise.all([
    clubs.length ? tx.growthClubMember.findMany({ where: { clubId: { in: clubs }, club: { organizationId }, status: 'ACTIVE', user: eligible(organizationId) }, select: { clubId: true, userId: true } }) : [],
    groups.length ? tx.growthClubSubdivisionMember.findMany({
      where: { subdivisionId: { in: groups }, subdivision: { club: { organizationId } }, membership: { status: 'ACTIVE', user: eligible(organizationId) } },
      select: { subdivisionId: true, membership: { select: { userId: true } } },
    }) : [],
  ])
  return {
    clubs: Map.groupBy(members, ({ clubId }) => clubId),
    groups: Map.groupBy(placements, ({ subdivisionId }) => subdivisionId),
  }
}

export async function snapshotRule(tx: Prisma.TransactionClient, organizationId: string, type: AttendanceListSource, id: string) {
  if (type === 'USER') return [id]
  const members = await currentGroupMembers(tx, organizationId, type === 'CLUB' ? [id] : [], type === 'GROUP' ? [id] : [])
  return type === 'CLUB' ? (members.clubs.get(id) ?? []).map(({ userId }) => userId)
    : (members.groups.get(id) ?? []).map(({ membership }) => membership.userId)
}

export async function currentRoster(tx: Prisma.TransactionClient, organizationId: string, rules: readonly AttendanceListRule[]) {
  const dynamicIds = (type: 'CLUB' | 'GROUP') => [...new Set(rules.flatMap((rule) => rule.mode === 'DYNAMIC' && rule.sourceType === type ? [rule.sourceId] : []))]
  const membership = await currentGroupMembers(tx, organizationId, dynamicIds('CLUB'), dynamicIds('GROUP'))
  const included = new Set<string>()
  const excluded = new Set<string>()
  for (const rule of rules) {
    const userIds = rule.mode === 'STATIC' ? rule.snapshotUserIds
      : rule.sourceType === 'CLUB' ? (membership.clubs.get(rule.sourceId) ?? []).map(({ userId }) => userId)
        : (membership.groups.get(rule.sourceId) ?? []).map(({ membership }) => membership.userId)
    const effect = rule.effect === 'INCLUDE' ? included : excluded
    for (const id of userIds) effect.add(id)
  }
  const selected = [...included].filter((id) => !excluded.has(id))
  if (!selected.length) return []
  return tx.user.findMany({ where: { id: { in: selected }, ...eligible(organizationId) }, select: userSelect, orderBy: [{ name: 'asc' }, { id: 'asc' }] })
}

export async function searchListSources(tx: Prisma.TransactionClient, organizationId: string, q: string) {
  const text = { contains: q, mode: 'insensitive' as const }
  const [users, clubs, groups] = await Promise.all([
    tx.user.findMany({ where: { ...eligible(organizationId), OR: [{ name: text }, { phone: { equals: q } }, { email: { equals: q, mode: 'insensitive' } }] }, select: userSelect, take: 12, orderBy: [{ name: 'asc' }, { id: 'asc' }] }),
    tx.growthClub.findMany({ where: { organizationId, name: text }, select: { id: true, name: true }, take: 12, orderBy: [{ name: 'asc' }, { id: 'asc' }] }),
    tx.growthClubSubdivision.findMany({ where: { club: { organizationId }, name: text }, select: { id: true, name: true, clubId: true, club: { select: { name: true } } }, take: 12, orderBy: [{ name: 'asc' }, { id: 'asc' }] }),
  ])
  return [
    ...users.map((user) => ({ ...user, type: 'USER' as const })),
    ...clubs.map((club) => ({ ...club, type: 'CLUB' as const })),
    ...groups.map(({ id, name, club, clubId }) => ({ id, name, clubId, club: club.name, type: 'GROUP' as const })),
  ]
}

export async function eligibleSupervisor(tx: Prisma.TransactionClient, organizationId: string, contact: string) {
  if (!contact) return null
  return tx.user.findFirst({ where: { ...eligible(organizationId), OR: [{ id: contact }, { phone: contact }, { email: { equals: contact, mode: 'insensitive' } }] }, select: userSelect })
}
