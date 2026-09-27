/**
 * @atlas/workspace — domain types.
 *
 * No I/O, no Prisma/Next dependency. Every axis that varies between apps (role set,
 * capability resolution, data access, active-workspace storage) is a type parameter
 * or an injected function/interface — never a hardcoded union or a `switch` on a
 * workspace "type" string. See README.md for why.
 */

export type WorkspaceId = string
export type UserId = string

/**
 * The minimum shape the active-workspace-selection rule and the capability guard
 * need. Apps extend this with whatever else their `Workspace` carries (plan,
 * subscription, unit, …) — this package never sees those extra fields.
 */
export interface WorkspaceLike {
  id: WorkspaceId
  ownerId: UserId
}

/**
 * A user's membership in one workspace — role is parametric: shaback has 3 flat
 * roles, smart-org has 5 roles + 12 units + `PermissionGrant`. This package only
 * ever treats `Role` as an opaque string union supplied by the consuming app.
 */
export interface WorkspaceMembership<Role extends string = string> {
  workspaceId: WorkspaceId
  userId: UserId
  role: Role
}

/**
 * Capability resolution is an injected function of the workspace, not a `switch`
 * on a hardcoded workspace-type enum (PLAN §9-3, axis 2). The app decides what a
 * capability set is derived from — role, plan, custom grants (e.g. by composing
 * `@atlas/entitlements`), unit, or any combination — this package only consumes
 * the resulting set.
 */
export type CapabilitiesOf<W extends WorkspaceLike, Cap extends string> = (
  workspace: W,
) => ReadonlySet<Cap> | readonly Cap[]

/**
 * The only boundary with data (PLAN §9-3, axis 3 / FEATURE_PACKAGES.md §2). Every
 * signature is written in this package's own types, never a backend's — the app's
 * adapter implementation maps to/from its real API or ORM client.
 */
export interface WorkspaceAdapter<W extends WorkspaceLike, Role extends string = string> {
  /** Every workspace the current user is a member of. */
  listWorkspaces(): Promise<readonly W[]> | readonly W[]
  /** `null` when there is no authenticated user (e.g. during SSR before hydration). */
  getCurrentUserId(): Promise<UserId | null> | UserId | null
  /** The current user's role in the given workspace, or `null` if not a member. */
  getMembershipRole(workspaceId: WorkspaceId): Promise<Role | null> | Role | null
}

/**
 * Active-workspace persistence strategy is injected, not switched on inside this
 * package (PLAN §9-3, axis 4). `'local'` has a ready-made implementation here
 * (plain browser `localStorage`, no framework dependency); `'cookie'` needs
 * server-side specifics (e.g. Next's `cookies()`) that only the app can supply —
 * this package only declares the interface for it.
 */
export type ActiveWorkspaceStorageKind = 'local' | 'cookie'

export interface ActiveWorkspaceStorage {
  read(): WorkspaceId | null
  write(id: WorkspaceId | null): void
}
