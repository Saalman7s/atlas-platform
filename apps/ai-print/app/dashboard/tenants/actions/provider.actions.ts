'use server';

import { revalidatePath } from 'next/cache';
import { aippAdminRequest } from '@/lib/aipp-admin-client';
import type {
  ApiEnvelope,
  AippProviderConfigRow,
  AippProviderTestResult,
} from '@/lib/aipp-types';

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
  costUsdStandard?: number,
  costUsdPremium?: number,
) {
  await aippAdminRequest<ApiEnvelope<AippProviderConfigRow>>(
    `tenants/${tenantId}/providers/${provider}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        apiKey,
        model,
        premiumModel,
        costUsdStandard,
        costUsdPremium,
        isEnabled: true,
      }),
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

  // apiKey omitted on purpose — the API returns only a masked preview, so
  // resending it would overwrite the real (encrypted) key. Omitting it keeps
  // the existing key unchanged and only updates isEnabled.
  await aippAdminRequest<ApiEnvelope<AippProviderConfigRow>>(
    `tenants/${tenantId}/providers/${provider}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        model: config.model ?? undefined,
        premiumModel: config.premiumModel ?? undefined,
        costUsdStandard: config.costUsdStandard ?? undefined,
        costUsdPremium: config.costUsdPremium ?? undefined,
        isEnabled,
      }),
    },
  );
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}

export async function testProviderConnection(tenantId: string, provider: string) {
  const res = await aippAdminRequest<ApiEnvelope<AippProviderTestResult>>(
    `tenants/${tenantId}/providers/${provider}/test`,
    { method: 'POST' },
  );
  return res.data;
}

export async function deleteProviderConfig(tenantId: string, provider: string) {
  await aippAdminRequest<ApiEnvelope<{ tenantId: string; provider: string }>>(
    `tenants/${tenantId}/providers/${provider}`,
    { method: 'DELETE' },
  );
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}
