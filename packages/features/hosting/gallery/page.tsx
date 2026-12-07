'use client';

import { useMemo, useRef } from 'react';
import { HostingProvider, TenantSwitcher, useHosting } from '../src';
import type { HostingAdapter, Membership } from '../src';

const tenants = [
  { id: 'foundation', name: 'بنیاد رشد', slug: 'foundation', active: true },
  { id: 'demo-center', name: 'مجموعهٔ نمونه', slug: 'demo-center', active: true },
];

const demoMemberships: Membership[] = [
  { id: 'membership-1', tenantId: 'foundation', userId: 'demo-user', role: 'tenant-admin', active: true, email: 'admin@example.test' },
  { id: 'membership-2', tenantId: 'demo-center', userId: 'demo-user', role: 'operator', active: true, email: 'operator@example.test' },
];

function DemoDetails() {
  const { currentTenant, memberships } = useHosting();
  const membership = memberships[0];

  return (
    <div className="mt-6 rounded-xl border p-5">
      <h2 className="font-semibold">وضعیت اتصال آزمایشی</h2>
      <dl className="mt-3 grid gap-2 text-sm">
        <div className="flex gap-2"><dt className="text-muted-foreground">سازمان جاری:</dt><dd>{currentTenant?.name ?? 'انتخاب نشده'}</dd></div>
        <div className="flex gap-2"><dt className="text-muted-foreground">نقش:</dt><dd>{membership?.role ?? 'بدون عضویت'}</dd></div>
      </dl>
    </div>
  );
}

export default function HostingGalleryPage() {
  const currentTenantId = useRef('foundation');
  const adapter = useMemo<HostingAdapter>(() => ({
    async listTenants() {
      return tenants;
    },
    async getCurrentTenant() {
      return tenants.find((tenant) => tenant.id === currentTenantId.current) ?? null;
    },
    async listMemberships(tenantId) {
      return {
        memberships: demoMemberships.filter((membership) => membership.tenantId === tenantId),
        canManage: true,
      };
    },
    async selectTenant(tenantId) {
      if (!tenants.some((tenant) => tenant.id === tenantId)) throw new Error('مجموعه پیدا نشد');
      currentTenantId.current = tenantId;
    },
    async upsertMembership(input) {
      const membership = demoMemberships.find(
        (item) => (item.phone === input.identifier || item.email === input.identifier) && item.tenantId === input.tenantId,
      );
      if (membership) {
        membership.role = input.role;
        membership.active = true;
      } else {
        demoMemberships.push({
          id: `membership-${demoMemberships.length + 1}`,
          tenantId: input.tenantId,
          userId: input.identifier,
          email: input.identifier.includes('@') ? input.identifier : undefined,
          phone: input.identifier.includes('@') ? undefined : input.identifier,
          role: input.role,
          active: true,
        });
      }
    },
    async updateMembershipRole(input) {
      const membership = demoMemberships.find((item) => item.id === input.membershipId);
      if (!membership || membership.tenantId !== input.tenantId) throw new Error('عضویت پیدا نشد');
      membership.role = input.role;
    },
    async setMembershipActive(input) {
      const membership = demoMemberships.find((item) => item.id === input.membershipId);
      if (!membership || membership.tenantId !== input.tenantId) throw new Error('عضویت پیدا نشد');
      membership.active = input.active;
    },
  }), []);

  return (
    <HostingProvider adapter={adapter}>
      <main className="mx-auto max-w-3xl p-8" dir="rtl">
        <h1 className="text-2xl font-bold">گالری ماژول میزبان</h1>
        <p className="mt-2 text-muted-foreground">تعویض tenant و دریافت عضویت از adapter ساختگی.</p>
        <div className="mt-5"><TenantSwitcher /></div>
        <DemoDetails />
      </main>
    </HostingProvider>
  );
}
