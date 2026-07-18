'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Badge } from '@atlas/ui';
import { Skeleton } from '@atlas/ui';
import { toJalali } from '@atlas/persian-date';

const statusLabels: Record<string, string> = {
  PENDING: 'در انتظار',
  ACTIVE: 'فعال',
  PARTIAL: 'پرداخت جزئی',
  PAID: 'پرداخت شده',
  OVERDUE: 'معوق',
  CANCELLED: 'لغو شده',
};

const statusVariants: Record<string, 'warning' | 'success' | 'destructive' | 'secondary' | 'info'> = {
  PENDING: 'warning',
  ACTIVE: 'info',
  PARTIAL: 'warning',
  PAID: 'success',
  OVERDUE: 'destructive',
  CANCELLED: 'secondary',
};

interface Props {
  personnelId: string;
}

export function InstallmentSummaryCard({ personnelId }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['personnel-installments-summary', personnelId],
    queryFn: async () => {
      const response = await fetch(`/api/personnel/${personnelId}/installments?limit=5`);
      if (!response.ok) throw new Error('خطا در بارگذاری اقساط');
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>اقساط اخیر</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const installments = data?.data ?? [];

  if (installments.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle>اقساط اخیر</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ قسطی ثبت نشده است
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>اقساط اخیر</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {installments.map((item: any) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
          >
            <div className="space-y-1">
              <Link
                href={`/dashboard/installments/${item.id}`}
                className="text-sm font-medium hover:text-primary"
              >
                {item.invoiceNumber}
              </Link>
              <p className="text-xs text-muted-foreground">
                {Number(item.totalAmount).toLocaleString('fa-IR')} ریال • {toJalali(item.invoiceDate)}
              </p>
            </div>
            <Badge variant={statusVariants[item.status] ?? 'secondary'}>
              {statusLabels[item.status] ?? item.status}
            </Badge>
          </div>
        ))}
        {installments.length >= 5 && (
          <Link
            href={`/dashboard/personnel/${personnelId}/installments`}
            className="text-sm text-primary hover:underline block text-center pt-2"
          >
            مشاهده همه
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
