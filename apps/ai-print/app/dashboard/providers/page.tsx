'use client';

import { useQuery } from '@tanstack/react-query';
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
    <div className="space-y-6">
      <h1 className="text-xl font-bold">سلامت Providerها و متریک عملیاتی</h1>

      {(providers.isError || metrics.isError) && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          دریافت اطلاعات Providerها ناموفق بود.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold">Provider Health</h2>
          <div className="space-y-2">
            {(providers.data?.data ?? []).map((provider) => (
              <div
                key={provider.provider}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium">{provider.provider}</p>
                  <p className="text-xs text-muted-foreground">
                    {provider.failed} خطا از {provider.total}
                  </p>
                </div>
                <p className="text-sm font-semibold">{provider.successRate}%</p>
              </div>
            ))}
            {!providers.isLoading && (providers.data?.data ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">داده‌ای در دسترس نیست.</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold">Latency by Provider</h2>
          <div className="space-y-2">
            {(metrics.data?.data.providerLatency ?? []).map((item) => (
              <div
                key={item.provider}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium">{item.provider}</p>
                  <p className="text-xs text-muted-foreground">{item.samples} نمونه</p>
                </div>
                <p className="text-sm font-semibold">{item.avgLatencyMs} ms</p>
              </div>
            ))}
            {!metrics.isLoading &&
              (metrics.data?.data.providerLatency ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">
                  هنوز latency ثبت نشده است.
                </p>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}
