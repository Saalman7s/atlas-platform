export type TenantId = string;

/** Platform role names are normalized by each app adapter. */
export type HostingRole =
  | 'platform-admin'
  | 'tenant-admin'
  | 'operator'
  | 'personnel'
  | 'member';

export interface TenantSummary {
  id: TenantId;
  name: string;
  slug?: string;
  active: boolean;
  logoUrl?: string;
}

export interface Membership {
  id: string;
  tenantId: TenantId;
  userId: string;
  role: HostingRole;
  active: boolean;
  displayName?: string;
  email?: string;
  phone?: string;
  modules?: string[];
}

export type TenantMembershipRole = Exclude<HostingRole, 'platform-admin' | 'member'>;

export interface MembershipList {
  memberships: Membership[];
  canManage: boolean;
}

export interface MembershipInput {
  tenantId: TenantId;
  identifier: string;
  role: TenantMembershipRole;
}

export function normalizeHostingRole(role: string): HostingRole {
  switch (role.toUpperCase()) {
    case 'SUPERADMIN':
    case 'SUPER_ADMIN':
    case 'PLATFORM_ADMIN':
      return 'platform-admin';
    case 'ADMIN':
      return 'tenant-admin';
    case 'OPERATOR':
      return 'operator';
    case 'PERSONNEL':
      return 'personnel';
    default:
      return 'member';
  }
}

export interface TenantScope {
  isPlatformAdmin: boolean;
  tenantId: TenantId | null;
}

export function resolveTenantScope(role: string, tenantId?: TenantId | null): TenantScope {
  const isPlatformAdmin = normalizeHostingRole(role) === 'platform-admin';
  if (isPlatformAdmin) return { isPlatformAdmin: true, tenantId: null };
  if (!tenantId) throw new Error('FORBIDDEN: کاربر بدون مستأجر معتبر');
  return { isPlatformAdmin: false, tenantId };
}

export function resolveRequestedTenantId(
  role: string,
  ownTenantId: TenantId | null | undefined,
  requestedTenantId?: TenantId,
): TenantId {
  const scope = resolveTenantScope(role, ownTenantId);
  if (!scope.isPlatformAdmin) {
    if (requestedTenantId && requestedTenantId !== scope.tenantId) {
      throw new Error('FORBIDDEN: مستأجر نامعتبر');
    }
    return scope.tenantId as TenantId;
  }
  if (!requestedTenantId) throw new Error('BAD_REQUEST: tenantId الزامی است');
  return requestedTenantId;
}

export function canManageTenant(membership: Membership | null | undefined): boolean {
  return Boolean(
    membership?.active &&
      (membership.role === 'tenant-admin' || membership.role === 'platform-admin'),
  );
}
