export type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'reject' | 'inspect' | 'export' | 'manage' | 'assign' | 'grant' | 'revoke' | 'delegate' | 'audit'
export type Resource = 'organization' | 'club-directory' | 'club' | 'subdivision' | 'subdivision-roster' | 'club-membership'
  | 'club-member-role' | 'club-owner-role' | 'attendance-list' | 'attendance' | 'attendance-excuse' | 'attendance-audit'
  | 'attendance-job' | 'attendance-retention' | 'attendance-backup' | 'attendance-notification' | 'registration-document'
  | 'guardian-attendance' | 'guardian-summary' | 'guardian-schedule' | 'guardian-report'
  | 'guardian-announcement' | 'guardian-notification' | 'guardian-links' | 'personal-attendance' | 'profile' | 'report' | 'program' | 'social-club' | 'social-club-roster'
  | 'registration-review' | 'payment' | 'financial-management' | 'file-storage' | 'messaging' | 'organization-privilege' | 'social-administration' | 'notification-delivery' | 'personal-activity' | 'activity-catalog' | 'club-activity'

export type ScopeSegment = {
  kind: 'organization' | 'club' | 'department' | 'team' | 'group' | 'member' | 'attendance-list' | 'report' | 'program' | 'social-club' | 'subdivision'
  id: string
}

// Resource paths are resolved from stored relationships by server adapters.
// The empty path is the platform. Declaring a role alone grants no permission.
export type Scope = readonly ScopeSegment[]
export type Permission = { action: Action; resource: Resource }
export type Grant = Permission & {
  scope: Scope
  effect: 'allow' | 'deny'
  startsAt?: Date
  expiresAt?: Date | null
  revokedAt?: Date | null
}
export type Actor = { id: string; grants: readonly Grant[] }
export type Decision = { allowed: true; scope: Scope } | { allowed: false }

export const platformScope: Scope = []
export const organizationScope = (id: string): Scope => [{ kind: 'organization', id }]
export const clubScope = (organizationId: string, id: string): Scope => [...organizationScope(organizationId), { kind: 'club', id }]
export const attendanceListScope = (organizationId: string, id: string): Scope => [...organizationScope(organizationId), { kind: 'attendance-list', id }]
export const memberScope = (userId: string): Scope => [{ kind: 'member', id: userId }]
export const organizationMemberScope = (organizationId: string, userId: string): Scope => [...organizationScope(organizationId), ...memberScope(userId)]
export const socialClubScope = (id: string): Scope => [{ kind: 'social-club', id }]

function contains(parent: Scope, child: Scope): boolean {
  return parent.length <= child.length && parent.every(({ id, kind }, index) => id === child[index].id && kind === child[index].kind)
}

function validScope(scope: Scope): boolean {
  return scope.every(({ id }) => typeof id === 'string' && id.trim().length > 0)
}

function isEffective(grant: Grant, at: number): boolean {
  const startsAt = grant.startsAt?.getTime() ?? -Infinity
  const expiresAt = grant.expiresAt?.getTime() ?? Infinity
  const revokedAt = grant.revokedAt?.getTime() ?? Infinity
  return startsAt <= at && at < expiresAt && at < revokedAt
}

export function policyFor(actor: Actor, permission: Permission, now: Date = new Date()) {
  const at = now.getTime()
  const grants = actor.id && Number.isFinite(at) ? actor.grants.filter((grant) => (
    grant.action === permission.action && grant.resource === permission.resource && validScope(grant.scope) && isEffective(grant, at)
  )) : []

  function decide(scope: Scope): Decision {
    if (!validScope(scope)) return { allowed: false }
    let best: Grant | undefined
    for (const grant of grants) {
      if (!contains(grant.scope, scope)) continue
      if (grant.effect === 'deny') return { allowed: false }
      if (grant.effect === 'allow' && (!best || grant.scope.length > best.scope.length)) best = grant
    }
    return best ? { allowed: true, scope: best.scope } : { allowed: false }
  }

  return { grants, decide }
}

export function authorize(actor: Actor, permission: Permission, scope: Scope, context: { now?: Date; subjectId?: string } = {}): Decision {
  if (permission.action === 'approve' && (!context.subjectId || context.subjectId === actor.id)) return { allowed: false }
  return policyFor(actor, permission, context.now).decide(scope)
}

// Intersect the proposed interval and subtree with the actor's current grant.
// Any deny inside the proposed subtree makes that delegation unsafe.
export function canDelegate(actor: Actor, proposed: Grant, now: Date = new Date()): boolean {
  if (proposed.effect !== 'allow' || proposed.revokedAt || !validScope(proposed.scope)) return false
  const at = now.getTime()
  const start = proposed.startsAt?.getTime() ?? at
  const end = proposed.expiresAt?.getTime() ?? Infinity
  if (!Number.isFinite(at) || !(at <= start && start < end)) return false
  const delegation = { action: 'delegate', resource: proposed.resource } as const
  return [proposed, delegation].every((permission) => {
    const policy = policyFor(actor, permission, now)
    if (!policy.decide(proposed.scope).allowed) return false
    if (actor.grants.some((grant) => grant.effect === 'deny' && grant.action === permission.action && grant.resource === permission.resource
      && (contains(grant.scope, proposed.scope) || contains(proposed.scope, grant.scope))
      && (grant.startsAt?.getTime() ?? -Infinity) < end && Math.min(grant.expiresAt?.getTime() ?? Infinity, grant.revokedAt?.getTime() ?? Infinity) > start)) return false
    return policy.grants.some((grant) => grant.effect === 'allow' && contains(grant.scope, proposed.scope)
      && end <= Math.min(grant.expiresAt?.getTime() ?? Infinity, grant.revokedAt?.getTime() ?? Infinity))
  })
}

export function allow(scope: Scope, permissions: readonly Permission[]): Grant[] {
  return permissions.map((permission) => ({ ...permission, scope, effect: 'allow' }))
}
