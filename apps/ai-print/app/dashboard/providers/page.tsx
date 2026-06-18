// Source: vendor/metronic/.../network/user-table/store-clients (pattern)
'use client';

import { useQuery } from '@tanstack/react-query';
import { Container } from '@/components/common/container';
import { Card, CardHeader, CardHeading } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { aippRequest } from '@/lib/aipp-client';
import type {
  AippMetrics,
  AippProviderHealth,
  ApiEnvelope,
} from '@/lib/aipp-types';

export default function ProvidersPage() {
  const providers = useQuery({
    queryKey: ['aipp', 'providers', 'health'],
    queryFn: () =>
      aippRequest<ApiEnvelope<AippProviderHealth[]>>('dashboard/providers/health'),
  });

  const metrics = useQuery({
    queryKey: ['aipp', 'providers', 'metrics'],
    queryFn: () => aippRequest<ApiEnvelope<AippMetrics>>('dashboard/metrics'),
  });

  return (
    <Container>
      <div className="grid gap-5 lg:gap-7.5">
        {(providers.isError || metrics.isError) && (
          <Alert variant="destructive">
            <AlertTitle>دریافت اطلاعات Providerها ناموفق بود.</AlertTitle>
          </Alert>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardHeading>Provider Health</CardHeading>
            </CardHeader>
            <div className="px-7.5 pb-7.5">
              <div className="space-y-2.5">
                {(providers.data?.data ?? []).map((provider) => (
                  <div
                    key={provider.provider}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{provider.provider}</p>
                      <p className="text-xs text-muted-foreground">
                        {provider.failed} خطا از {provider.total}
                      </p>
                    </div>
                    <Badge variant={provider.successRate >= 90 ? 'success' : 'warning'}>
                      {provider.successRate}%
                    </Badge>
                  </div>
                ))}
                {providers.isLoading && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    در حال بارگذاری...
                  </p>
                )}
                {!providers.isLoading && (providers.data?.data ?? []).length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    داده‌ای در دسترس نیست.
                  </p>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardHeading>Latency by Provider</CardHeading>
            </CardHeader>
            <div className="px-7.5 pb-7.5">
              <div className="space-y-2.5">
                {(metrics.data?.data.providerLatency ?? []).map((item) => (
                  <div
                    key={item.provider}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{item.provider}</p>
                      <p className="text-xs text-muted-foreground">{item.samples} نمونه</p>
                    </div>
                    <span className="text-sm font-semibold">{item.avgLatencyMs} ms</span>
                  </div>
                ))}
                {metrics.isLoading && (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    در حال بارگذاری...
                  </p>
                )}
                {!metrics.isLoading &&
                  (metrics.data?.data.providerLatency ?? []).length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      هنوز latency ثبت نشده است.
                    </p>
                  )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </Container>
  );
}
