// Source: vendor/metronic/.../network/user-table/store-clients (pattern)
'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Container } from '@/components/common/container';
import { Card, CardHeader, CardHeading, CardToolbar, CardTable } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { aippRequest } from '@/lib/aipp-client';
import type { AippOrderRow, ApiEnvelope } from '@/lib/aipp-types';

function formatDate(value: string): string {
  return new Date(value).toLocaleString('fa-IR');
}

function formatNumber(value: number | null): string {
  if (value === null) {
    return '-';
  }
  return new Intl.NumberFormat('fa-IR').format(value);
}

function getStatusVariant(status: string): 'secondary' | 'success' | 'warning' | 'info' | 'destructive' {
  switch (status) {
    case 'completed':
      return 'success';
    case 'pending':
      return 'warning';
    case 'processing':
      return 'info';
    case 'failed':
      return 'destructive';
    default:
      return 'secondary';
  }
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'در انتظار',
    processing: 'در حال پردازش',
    completed: 'تکمیل شده',
    failed: 'ناموفق',
  };
  return labels[status] || status;
}

export default function OrdersPage() {
  const orders = useQuery({
    queryKey: ['aipp', 'orders'],
    queryFn: () =>
      aippRequest<ApiEnvelope<AippOrderRow[]>>('dashboard/orders?limit=50'),
  });

  return (
    <Container>
      <Card>
        <CardHeader>
          <CardHeading>لیست سفارش‌ها</CardHeading>
          <CardToolbar>
            <Button variant="primary" asChild>
              <Link href="/dashboard/orders/new">سفارش جدید</Link>
            </Button>
          </CardToolbar>
        </CardHeader>

        {orders.isError && (
          <div className="px-7.5 py-5">
            <Alert variant="destructive">
              <AlertTitle>دریافت لیست سفارش‌ها ناموفق بود.</AlertTitle>
            </Alert>
          </div>
        )}

        <CardTable>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">شناسه</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">وضعیت</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">اولویت</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">قیمت</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">زمان ایجاد</th>
                </tr>
              </thead>
              <tbody>
                {(orders.data?.data ?? []).map((order) => (
                  <tr key={order.id} className="border-b border-border hover:bg-muted/30">
                    <td className="px-4 py-3.5">
                      <Link 
                        href={`/dashboard/orders/${order.id}`}
                        className="font-mono text-xs text-primary hover:underline"
                      >
                        {order.id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={getStatusVariant(order.status)}>
                        {getStatusLabel(order.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-foreground">{order.priority}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium">{formatNumber(order.totalPrice)}</span>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
                {orders.isLoading && (
                  <tr>
                    <td className="px-4 py-10 text-center text-muted-foreground" colSpan={5}>
                      در حال بارگذاری...
                    </td>
                  </tr>
                )}
                {!orders.isLoading && (orders.data?.data ?? []).length === 0 && (
                  <tr>
                    <td className="px-4 py-10 text-center text-muted-foreground" colSpan={5}>
                      هنوز سفارشی ثبت نشده است.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardTable>
      </Card>
    </Container>
  );
}
