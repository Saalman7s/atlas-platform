import type { CapabilitiesOf, WorkspaceLike } from './types'

/**
 * Role guard — the allowed-roles set is a parameter, never a hardcoded enum
 * comparison (PLAN §9-3, axis 1). Returns `false` for a missing/`null` role
 * instead of throwing, so callers can guard unauthenticated/not-a-member states
 * without a separate null check.
 */
export function hasRole<Role extends string>(
  role: Role | null | undefined,
  allowedRoles: readonly Role[],
): boolean {
  if (!role) return false
  return allowedRoles.includes(role)
}

/**
 * Capability guard — resolves the workspace's capability set via the injected
 * `capabilitiesOf` (PLAN §9-3, axis 2), never a `switch` on a workspace-type
 * string. Returns `false` for a missing/`null` workspace instead of throwing.
 */
export function hasWorkspaceCapability<W extends WorkspaceLike, Cap extends string>(
  workspace: W | null | undefined,
  requiredCapability: Cap,
  capabilitiesOf: CapabilitiesOf<W, Cap>,
): boolean {
  if (!workspace) return false
  const capabilities = capabilitiesOf(workspace)
  if (Array.isArray(capabilities)) return capabilities.includes(requiredCapability)
  return (capabilities as ReadonlySet<Cap>).has(requiredCapability)
}
