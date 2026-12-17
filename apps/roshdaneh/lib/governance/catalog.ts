import type { Action, Resource, ScopeSegment } from './policy'

export type CatalogEntry = {
  resource: Resource
  module: string
  actions: readonly Action[]
  scopeKinds: readonly ScopeSegment['kind'][]
  sensitive: boolean
  requiresLevelTwo: boolean
}

const organization = ['organization'] as const
const organizationClub = ['organization', 'club', 'subdivision'] as const
const userScoped = ['organization', 'member'] as const
const resourceScoped = ['organization', 'club', 'subdivision', 'group', 'team', 'attendance-list', 'report', 'program'] as const

export const permissionCatalog: readonly CatalogEntry[] = [
  { resource: 'organization', module: 'سازمان', actions: ['view', 'edit', 'manage', 'audit'], scopeKinds: organization, sensitive: true, requiresLevelTwo: true },
  { resource: 'club-directory', module: 'باشگاه‌ها', actions: ['view', 'export'], scopeKinds: organizationClub, sensitive: false, requiresLevelTwo: false },
  { resource: 'club', module: 'باشگاه‌ها', actions: ['view', 'create', 'edit', 'delete', 'manage'], scopeKinds: organizationClub, sensitive: false, requiresLevelTwo: true },
  { resource: 'subdivision', module: 'زیرگروه‌ها', actions: ['view', 'create', 'edit', 'delete', 'manage'], scopeKinds: organizationClub, sensitive: false, requiresLevelTwo: true },
  { resource: 'subdivision-roster', module: 'اعضای زیرگروه', actions: ['view', 'edit', 'assign'], scopeKinds: organizationClub, sensitive: true, requiresLevelTwo: true },
  { resource: 'club-membership', module: 'عضویت باشگاه', actions: ['view', 'create', 'edit', 'delete', 'manage'], scopeKinds: organizationClub, sensitive: true, requiresLevelTwo: true },
  { resource: 'club-member-role', module: 'نقش اعضا', actions: ['assign', 'revoke'], scopeKinds: organizationClub, sensitive: true, requiresLevelTwo: true },
  { resource: 'club-owner-role', module: 'مالک باشگاه', actions: ['assign', 'revoke'], scopeKinds: organizationClub, sensitive: true, requiresLevelTwo: true },
  { resource: 'attendance-list', module: 'فهرست حضور', actions: ['view', 'create', 'edit', 'delete', 'assign', 'manage', 'export'], scopeKinds: resourceScoped, sensitive: true, requiresLevelTwo: true },
  { resource: 'attendance', module: 'حضور و غیاب', actions: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export', 'manage'], scopeKinds: resourceScoped, sensitive: true, requiresLevelTwo: true },
  { resource: 'attendance-excuse', module: 'درخواست غیبت', actions: ['view', 'create', 'edit', 'approve', 'reject'], scopeKinds: organizationClub, sensitive: true, requiresLevelTwo: true },
  { resource: 'attendance-audit', module: 'ممیزی حضور', actions: ['view', 'audit', 'export', 'delete'], scopeKinds: resourceScoped, sensitive: true, requiresLevelTwo: true },
  { resource: 'attendance-job', module: 'کارهای حضور', actions: ['view', 'manage'], scopeKinds: organization, sensitive: true, requiresLevelTwo: true },
  { resource: 'attendance-retention', module: 'نگه‌داری حضور', actions: ['manage', 'delete'], scopeKinds: organization, sensitive: true, requiresLevelTwo: true },
  { resource: 'attendance-backup', module: 'پشتیبان حضور', actions: ['export', 'edit'], scopeKinds: organization, sensitive: true, requiresLevelTwo: true },
  { resource: 'attendance-notification', module: 'اعلان حضور', actions: ['view', 'manage'], scopeKinds: resourceScoped, sensitive: true, requiresLevelTwo: true },
  { resource: 'registration-document', module: 'مدارک ثبت‌نام', actions: ['view', 'export'], scopeKinds: ['organization', 'member', 'program'], sensitive: true, requiresLevelTwo: true },
  { resource: 'registration-review', module: 'بررسی ثبت‌نام', actions: ['view', 'approve', 'reject', 'inspect'], scopeKinds: ['organization', 'program', 'member'], sensitive: true, requiresLevelTwo: true },
  { resource: 'payment', module: 'پرداخت‌ها', actions: ['view', 'inspect', 'approve', 'reject', 'export', 'manage'], scopeKinds: ['organization', 'program', 'member'], sensitive: true, requiresLevelTwo: true },
  { resource: 'financial-management', module: 'مدیریت مالی', actions: ['view', 'inspect', 'approve', 'reject', 'export', 'manage', 'audit'], scopeKinds: ['organization', 'program', 'member'], sensitive: true, requiresLevelTwo: true },
  { resource: 'file-storage', module: 'ذخیره‌سازی فایل', actions: ['view', 'create', 'delete', 'export', 'manage'], scopeKinds: ['organization', 'club', 'member', 'program', 'report'], sensitive: true, requiresLevelTwo: true },
  { resource: 'messaging', module: 'پیام‌رسانی', actions: ['view', 'create', 'edit', 'delete', 'manage', 'audit'], scopeKinds: ['organization', 'club', 'group', 'member'], sensitive: true, requiresLevelTwo: false },
  { resource: 'program', module: 'برنامه‌ها و رویدادها', actions: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'manage'], scopeKinds: resourceScoped, sensitive: true, requiresLevelTwo: true },
  { resource: 'report', module: 'گزارش‌ها', actions: ['view', 'create', 'export', 'audit'], scopeKinds: resourceScoped, sensitive: true, requiresLevelTwo: true },
  { resource: 'profile', module: 'پروفایل', actions: ['view', 'edit'], scopeKinds: userScoped, sensitive: true, requiresLevelTwo: false },
  { resource: 'personal-attendance', module: 'حضور شخصی', actions: ['view', 'edit'], scopeKinds: userScoped, sensitive: true, requiresLevelTwo: false },
  { resource: 'guardian-links', module: 'پیوندهای سرپرستی', actions: ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'manage'], scopeKinds: ['organization', 'member'], sensitive: true, requiresLevelTwo: true },
  { resource: 'guardian-attendance', module: 'حضور فرزند', actions: ['view', 'export'], scopeKinds: ['organization', 'member'], sensitive: true, requiresLevelTwo: false },
  { resource: 'guardian-summary', module: 'خلاصهٔ فرزند', actions: ['view'], scopeKinds: ['organization', 'member'], sensitive: true, requiresLevelTwo: false },
  { resource: 'guardian-schedule', module: 'برنامهٔ فرزند', actions: ['view'], scopeKinds: ['organization', 'member'], sensitive: true, requiresLevelTwo: false },
  { resource: 'guardian-report', module: 'گزارش فرزند', actions: ['view', 'export'], scopeKinds: ['organization', 'member'], sensitive: true, requiresLevelTwo: false },
  { resource: 'guardian-announcement', module: 'اعلان سرپرستی', actions: ['view', 'create', 'edit'], scopeKinds: ['organization', 'member'], sensitive: true, requiresLevelTwo: false },
  { resource: 'guardian-notification', module: 'اعلان فرزند', actions: ['view'], scopeKinds: ['organization', 'member'], sensitive: true, requiresLevelTwo: false },
  { resource: 'organization-privilege', module: 'مدیریت دسترسی', actions: ['view', 'create', 'edit', 'delete', 'assign', 'grant', 'revoke', 'delegate', 'manage', 'audit'], scopeKinds: organization, sensitive: true, requiresLevelTwo: true },
  { resource: 'social-administration', module: 'مدیریت اجتماعی', actions: ['view', 'edit', 'manage', 'audit'], scopeKinds: organization, sensitive: true, requiresLevelTwo: true },
  { resource: 'notification-delivery', module: 'تحویل اعلان', actions: ['view', 'manage', 'audit'], scopeKinds: organization, sensitive: true, requiresLevelTwo: true },
  { resource: 'personal-activity', module: 'فعالیت شخصی', actions: ['view', 'create', 'edit'], scopeKinds: userScoped, sensitive: false, requiresLevelTwo: false },
  { resource: 'activity-catalog', module: 'کاتالوگ فعالیت', actions: ['view', 'create', 'edit', 'delete', 'manage'], scopeKinds: organizationClub, sensitive: false, requiresLevelTwo: true },
  { resource: 'club-activity', module: 'فعالیت باشگاه', actions: ['view', 'create', 'edit', 'delete', 'manage'], scopeKinds: organizationClub, sensitive: false, requiresLevelTwo: true },
  { resource: 'social-club', module: 'باشگاه اجتماعی', actions: ['view', 'create', 'edit', 'delete', 'manage'], scopeKinds: organizationClub, sensitive: false, requiresLevelTwo: true },
  { resource: 'social-club-roster', module: 'اعضای باشگاه اجتماعی', actions: ['view', 'edit', 'assign', 'export'], scopeKinds: organizationClub, sensitive: true, requiresLevelTwo: true },
]

const catalogByResource = new Map(permissionCatalog.map((entry) => [entry.resource, entry]))

export function catalogEntry(resource: Resource) {
  return catalogByResource.get(resource)
}

export function catalogAllows(resource: Resource, action: Action) {
  return catalogEntry(resource)?.actions.includes(action) ?? false
}
