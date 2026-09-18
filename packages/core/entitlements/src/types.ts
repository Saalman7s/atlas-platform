export type PlanModelMode = 'matrix' | 'levels'

export type PlanModel<Cap extends string = string> = {
  mode: PlanModelMode
  roles: readonly string[]
  /** In `levels` mode, the order of this array IS the chain order (lowest → highest). */
  plans: readonly { key: string; label: string }[]
  capabilities: readonly { key: Cap; label: string }[]
  /**
   * matrix → key is `${roleKey}:${planKey}`
   * levels → key is `${planKey}` (the capabilities this level *adds* on top of the
   *          previous ones in `plans` order — resolveCapabilities accumulates them)
   */
  grants: Readonly<Record<string, readonly Cap[]>>
  /** Roles that get nothing from the plan at all — only `customGrants` (e.g. STAFF). */
  grantOnlyRoles?: readonly string[]
}

export type ResolveInput = {
  roleKey: string
  planKey: string
  customGrants?: readonly string[]
}
