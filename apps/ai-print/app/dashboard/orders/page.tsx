'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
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

export default function OrdersPage() {
  const orders = useQuery({
    queryKey: ['aipp', 'orders'],
    queryFn: () =>
      aippRequest<ApiEnvelope<AippOrderRow[]>>('dashboard/orders?limit=50'),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">لیست سفارش‌ها</h1>
        <Link
          href="/dashboard/orders/new"
          className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
        >
          سفارش جدید
        </Link>
      </div>

      {orders.isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          دریافت لیست سفارش‌ها ناموفق بود.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="min-w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-right">شناسه</th>
              <th className="px-4 py-3 text-right">وضعیت</th>
              <th className="px-4 py-3 text-right">اولویت</th>
              <th className="px-4 py-3 text-right">قیمت</th>
              <th className="px-4 py-3 text-right">زمان ایجاد</th>
            </tr>
          </thead>
          <tbody>
            {(orders.data?.data ?? []).map((order) => (
              <tr key={order.id} className="border-t border-border">
                <td className="px-4 py-3 font-mono text-xs">{order.id}</td>
                <td className="px-4 py-3">{order.status}</td>
                <td className="px-4 py-3">{order.priority}</td>
                <td className="px-4 py-3">{formatNumber(order.totalPrice)}</td>
                <td className="px-4 py-3">{formatDate(order.createdAt)}</td>
              </tr>
            ))}
            {orders.isLoading && (
              <tr>
                <td className="px-4 py-6 text-center text-muted-foreground" colSpan={5}>
                  در حال بارگذاری...
                </td>
              </tr>
            )}
            {!orders.isLoading && (orders.data?.data ?? []).length === 0 && (
              <tr>
                <td className="px-4 py-6 text-center text-muted-foreground" colSpan={5}>
                  هنوز سفارشی ثبت نشده است.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
