'use server';

import { revalidatePath } from 'next/cache';
import { aippAdminRequest } from '@/lib/aipp-admin-client';
import type { ApiEnvelope, AippTenantDetail, AippTenantRow } from '@/lib/aipp-types';

export async function getTenants() {
  const res = await aippAdminRequest<ApiEnvelope<AippTenantRow[]>>('tenants');
  return res.data;
}

export async function getTenant(id: string) {
  const res = await aippAdminRequest<ApiEnvelope<AippTenantDetail>>(`tenants/${id}`);
  return res.data;
}

export async function createTenant(data: {
  name: string;
  slug: string;
  webhookUrl?: string;
}) {
  const res = await aippAdminRequest<ApiEnvelope<AippTenantRow>>('tenants', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  revalidatePath('/dashboard/tenants');
  return {
    tenant: res.data,
    apiToken: res.data.apiToken,
    webhookSecret: res.data.webhookSecret,
  };
}

export async function updateTenant(
  id: string,
  data: {
    name?: string;
    webhookUrl?: string;
    isActive?: boolean;
    defaultProvider?: string;
    marginPercent?: number | null;
  },
) {
  await aippAdminRequest<ApiEnvelope<AippTenantRow>>(`tenants/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  revalidatePath('/dashboard/tenants');
  revalidatePath(`/dashboard/tenants/${id}`);
}

export async function rotateTenantToken(id: string) {
  const res = await aippAdminRequest<ApiEnvelope<{ apiToken: string }>>(
    `tenants/${id}/rotate-token`,
    { method: 'POST' },
  );
  revalidatePath('/dashboard/tenants');
  revalidatePath(`/dashboard/tenants/${id}`);
  return res.data;
}

export async function deleteTenant(id: string) {
  await aippAdminRequest<ApiEnvelope<{ id: string }>>(`tenants/${id}`, {
    method: 'DELETE',
  });
  revalidatePath('/dashboard/tenants');
}
