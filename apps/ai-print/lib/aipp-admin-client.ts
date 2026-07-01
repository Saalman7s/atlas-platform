import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const API_BASE =
  process.env['AIPP_API_BASE_URL'] ??
  process.env['NEXT_PUBLIC_API_BASE_URL'] ??
  'http://localhost:4010';
const ADMIN_TOKEN = process.env['AIPP_ADMIN_TOKEN'];

async function requireSuperAdmin(): Promise<void> {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as { role?: string })?.role !== 'SUPER_ADMIN') {
    throw new Error('دسترسی غیرمجاز');
  }
}

/**
 * Server-only helper for Server Actions that need cross-tenant admin
 * endpoints (/api/v1/tenants/*). Calls ai-print-api directly instead of
 * hopping through the /api/aipp proxy — that proxy is built for browser
 * fetches, but these callers already run on the server.
 */
export async function aippAdminRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  await requireSuperAdmin();
  if (!ADMIN_TOKEN) {
    throw new Error('AIPP_ADMIN_TOKEN تنظیم نشده است');
  }

  const sanitizedBase = API_BASE.replace(/\/+$/, '');
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${ADMIN_TOKEN}`);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${sanitizedBase}/api/v1/${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson
    ? ((await response.json()) as unknown)
    : ((await response.text()) as unknown);

  if (!response.ok) {
    if (typeof payload === 'object' && payload !== null) {
      const err = payload as { message?: string; error?: string };
      throw new Error(err.message ?? err.error ?? 'API request failed');
    }
    throw new Error('API request failed');
  }

  return payload as T;
}
