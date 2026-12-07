export type { HostingAdapter } from './adapter';
export { TenantSwitcher } from './components/tenant-switcher';
export { MembershipManager } from './components/membership-manager';
export { HostingProvider, useHosting } from './provider';
export type {
  HostingRole,
  Membership,
  MembershipInput,
  MembershipList,
  TenantId,
  TenantMembershipRole,
  TenantScope,
  TenantSummary,
} from './core';
export {
  canManageTenant,
  normalizeHostingRole,
  resolveRequestedTenantId,
  resolveTenantScope,
} from './core';
