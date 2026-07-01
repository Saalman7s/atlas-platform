'use server';

import { revalidatePath } from 'next/cache';
import { aippAdminRequest } from '@/lib/aipp-admin-client';
import type { ApiEnvelope, AippProviderConfigRow } from '@/lib/aipp-types';

export async function getProviderConfigs(tenantId: string) {
  const res = await aippAdminRequest<ApiEnvelope<AippProviderConfigRow[]>>(
    `tenants/${tenantId}/providers`,
  );
  return res.data;
}

export async function upsertProviderConfig(
  tenantId: string,
  provider: string,
  apiKey: string,
  model?: string,
  premiumModel?: string,
) {
  await aippAdminRequest<ApiEnvelope<AippProviderConfigRow>>(
    `tenants/${tenantId}/providers/${provider}`,
    {
      method: 'PUT',
      body: JSON.stringify({ apiKey, model, premiumModel, isEnabled: true }),
    },
  );
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}

export async function toggleProviderConfig(
  tenantId: string,
  provider: string,
  isEnabled: boolean,
) {
  const existing = await aippAdminRequest<ApiEnvelope<AippProviderConfigRow[]>>(
    `tenants/${tenantId}/providers`,
  );
  const config = existing.data.find((c) => c.provider === provider);
  if (!config) return;

  await aippAdminRequest<ApiEnvelope<AippProviderConfigRow>>(
    `tenants/${tenantId}/providers/${provider}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        apiKey: config.apiKey,
        model: config.model ?? undefined,
        premiumModel: config.premiumModel ?? undefined,
        isEnabled,
      }),
    },
  );
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}

export async function deleteProviderConfig(tenantId: string, provider: string) {
  await aippAdminRequest<ApiEnvelope<{ tenantId: string; provider: string }>>(
    `tenants/${tenantId}/providers/${provider}`,
    { method: 'DELETE' },
  );
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}
