import { z } from 'zod'
import { db, type Prisma } from '@/bonyad/lib/db'
import { levelTwoUserIds } from './level-two'
import { canDelegate, clubScope, organizationScope, type Grant, type Scope } from './policy'

// Only permissions with an existing resource-level enforcement path are configurable.
export const scopedResources = {
  club: ['view'],
  subdivision: ['view', 'manage'],
  'subdivision-roster': ['view'],
  attendance: ['view', 'export'],
  report: ['view'],
  'attendance-notification': ['view'],
} as const

export const scopedRule = z.strictObject({
  resource: z.enum(['club', 'subdivision', 'subdivision-roster', 'attendance', 'report', 'attendance-notification']),
  action: z.enum(['view', 'manage', 'export']),
  effect: z.enum(['ALLOW', 'DENY']),
  delegable: z.boolean().default(false),
}).refine(({ resource, action, effect, delegable }) => (scopedResources[resource] as readonly string[]).includes(action)
  && (effect === 'ALLOW' || !delegable))

export type ScopedRule = z.infer<typeof scopedRule>
export type ScopeTarget = { clubId?: string | null; subdivisionId?: string | null }
type Subdivision = { id: string; clubId: string; parentId: string | null }

export function subdivisionScopes(organizationId: string, clubId: string, rows: ReadonlyArray<Pick<Subdivision, 'id' | 'parentId'>>) {
  const byId = new Map(rows.map((node) => [node.id, node]))
  const paths = new Map<string, Scope>()
  for (const { id } of rows) {
    const ancestors: { kind: 'subdivision'; id: string }[] = []
    const visited = new Set<string>()
    let node = byId.get(id)
    while (node && !visited.has(node.id)) {
      visited.add(node.id)
      ancestors.push({ kind: 'subdivision', id: node.id })
      if (!node.parentId) {
        paths.set(id, [...clubScope(organizationId, clubId), ...ancestors.reverse()])
        break
      }
      node = byId.get(node.parentId)
    }
  }
  return paths
}

export async function resolveScopeTargets(organizationId: string, targets: readonly ScopeTarget[], client: Prisma.TransactionClient) {
  const clubIds = [...new Set(targets.flatMap(({ clubId }) => clubId ? [clubId] : []))]
  const nestedClubIds = [...new Set(targets.flatMap(({ subdivisionId, clubId }) => subdivisionId && clubId ? [clubId] : []))]
  const [clubs, rows] = await Promise.all([
    clubIds.length ? client.growthClub.findMany({ where: { organizationId, id: { in: clubIds } }, select: { id: true } }) : [],
    nestedClubIds.length ? client.growthClubSubdivision.findMany({
      where: { clubId: { in: nestedClubIds }, club: { organizationId } }, select: { id: true, clubId: true, parentId: true },
    }) : [],
  ])
  const available = new Set(clubs.map(({ id }) => id))
  const grouped = Map.groupBy(rows, ({ clubId }) => clubId)
  const paths = new Map([...grouped].map(([clubId, nodes]) => [clubId, subdivisionScopes(organizationId, clubId, nodes)]))
  return ({ clubId, subdivisionId }: ScopeTarget): Scope | null => {
    if (!clubId) return subdivisionId ? null : organizationScope(organizationId)
    if (!available.has(clubId)) return null
    return subdivisionId ? paths.get(clubId)?.get(subdivisionId) ?? null : clubScope(organizationId, clubId)
  }
}

export function validRuleScope(rules: readonly ScopedRule[], target: ScopeTarget) {
  return !target.subdivisionId || rules.every(({ resource }) => resource === 'subdivision' || resource === 'subdivision-roster')
}

const assignmentSelect = {
  id: true, userId: true, assignedById: true, clubId: true, subdivisionId: true, delegatedFromId: true,
  startsAt: true, expiresAt: true, role: { select: { retiredAt: true, rules: { select: { action: true, resource: true, effect: true, delegable: true } } } },
} as const satisfies Prisma.GovernanceAssignmentSelect

type AssignmentRow = Prisma.GovernanceAssignmentGetPayload<{ select: typeof assignmentSelect }>

