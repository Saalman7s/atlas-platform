'use client';

import { useQuery } from '@tanstack/react-query';
import { aippRequest } from '@/lib/aipp-client';
import type {
  AippProviderConnectivity,
  AippTenantTest,
} from '@/lib/aipp-types';

export default function TenantsPage() {
  const tenant = useQuery({
    queryKey: ['aipp', 'tenant', 'test'],
    queryFn: () => aippRequest<AippTenantTest>('auth/test'),
  });

  const connectivity = useQuery({
    queryKey: ['aipp', 'providers', 'connectivity'],
    queryFn: () => aippRequest<AippProviderConnectivity>('health/providers'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Tenant و تنظیمات اتصال</h1>

      {(tenant.isError || connectivity.isError) && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          دریافت اطلاعات Tenant ناموفق بود.
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="mb-3 font-semibold">Tenant فعلی</h2>
        {tenant.data?.success ? (
          <div className="grid gap-2 text-sm">
            <p>
              <span className="text-muted-foreground">شناسه:</span>{' '}
              <span className="font-mono text-xs">{tenant.data.tenant.id}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Slug:</span>{' '}
              {tenant.data.tenant.slug}
            </p>
            <p>
              <span className="text-muted-foreground">نام:</span>{' '}
              {tenant.data.tenant.name}
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">اطلاعاتی موجود نیست.</p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="mb-3 font-semibold">وضعیت Connectivity Providerها</h2>
        <div className="space-y-2">
          {(connectivity.data?.checks ?? []).map((item) => (
            <div
              key={item.provider}
              className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium">{item.provider}</p>
                <p className="text-xs text-muted-foreground">
                  {item.configured ? 'Configured' : 'Not configured'}
                </p>
              </div>
              <div className="text-left">
                <p className={`text-sm font-semibold ${item.ok ? 'text-green-600' : 'text-red-600'}`}>
                  {item.ok ? 'OK' : 'Failed'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {typeof item.latencyMs === 'number' ? `${item.latencyMs} ms` : '-'}
                </p>
              </div>
            </div>
          ))}
          {!connectivity.isLoading && (connectivity.data?.checks ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground">داده‌ای موجود نیست.</p>
          )}
        </div>
      </div>
    </div>
  );
}
