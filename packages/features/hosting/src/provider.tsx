'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { HostingAdapter } from './adapter';
import type {
  Membership,
  MembershipInput,
  TenantId,
  TenantSummary,
} from './core';

interface HostingContextValue {
  tenants: TenantSummary[];
  currentTenant: TenantSummary | null;
  memberships: Membership[];
  canManageMemberships: boolean;
  loading: boolean;
  error: string | null;
  selectTenant(tenantId: TenantId): Promise<void>;
  upsertMembership(input: MembershipInput): Promise<void>;
  updateMembershipRole(membershipId: string, role: MembershipInput['role']): Promise<void>;
  setMembershipActive(membershipId: string, active: boolean): Promise<void>;
  refresh(): Promise<void>;
}

const HostingContext = createContext<HostingContextValue | null>(null);

export function HostingProvider({
  adapter,
  children,
}: {
  adapter: HostingAdapter;
  children: ReactNode;
}) {
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [currentTenant, setCurrentTenant] = useState<TenantSummary | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [canManageMemberships, setCanManageMemberships] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accessibleTenants, activeTenant] = await Promise.all([
        adapter.listTenants(),
        adapter.getCurrentTenant(),
      ]);
      const permittedCurrent =
        activeTenant && accessibleTenants.some((tenant) => tenant.id === activeTenant.id)
          ? activeTenant
          : null;
      setTenants(accessibleTenants.filter((tenant) => tenant.active));
      setCurrentTenant(permittedCurrent);
      const membershipList = permittedCurrent
        ? await adapter.listMemberships(permittedCurrent.id)
        : { memberships: [], canManage: false };
      setMemberships(membershipList.memberships);
      setCanManageMemberships(membershipList.canManage);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'بارگذاری اطلاعات میزبان ناموفق بود');
    } finally {
      setLoading(false);
    }
  }, [adapter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectTenant = useCallback(
    async (tenantId: TenantId) => {
      if (!tenants.some((tenant) => tenant.id === tenantId)) {
        throw new Error('دسترسی به این مجموعه مجاز نیست');
      }
      setError(null);
      try {
        await adapter.selectTenant(tenantId);
        await refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'تعویض مجموعه ناموفق بود');
        throw cause;
      }
    },
    [adapter, refresh, tenants],
  );

  const upsertMembership = useCallback(
    async (input: MembershipInput) => {
      if (!currentTenant || input.tenantId !== currentTenant.id || !canManageMemberships) {
        throw new Error('اجازهٔ مدیریت اعضای این مجموعه را ندارید');
      }
      await adapter.upsertMembership(input);
      await refresh();
    },
    [adapter, canManageMemberships, currentTenant, refresh],
  );

  const setMembershipActive = useCallback(
    async (membershipId: string, active: boolean) => {
      if (!currentTenant || !canManageMemberships) {
        throw new Error('اجازهٔ مدیریت اعضای این مجموعه را ندارید');
      }
      await adapter.setMembershipActive({ tenantId: currentTenant.id, membershipId, active });
      await refresh();
    },
    [adapter, canManageMemberships, currentTenant, refresh],
  );

  const updateMembershipRole = useCallback(
    async (membershipId: string, role: MembershipInput['role']) => {
      if (!currentTenant || !canManageMemberships) {
        throw new Error('اجازهٔ مدیریت اعضای این مجموعه را ندارید');
      }
      await adapter.updateMembershipRole({ tenantId: currentTenant.id, membershipId, role });
      await refresh();
    },
    [adapter, canManageMemberships, currentTenant, refresh],
  );

  const value = useMemo(
    () => ({
      tenants,
      currentTenant,
      memberships,
      canManageMemberships,
      loading,
      error,
      selectTenant,
      upsertMembership,
      updateMembershipRole,
      setMembershipActive,
      refresh,
    }),
    [
      tenants,
      currentTenant,
      memberships,
      canManageMemberships,
      loading,
      error,
      selectTenant,
      upsertMembership,
      updateMembershipRole,
      setMembershipActive,
      refresh,
    ],
  );

  return <HostingContext.Provider value={value}>{children}</HostingContext.Provider>;
}

export function useHosting(): HostingContextValue {
  const context = useContext(HostingContext);
  if (!context) throw new Error('useHosting باید درون HostingProvider استفاده شود');
  return context;
}
