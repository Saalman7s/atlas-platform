'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Activity, FileImage, Package, ReceiptText } from 'lucide-react';
import { aippRequest } from '@/lib/aipp-client';
import type {
  AippAnalytics,
  AippMetrics,
  AippProviderHealth,
  ApiEnvelope,
} from '@/lib/aipp-types';

function toman(value: number): string {
  return new Intl.NumberFormat('fa-IR').format(value);
}

export default function DashboardPage() {
  const analytics = useQuery({
    queryKey: ['aipp', 'dashboard', 'analytics'],
    queryFn: () => aippRequest<ApiEnvelope<AippAnalytics>>('dashboard/analytics'),
  });

  const providers = useQuery({
    queryKey: ['aipp', 'dashboard', 'providers-health'],
    queryFn: () =>
      aippRequest<ApiEnvelope<AippProviderHealth[]>>('dashboard/providers/health'),
  });

  const metrics = useQuery({
    queryKey: ['aipp', 'dashboard', 'metrics'],
    queryFn: () => aippRequest<ApiEnvelope<AippMetrics>>('dashboard/metrics'),
  });

  const analyticsData = analytics.data?.data;
  const providerData = providers.data?.data ?? [];
  const metricData = metrics.data?.data;
  const hasError = analytics.isError || providers.isError || metrics.isError;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">نمای کلی عملیات</h1>
          <p className="text-sm text-muted-foreground">
            آمار لحظه‌ای پردازش سفارش‌ها و سلامت صف
          </p>
        </div>
        <Link
          href="/dashboard/orders/new"
          className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
        >
          ثبت سفارش جدید
        </Link>
      </div>

      {hasError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          دریافت اطلاعات داشبورد ناموفق بود.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">کل سفارش‌ها</span>
            <Package className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold">
            {analyticsData ? toman(analyticsData.ordersCount) : '...'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">کل Jobها</span>
            <Activity className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold">
            {analyticsData ? toman(analyticsData.jobsCount) : '...'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">فایل‌های خروجی</span>
            <FileImage className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold">
            {analyticsData ? toman(analyticsData.filesCount) : '...'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">درآمد کل (تومان)</span>
            <ReceiptText className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold">
            {analyticsData ? toman(analyticsData.totalRevenue) : '...'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 text-base font-semibold">وضعیت صف</h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs text-muted-foreground">Pending</p>
              <p className="mt-1 text-lg font-semibold">
                {metricData ? toman(metricData.queue.pendingJobs) : '...'}
              </p>
            </div>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs text-muted-foreground">Running</p>
              <p className="mt-1 text-lg font-semibold">
                {metricData ? toman(metricData.queue.runningJobs) : '...'}
              </p>
            </div>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs text-muted-foreground">Queue Lag (s)</p>
              <p className="mt-1 text-lg font-semibold">
                {metricData ? toman(metricData.queue.queueLagSeconds) : '...'}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 text-base font-semibold">سلامت Providerها</h2>
          <div className="space-y-2">
            {providerData.length === 0 && (
              <p className="text-sm text-muted-foreground">داده‌ای ثبت نشده است.</p>
            )}
            {providerData.map((item) => (
              <div
                key={item.provider}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium">{item.provider}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.failed} خطا از {item.total} Job
                  </p>
                </div>
                <span className="text-sm font-semibold">{item.successRate}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
