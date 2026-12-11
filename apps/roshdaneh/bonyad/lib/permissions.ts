// Central permission helpers for Roshdaneh+.

export function isOrgAdmin(role: string | null | undefined): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN'
}
