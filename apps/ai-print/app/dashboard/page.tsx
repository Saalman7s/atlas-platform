// Source: vendor/metronic/.../store-admin/dashboard (pattern)
'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Activity, FileImage, Package, ReceiptText } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Card, CardHeader, CardHeading, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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

  return (
    <Container>
      <div className="flex flex-col gap-5 lg:gap-7.5">
        {/* KPI Cards Grid */}
        <div className="grid gap-5 lg:gap-7.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {/* Total Orders Card */}
          <Card>
            <CardContent className="p-7.5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center justify-center size-12 rounded-lg bg-primary/10">
                  <Package className="size-6 text-primary" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-2sm font-medium text-muted-foreground">
                  کل سفارش‌ها
                </span>
                <span className="text-2xl font-semibold text-foreground">
                  {analytics.isLoading ? (
                    <span className="text-muted-foreground">...</span>
                  ) : analyticsData ? (
                    toman(analyticsData.ordersCount)
                  ) : (
                    '0'
                  )}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Total Jobs Card */}
          <Card>
            <CardContent className="p-7.5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center justify-center size-12 rounded-lg bg-info/10">
                  <Activity className="size-6 text-info" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-2sm font-medium text-muted-foreground">
                  کل Jobها
                </span>
                <span className="text-2xl font-semibold text-foreground">
                  {analytics.isLoading ? (
                    <span className="text-muted-foreground">...</span>
                  ) : analyticsData ? (
                    toman(analyticsData.jobsCount)
                  ) : (
                    '0'
                  )}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Output Files Card */}
          <Card>
            <CardContent className="p-7.5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center justify-center size-12 rounded-lg bg-success/10">
                  <FileImage className="size-6 text-success" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-2sm font-medium text-muted-foreground">
                  فایل‌های خروجی
                </span>
                <span className="text-2xl font-semibold text-foreground">
                  {analytics.isLoading ? (
                    <span className="text-muted-foreground">...</span>
                  ) : analyticsData ? (
                    toman(analyticsData.filesCount)
                  ) : (
                    '0'
                  )}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Total Revenue Card */}
          <Card>
            <CardContent className="p-7.5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center justify-center size-12 rounded-lg bg-warning/10">
                  <ReceiptText className="size-6 text-warning" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-2sm font-medium text-muted-foreground">
                  درآمد کل (تومان)
                </span>
                <span className="text-2xl font-semibold text-foreground">
                  {analytics.isLoading ? (
                    <span className="text-muted-foreground">...</span>
                  ) : analyticsData ? (
                    toman(analyticsData.totalRevenue)
                  ) : (
                    '0'
                  )}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Queue Status & Provider Health */}
        <div className="grid gap-5 lg:gap-7.5 grid-cols-1 lg:grid-cols-2">
          {/* Queue Status Card */}
          <Card>
            <CardHeader>
              <CardHeading>وضعیت صف</CardHeading>
            </CardHeader>
            <CardContent className="pb-7.5">
              {metrics.isLoading ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  در حال بارگذاری...
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5 rounded-lg bg-muted p-4 text-center">
                    <span className="text-2xs font-medium text-muted-foreground uppercase">
                      Pending
                    </span>
                    <span className="text-xl font-semibold text-foreground">
                      {metricData ? toman(metricData.queue.pendingJobs) : '0'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5 rounded-lg bg-muted p-4 text-center">
                    <span className="text-2xs font-medium text-muted-foreground uppercase">
                      Running
                    </span>
                    <span className="text-xl font-semibold text-foreground">
                      {metricData ? toman(metricData.queue.runningJobs) : '0'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5 rounded-lg bg-muted p-4 text-center">
                    <span className="text-2xs font-medium text-muted-foreground uppercase">
                      Queue Lag (s)
                    </span>
                    <span className="text-xl font-semibold text-foreground">
                      {metricData ? toman(metricData.queue.queueLagSeconds) : '0'}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Provider Health Card */}
          <Card>
            <CardHeader>
              <CardHeading>سلامت Providerها</CardHeading>
            </CardHeader>
            <CardContent className="pb-7.5">
              {providers.isLoading ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  در حال بارگذاری...
                </div>
              ) : providerData.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  داده‌ای ثبت نشده است.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {providerData.map((item) => (
                    <div
                      key={item.provider}
                      className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-foreground">
                          {item.provider}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {item.failed} خطا از {item.total} Job
                        </span>
                      </div>
                      <Badge 
                        variant={
                          item.successRate >= 95 ? 'success' :
                          item.successRate >= 80 ? 'warning' : 'destructive'
                        }
                      >
                        {item.successRate}%
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Container>
  );
}
