import type {
  MembershipInput,
  MembershipList,
  TenantId,
  TenantSummary,
} from './core';

/** App-owned session and persistence boundary. Enforce access on the server. */
export interface HostingAdapter {
  listTenants(): Promise<TenantSummary[]>;
  getCurrentTenant(): Promise<TenantSummary | null>;
  listMemberships(tenantId: TenantId): Promise<MembershipList>;
  selectTenant(tenantId: TenantId): Promise<void>;
  upsertMembership(input: MembershipInput): Promise<void>;
  updateMembershipRole(input: {
    tenantId: TenantId;
    membershipId: string;
    role: MembershipInput['role'];
  }): Promise<void>;
  setMembershipActive(input: { tenantId: TenantId; membershipId: string; active: boolean }): Promise<void>;
}
