'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/layout.tsx

import { Fragment, use, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarActions, ToolbarHeading } from '@/components/layout/toolbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { KeenIcon } from '@/components/ui/keenicons';
import { Skeleton } from '@/components/ui/skeleton';
import { aippRequest } from '@/lib/aipp-client';
import type { AippOrderStatus } from '@/lib/aipp-types';
import { OrderProvider } from './components/order-context';
import { getOrderStatusLabel, getOrderStatusVariant } from './constants/status';

type NavRoutes = Record<string, { title: string; icon: string; path: string }>;

export default function OrderDetailLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = use(params);
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<string>('overview');

  const navRoutes = useMemo<NavRoutes>(
    () => ({
      overview: {
        title: 'کلیات',
        icon: 'information-2',
        path: `/dashboard/orders/${id}`,
      },
      jobs: {
        title: 'Jobها',
        icon: 'setting-3',
        path: `/dashboard/orders/${id}/jobs`,
      },
      files: {
        title: 'فایل‌ها',
        icon: 'file',
        path: `/dashboard/orders/${id}/files`,
      },
      history: {
        title: 'تاریخچه',
        icon: 'time',
        path: `/dashboard/orders/${id}/history`,
      },
    }),
    [id],
  );

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    const found = Object.keys(navRoutes).find((key) => pathname === navRoutes[key].path);
    setActiveTab(found ?? 'overview');
  }

  const orderQuery = useQuery({
    queryKey: ['aipp', 'orders', id],
    queryFn: () => aippRequest<AippOrderStatus>(`orders/${id}`),
    enabled: !!id,
  });

  const cancelMutation = useMutation({
    mutationFn: () => aippRequest(`orders/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('سفارش لغو شد');
      queryClient.invalidateQueries({ queryKey: ['aipp', 'orders', id] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const retryMutation = useMutation({
    mutationFn: () => aippRequest(`orders/${id}/retry`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('سفارش دوباره در صف پردازش قرار گرفت');
      queryClient.invalidateQueries({ queryKey: ['aipp', 'orders', id] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const releaseMutation = useMutation({
    mutationFn: () =>
      aippRequest<{ success: boolean; data: { downloadUrl: string } }>(
        `orders/${id}/release`,
        { method: 'POST' },
      ),
    onSuccess: (result) => {
      toast.success('لینک دانلود فایل چاپ (TIFF) آماده شد');
      queryClient.invalidateQueries({ queryKey: ['aipp', 'orders', id] });
      window.open(result.data.downloadUrl, '_blank', 'noopener,noreferrer');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (!id || orderQuery.isLoading || !orderQuery.data) {
    return (
      <Container>
        <div className="flex flex-col gap-4 py-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full" />
        </div>
      </Container>
    );
  }

  if (orderQuery.isError) {
    return (
      <Container>
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-sm text-muted-foreground">سفارش یافت نشد.</p>
          <Button variant="outline" onClick={() => router.push('/dashboard/orders')}>
            بازگشت به لیست سفارش‌ها
          </Button>
        </div>
      </Container>
    );
  }

  const order = orderQuery.data.data.order;
  const canCancel = ['PENDING', 'PROCESSING', 'PREVIEW_READY', 'FAILED'].includes(order.status);
  const canRetry = order.status === 'FAILED';
  const canDownload = ['PAID', 'PRINT_READY', 'COMPLETED'].includes(order.status);

  return (
    <OrderProvider order={order}>
      <Fragment>
        <Toolbar>
          <ToolbarHeading
            title={
              <div className="flex items-center gap-2">
                <span>{`سفارش #${order.id.slice(0, 8)}`}</span>
                <Badge variant={getOrderStatusVariant(order.status)}>
                  {getOrderStatusLabel(order.status)}
                </Badge>
              </div>
            }
          />
          <ToolbarActions>
            {canRetry && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => retryMutation.mutate()}
                disabled={retryMutation.isPending}
              >
                <KeenIcon icon="arrows-circle" className="me-1.5" />
                تلاش مجدد
              </Button>
            )}
            {canCancel && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => cancelMutation.mutate()}
                disabled={cancelMutation.isPending}
              >
                <KeenIcon icon="cross-circle" className="me-1.5" />
                لغو سفارش
              </Button>
            )}
            {canDownload && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => releaseMutation.mutate()}
                disabled={releaseMutation.isPending}
              >
                <KeenIcon icon="exit-down" className="me-1.5" />
                دانلود فایل چاپ (TIFF)
              </Button>
            )}
            <Link href="/dashboard/orders">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>

        <Container>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              {Object.entries(navRoutes).map(([key, route]) => (
                <TabsTrigger key={key} value={key} asChild>
                  <Link href={route.path}>
                    <KeenIcon icon={route.icon} className="me-1.5" />
                    {route.title}
                  </Link>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </Container>

        <Container>{children}</Container>
      </Fragment>
    </OrderProvider>
  );
}
