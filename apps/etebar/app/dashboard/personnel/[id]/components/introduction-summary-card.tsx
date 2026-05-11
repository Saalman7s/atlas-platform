'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toJalali } from '@atlas/persian-date';

const statusLabels: Record<string, string> = {
  ACTIVE: 'فعال',
  USED: 'استفاده شده',
  EXPIRED: 'منقضی شده',
  CANCELLED: 'لغو شده',
};

const statusVariants: Record<string, 'success' | 'info' | 'warning' | 'secondary'> = {
  ACTIVE: 'success',
  USED: 'info',
  EXPIRED: 'warning',
  CANCELLED: 'secondary',
};

interface Props {
  personnelId: string;
}

export function IntroductionSummaryCard({ personnelId }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['personnel-introductions', personnelId],
    queryFn: async () => {
      const response = await fetch(`/api/personnel/${personnelId}/introductions?limit=5`);
      if (!response.ok) throw new Error('خطا در بارگذاری معرفی‌نامه‌ها');
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>معرفی‌نامه‌های اخیر</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const introductions = data?.data ?? [];

  if (introductions.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle>معرفی‌نامه‌های اخیر</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ معرفی‌نامه‌ای صادر نشده است
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>معرفی‌نامه‌های اخیر</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {introductions.map((item: any) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
          >
            <div className="space-y-1">
              <Link
                href={`/dashboard/introductions/${item.id}`}
                className="text-sm font-medium hover:text-primary"
              >
                {item.introNumber}
              </Link>
              <p className="text-xs text-muted-foreground">
                {item.supplier?.name ?? 'نامشخص'} • {toJalali(item.createdAt)}
              </p>
            </div>
            <Badge variant={statusVariants[item.status] ?? 'secondary'}>
              {statusLabels[item.status] ?? item.status}
            </Badge>
          </div>
        ))}
        {introductions.length >= 5 && (
          <Link
            href={`/dashboard/personnel/${personnelId}/introductions`}
            className="text-sm text-primary hover:underline block text-center pt-2"
          >
            مشاهده همه
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
