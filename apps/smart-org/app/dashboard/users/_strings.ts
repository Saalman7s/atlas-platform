// Persian UI strings for the users feature — all strings live here, not in i18n/**/
// (i18n/** belongs to another session; see PACK.md "Not ours").

export const ROLE_LABELS: Record<string, string> = {
  OWNER: 'مالک',
  ADMIN: 'ادمین',
  MANAGER: 'مدیر',
  MEMBER: 'عضو',
  VIEWER: 'بیننده',
}

// Roles an OWNER may assign; ADMINs cannot assign OWNER
export const ASSIGNABLE_ROLES_OWNER = ['OWNER', 'ADMIN', 'MANAGER', 'MEMBER', 'VIEWER'] as const
export const ASSIGNABLE_ROLES_ADMIN = ['ADMIN', 'MANAGER', 'MEMBER', 'VIEWER'] as const

/** Convert ASCII digits to Persian digits */
export function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d])
}
