'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Badge } from '@atlas/ui';
import { Skeleton } from '@atlas/ui';
import { toJalali } from '@atlas/persian-date';
import { usePurchaseRequestList } from '@/hooks/use-purchase-requests';
import { purchaseRequestStatusLabels, purchaseRequestStatusVariants } from '@/lib/constants/credit';

interface Props {
  personnelId: string;
}

export function PurchaseRequestSummaryCard({ personnelId }: Props) {
  const { data, isLoading } = usePurchaseRequestList({ personnelId, limit: 5 });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>خریدهای اعتباری اخیر</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const items = data?.data?.items ?? [];

  if (items.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle>خریدهای اعتباری اخیر</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ درخواست خرید اعتباری ثبت نشده است
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>خریدهای اعتباری اخیر</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item: any) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
          >
            <div className="space-y-1">
              <Link
                href={`/dashboard/purchase-requests/${item.id}`}
                className="text-sm font-medium hover:text-primary"
              >
                {item.supplier?.name ?? 'نامشخص'}
              </Link>
              <p className="text-xs text-muted-foreground">
                {item.totalAmount ? `${Number(item.totalAmount).toLocaleString('fa-IR')} ریال • ` : ''}
                {toJalali(item.createdAt)}
              </p>
            </div>
            <Badge variant={purchaseRequestStatusVariants[item.status] ?? 'secondary'}>
              {purchaseRequestStatusLabels[item.status] ?? item.status}
            </Badge>
          </div>
        ))}
        {items.length >= 5 && (
          <Link
            href={`/dashboard/personnel/${personnelId}/purchase-requests`}
            className="text-sm text-primary hover:underline block text-center pt-2"
          >
            مشاهده همه
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
