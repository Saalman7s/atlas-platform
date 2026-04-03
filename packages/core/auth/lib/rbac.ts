import { AtlasRole } from "./types"

export type Permission =
  | "dashboard:view"
  | "personnel:view" | "personnel:create" | "personnel:edit" | "personnel:delete"
  | "credits:view" | "credits:create" | "credits:approve" | "credits:reject"
  | "installments:view" | "installments:manage"
  | "suppliers:view" | "suppliers:create" | "suppliers:edit"
  | "organizations:view" | "organizations:create" | "organizations:edit"
  | "contracts:view" | "contracts:manage"
  | "reports:view" | "reports:export"
  | "expenses:view" | "expenses:manage"
  | "ads:view" | "ads:manage"
  | "users:view" | "users:create" | "users:edit" | "users:delete"
  | "settings:manage"

const ALL_PERMISSIONS: Permission[] = [
  "dashboard:view",
  "personnel:view", "personnel:create", "personnel:edit", "personnel:delete",
  "credits:view", "credits:create", "credits:approve", "credits:reject",
  "installments:view", "installments:manage",
  "suppliers:view", "suppliers:create", "suppliers:edit",
  "organizations:view", "organizations:create", "organizations:edit",
  "contracts:view", "contracts:manage",
  "reports:view", "reports:export",
  "expenses:view", "expenses:manage",
  "ads:view", "ads:manage",
  "users:view", "users:create", "users:edit", "users:delete",
  "settings:manage",
]

const ROLE_PERMISSIONS: Record<AtlasRole, Permission[] | ["*"]> = {
  SUPER_ADMIN: ["*"],
  ADMIN: [
    "dashboard:view",
    "personnel:view", "personnel:create", "personnel:edit", "personnel:delete",
    "credits:view", "credits:create", "credits:approve", "credits:reject",
    "installments:view", "installments:manage",
    "suppliers:view", "suppliers:create", "suppliers:edit",
    "organizations:view",
    "contracts:view", "contracts:manage",
    "reports:view", "reports:export",
    "expenses:view", "expenses:manage",
    "users:view", "users:create", "users:edit",
    "ads:view",
  ],
  OPERATOR: [
    "dashboard:view",
    "personnel:view", "personnel:create", "personnel:edit",
    "credits:view", "credits:create",
    "installments:view",
    "suppliers:view",
    "reports:view",
  ],
  SUPPLIER: [
    "dashboard:view",
    "credits:view",
    "ads:view", "ads:manage",
  ],
  ORGANIZATION_ADMIN: [
    "dashboard:view",
    "personnel:view", "personnel:create", "personnel:edit",
    "credits:view", "credits:create", "credits:approve",
    "installments:view",
    "reports:view",
  ],
  PERSONNEL: [
    "dashboard:view",
    "credits:view",
    "installments:view",
  ],
}

export function getUserPermissions(role: AtlasRole): Permission[] {
  const perms = ROLE_PERMISSIONS[role]
  if (perms[0] === "*") return ALL_PERMISSIONS
  return perms as Permission[]
}

export function hasPermission(role: AtlasRole, permission: Permission): boolean {
  const perms = ROLE_PERMISSIONS[role]
  if (perms[0] === "*") return true
  return (perms as Permission[]).includes(permission)
}

export function requirePermission(role: AtlasRole, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error("FORBIDDEN")
  }
}
