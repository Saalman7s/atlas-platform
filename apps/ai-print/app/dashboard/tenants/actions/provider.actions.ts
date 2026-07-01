'use server';

import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as { role?: string })?.role !== 'SUPER_ADMIN') {
    throw new Error('دسترسی غیرمجاز');
  }
}

export async function getProviderConfigs(tenantId: string) {
  await requireSuperAdmin();
  return db.tenantProviderConfig.findMany({ where: { tenantId } });
}

export async function upsertProviderConfig(
  tenantId: string,
  provider: string,
  apiKey: string,
  model?: string,
  premiumModel?: string,
) {
  await requireSuperAdmin();
  await db.tenantProviderConfig.upsert({
    where: { tenantId_provider: { tenantId, provider } },
    create: { tenantId, provider, apiKey, model, premiumModel },
    update: { apiKey, model, premiumModel, isEnabled: true },
  });
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}

export async function toggleProviderConfig(
  tenantId: string,
  provider: string,
  isEnabled: boolean,
) {
  await requireSuperAdmin();
  await db.tenantProviderConfig.update({
    where: { tenantId_provider: { tenantId, provider } },
    data: { isEnabled },
  });
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}

export async function deleteProviderConfig(tenantId: string, provider: string) {
  await requireSuperAdmin();
  await db.tenantProviderConfig.delete({
    where: { tenantId_provider: { tenantId, provider } },
  });
  revalidatePath(`/dashboard/tenants/${tenantId}`);
}
