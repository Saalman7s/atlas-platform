'use server';

import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { randomBytes } from 'crypto';

async function requireSuperAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as { role?: string })?.role !== 'SUPER_ADMIN') {
    throw new Error('دسترسی غیرمجاز');
  }
}

function generateToken() {
  return randomBytes(24).toString('hex');
}

export async function getTenants() {
  await requireSuperAdmin();
  return db.tenant.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { orders: true } } },
  });
}

export async function createTenant(data: {
  name: string;
  slug: string;
  webhookUrl?: string;
}) {
  await requireSuperAdmin();
  const apiToken = generateToken();
  const webhookSecret = generateToken();
  const tenant = await db.tenant.create({
    data: {
      name: data.name,
      slug: data.slug,
      apiToken,
      webhookSecret,
      webhookUrl: data.webhookUrl || null,
    },
  });
  revalidatePath('/dashboard/tenants');
  return { tenant, apiToken, webhookSecret };
}

export async function updateTenant(
  id: string,
  data: { name?: string; webhookUrl?: string; isActive?: boolean; defaultProvider?: string },
) {
  await requireSuperAdmin();
  await db.tenant.update({ where: { id }, data });
  revalidatePath('/dashboard/tenants');
  revalidatePath(`/dashboard/tenants/${id}`);
}

export async function rotateTenantToken(id: string) {
  await requireSuperAdmin();
  const apiToken = generateToken();
  await db.tenant.update({ where: { id }, data: { apiToken } });
  revalidatePath('/dashboard/tenants');
  return { apiToken };
}

export async function deleteTenant(id: string) {
  await requireSuperAdmin();
  await db.tenant.delete({ where: { id } });
  revalidatePath('/dashboard/tenants');
}
