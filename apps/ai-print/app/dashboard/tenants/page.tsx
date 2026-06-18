// Source: vendor/metronic/.../network/user-table/store-clients (pattern)
'use client';

import { useQuery } from '@tanstack/react-query';
import { Container } from '@/components/common/container';
import { Card, CardHeader, CardHeading } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle } from '@/components/ui/alert';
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
    <Container>
      <div className="grid gap-5 lg:gap-7.5">
        {(tenant.isError || connectivity.isError) && (
          <Alert variant="destructive">
            <AlertTitle>دریافت اطلاعات Tenant ناموفق بود.</AlertTitle>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardHeading>Tenant فعلی</CardHeading>
          </CardHeader>
          <div className="px-7.5 pb-7.5">
            {tenant.isLoading && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                در حال بارگذاری...
              </p>
            )}
            {tenant.data?.success ? (
              <div className="grid gap-3 text-sm">
                <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                  <span className="text-muted-foreground">شناسه:</span>
                  <span className="font-mono text-xs text-foreground">{tenant.data.tenant.id}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                  <span className="text-muted-foreground">Slug:</span>
                  <span className="font-medium text-foreground">{tenant.data.tenant.slug}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                  <span className="text-muted-foreground">نام:</span>
                  <span className="font-medium text-foreground">{tenant.data.tenant.name}</span>
                </div>
              </div>
            ) : (
              !tenant.isLoading && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  اطلاعاتی موجود نیست.
                </p>
              )
            )}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardHeading>وضعیت Connectivity Providerها</CardHeading>
          </CardHeader>
          <div className="px-7.5 pb-7.5">
            <div className="space-y-2.5">
              {(connectivity.data?.checks ?? []).map((item) => (
                <div
                  key={item.provider}
                  className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.provider}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.configured ? 'Configured' : 'Not configured'}
                    </p>
                  </div>
                  <div className="text-start">
                    <Badge variant={item.ok ? 'success' : 'destructive'}>
                      {item.ok ? 'OK' : 'Failed'}
                    </Badge>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {typeof item.latencyMs === 'number' ? `${item.latencyMs} ms` : '-'}
                    </p>
                  </div>
                </div>
              ))}
              {connectivity.isLoading && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  در حال بارگذاری...
                </p>
              )}
              {!connectivity.isLoading && (connectivity.data?.checks ?? []).length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  داده‌ای موجود نیست.
                </p>
              )}
            </div>
          </div>
        </Card>
        </div>
    </Container>
  );
}
