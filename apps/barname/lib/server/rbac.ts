// Source: apps/etebar/lib/rbac.ts (2-line re-export) — the only reusable surface `@atlas/auth`
// exposes for role permissions. Its `Permission`/`AtlasRole` are etebar's own fixed vocabulary
// (`personnel:*`, `credits:*`, …), so they are kept here only for structural parity; nothing in
// barname calls them with barname's `Role`. Actual barname authorization is the `can()` table
// below, built straight off `DECISIONS.md` §ت۹'s boundary column.
export type { Permission } from '@atlas/auth'
export { getUserPermissions, hasPermission, requirePermission } from '@atlas/auth'

import type { Role } from '@prisma/barname-client'

export type BarnameAction =
  | 'waybill:view-other-cities'
  | 'waybill:edit-details'
  | 'waybill:edit-closed'
  | 'delivery:register'
  | 'discrepancy:report'
  | 'admin:manage'

/**
 * §ت۹ boundaries, as grants:
 * - `SYSTEM_ADMIN` gets everything (`'*'`).
 * - `HQ_EXPERT` can edit waybill details but never a `CLOSED` one — `waybill:edit-closed` is
 *   granted to no role here but `SYSTEM_ADMIN`.
 * - `ISSUER` lacks `waybill:view-other-cities`: the query helper that lists waybills must still
 *   pair this with its own-city filter (`tenant.ts`'s `scoped()`), this table only says whether
 *   *other* cities are visible at all.
 * - `CITY_AGENT` lacks `waybill:edit-details`: it may register a delivery or a discrepancy, not
 *   touch amount or waybill fields.
 */
const GRANTS: Record<Role, readonly BarnameAction[] | '*'> = {
  SYSTEM_ADMIN: '*',
  HQ_EXPERT: ['waybill:view-other-cities', 'waybill:edit-details'],
  ISSUER: [],
  CITY_AGENT: ['delivery:register', 'discrepancy:report'],
}

export function can(role: Role, action: BarnameAction): boolean {
  const grants = GRANTS[role]
  if (grants === '*') return true
  return grants.includes(action)
}