function activeRoleRows(organizationId: string, userIds: string[], at: Date): Prisma.GovernanceAssignmentWhereInput {
  return {
    organizationId, userId: { in: userIds }, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: at } }],
    role: { is: { retiredAt: null } }, user: { isActive: true, memberships: { some: { organizationId, active: true } } },
  }
}

function toGrants(row: AssignmentRow, scope: Scope, verified: boolean, sourceOnly = false): Grant[] {
  return (row.role?.rules ?? []).flatMap((rule) => {
    const parsed = scopedRule.safeParse(rule)
    if (!parsed.success || !validRuleScope([parsed.data], row) || (!verified && rule.effect === 'ALLOW')) return []
    const { action, resource, effect, delegable } = parsed.data
    if (sourceOnly && (!delegable || row.delegatedFromId)) return []
    const grant: Grant = { action, resource, scope, effect: effect === 'ALLOW' ? 'allow' : 'deny', startsAt: row.startsAt, expiresAt: row.expiresAt }
    return sourceOnly ? [grant, { ...grant, action: 'delegate' }] : [grant]
  })
}

export function permitsDelegation(subject: string, grants: readonly Grant[], requested: readonly Grant[], at: Date) {
  return requested.length > 0 && requested.every((grant) => canDelegate({ id: subject, grants }, {
    ...grant, startsAt: grant.startsAt && grant.startsAt > at ? grant.startsAt : at,
  }, at))
}

export async function getDelegationSource(client: Prisma.TransactionClient, organizationId: string, userId: string, assignmentId: string, at: Date) {
  const row = await client.governanceAssignment.findFirst({
    where: { ...activeRoleRows(organizationId, [userId], at), id: assignmentId, delegatedFromId: null }, select: assignmentSelect,
  })
  if (!row) return []
  const resolve = await resolveScopeTargets(organizationId, [row], client)
  const path = resolve(row)
  return path ? toGrants(row, path, true, true) : []
}

export async function loadScopedGrants(organizationId: string, userIds: readonly string[], client: Prisma.TransactionClient = db, at = new Date()) {
  const result = new Map<string, Grant[]>()
  if (!userIds.length) return result
  const assignments = await client.governanceAssignment.findMany({ where: activeRoleRows(organizationId, [...userIds], at), select: assignmentSelect })
  if (!assignments.length) return result

  const sourceIds = [...new Set(assignments.flatMap((row) => row.delegatedFromId ? [row.assignedById] : []))]
  const donors = sourceIds.length ? await client.governanceAssignment.findMany({
    where: { ...activeRoleRows(organizationId, sourceIds, at), delegatedFromId: null }, select: assignmentSelect,
  }) : []
  const direct = new Map([...assignments.filter((row) => !row.delegatedFromId), ...donors].map((row) => [row.id, row]))
  const [resolve, verified] = await Promise.all([
    resolveScopeTargets(organizationId, [...assignments, ...donors], client),
    levelTwoUserIds([...new Set([...assignments.map(({ userId }) => userId), ...sourceIds])], client),
  ])
  const grantsFor = (row: AssignmentRow, sourceOnly = false) => {
    const target = resolve(row)
    return target ? toGrants(row, target, verified.has(row.userId), sourceOnly) : []
  }
  const deniesByDonor = new Map<string, Grant[]>()
  for (const row of donors) {
    const grants = deniesByDonor.get(row.userId) ?? []
    grants.push(...grantsFor(row).filter(({ effect }) => effect === 'deny'))
    deniesByDonor.set(row.userId, grants)
  }
  for (const row of assignments) {
    const rules = grantsFor(row)
    if (row.delegatedFromId) {
      const parent = direct.get(row.delegatedFromId)
      if (!parent || parent.userId !== row.assignedById || !verified.has(parent.userId)
        || !permitsDelegation(parent.userId, [...grantsFor(parent, true), ...(deniesByDonor.get(parent.userId) ?? [])], rules, at)) continue
    }
    const grants = result.get(row.userId) ?? []
    grants.push(...rules)
    result.set(row.userId, grants)
  }
  return result
}
