// Central permission helpers for Roshdaneh+ club and attendance management.
// Roles (organization level): SUPER_ADMIN > ADMIN > MANAGER/OWNER (club) > MEMBER.
// Club-level roles: OWNER > MANAGER > MEMBER.

export type OrgRole = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'MEMBER' | 'PERSONNEL'
export type ClubRole = 'OWNER' | 'MANAGER' | 'MEMBER'

export function isOrgAdmin(role: string | null | undefined): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN'
}

export function canManageClubMembers(orgRole: string | null | undefined, clubRole: ClubRole | null | undefined): boolean {
  if (isOrgAdmin(orgRole ?? '')) return true
  return clubRole === 'OWNER' || clubRole === 'MANAGER'
}

export function canEditClubSettings(orgRole: string | null | undefined, clubRole: ClubRole | null | undefined): boolean {
  if (isOrgAdmin(orgRole ?? '')) return true
  return clubRole === 'OWNER'
}

export function canViewOrgAudit(orgRole: string | null | undefined): boolean {
  return isOrgAdmin(orgRole ?? '')
}

export function canViewClubAudit(orgRole: string | null | undefined, clubRole: ClubRole | null | undefined): boolean {
  if (isOrgAdmin(orgRole ?? '')) return true
  return clubRole === 'OWNER' || clubRole === 'MANAGER'
}
