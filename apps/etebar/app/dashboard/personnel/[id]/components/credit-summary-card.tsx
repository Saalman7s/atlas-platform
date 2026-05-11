'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toJalali } from '@atlas/persian-date';

const statusLabels: Record<string, string> = {
  PENDING: 'در انتظار',
  FINANCIAL_REVIEW: 'بررسی مالی',
  APPROVED: 'تأیید شده',
  REJECTED: 'رد شده',
  CANCELLED: 'لغو شده',
};

const statusVariants: Record<string, 'success' | 'warning' | 'info' | 'destructive' | 'secondary'> = {
  PENDING: 'warning',
  FINANCIAL_REVIEW: 'info',
  APPROVED: 'success',
  REJECTED: 'destructive',
  CANCELLED: 'secondary',
};

interface Props {
  personnelId: string;
}

export function CreditSummaryCard({ personnelId }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['personnel-credits', personnelId],
    queryFn: async () => {
      const response = await fetch(`/api/personnel/${personnelId}/credits?limit=5`);
      if (!response.ok) throw new Error('خطا در بارگذاری اعتبارات');
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>اعتبارات اخیر</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const credits = data?.data ?? [];

  if (credits.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle>اعتبارات اخیر</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ درخواست اعتباری ثبت نشده است
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>اعتبارات اخیر</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {credits.map((item: any) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
          >
            <div className="space-y-1">
              <Link
                href={`/dashboard/credits/${item.id}`}
                className="text-sm font-medium hover:text-primary"
              >
                {Number(item.monthlyLimit).toLocaleString('fa-IR')} ریال
              </Link>
              <p className="text-xs text-muted-foreground">
                {toJalali(item.createdAt)}
              </p>
            </div>
            <Badge variant={statusVariants[item.status] ?? 'secondary'}>
              {statusLabels[item.status] ?? item.status}
            </Badge>
          </div>
        ))}
        {credits.length >= 5 && (
          <Link
            href={`/dashboard/personnel/${personnelId}/credits`}
            className="text-sm text-primary hover:underline block text-center pt-2"
          >
            مشاهده همه
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
