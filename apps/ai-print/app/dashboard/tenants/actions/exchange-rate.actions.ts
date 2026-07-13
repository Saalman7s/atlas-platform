'use server';

import { revalidatePath } from 'next/cache';
import { aippAdminRequest } from '@/lib/aipp-admin-client';
import type { ApiEnvelope, AippExchangeRateConfig, AippExchangeRateTestResult } from '@/lib/aipp-types';

export async function getExchangeRateConfig(tenantId: string) {
  const res = await aippAdminRequest<ApiEnvelope<AippExchangeRateConfig>>(
    `tenants/${tenantId}/exchange-rate`,
  );
  return res.data;
}

export async function upsertExchangeRateConfig(
  tenantId: string,
  apiUrl: string,
  apiKey?: string,
  jsonPath?: string,
  apiHeader?: string,
) {
  await aippAdminRequest<ApiEnvelope<AippExchangeRateConfig>>(
    `tenants/${tenantId}/exchange-rate`,
    {
      method: 'PUT',
      body: JSON.stringify({ apiUrl, apiKey, jsonPath, apiHeader }),
    },
  );
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}

export async function testExchangeRateConnection(
  tenantId: string,
  apiUrl: string,
  apiKey?: string,
  jsonPath?: string,
  apiHeader?: string,
) {
  const res = await aippAdminRequest<ApiEnvelope<AippExchangeRateTestResult>>(
    `tenants/${tenantId}/exchange-rate/test`,
    {
      method: 'POST',
      body: JSON.stringify({ apiUrl, apiKey, jsonPath, apiHeader }),
    },
  );
  return res.data;
}

export async function deleteExchangeRateConfig(tenantId: string) {
  await aippAdminRequest<ApiEnvelope<{ tenantId: string }>>(
    `tenants/${tenantId}/exchange-rate`,
    { method: 'DELETE' },
  );
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}
