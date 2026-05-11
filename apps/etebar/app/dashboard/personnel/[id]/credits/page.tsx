'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { toJalali } from '@atlas/persian-date';
import { usePersonnelContext } from '../components/personnel-context';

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

export default function PersonnelCreditsPage() {
  const { personnel } = usePersonnelContext();

  const { data, isLoading } = useQuery({
    queryKey: ['personnel-credits-all', personnel.id],
    queryFn: async () => {
      const response = await fetch(`/api/personnel/${personnel.id}/credits?limit=100`);
      if (!response.ok) throw new Error('خطا در بارگذاری اعتبارات');
      return response.json();
    },
    enabled: !!personnel?.id,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>تاریخچه اعتبارات</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const credits = data?.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>تاریخچه اعتبارات</CardTitle>
      </CardHeader>
      <CardContent>
        {credits.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ درخواست اعتباری ثبت نشده است
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>تاریخ</TableHead>
                <TableHead>مبلغ (ریال)</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead className="text-end">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {credits.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell>{toJalali(item.createdAt)}</TableCell>
                  <TableCell className="font-medium">
                    {Number(item.monthlyLimit).toLocaleString('fa-IR')}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariants[item.status] ?? 'secondary'}>
                      {statusLabels[item.status] ?? item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end">
                    <Link
                      href={`/dashboard/credits/${item.id}`}
                      className="text-sm text-primary hover:underline"
                    >
                      جزئیات
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
