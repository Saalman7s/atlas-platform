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

export default function PersonnelIntroductionsPage() {
  const { personnel } = usePersonnelContext();

  const { data, isLoading } = useQuery({
    queryKey: ['personnel-introductions-all', personnel.id],
    queryFn: async () => {
      const response = await fetch(`/api/personnel/${personnel.id}/introductions?limit=100`);
      if (!response.ok) throw new Error('خطا در بارگذاری معرفی‌نامه‌ها');
      return response.json();
    },
    enabled: !!personnel?.id,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>تاریخچه معرفی‌نامه‌ها</CardTitle></CardHeader>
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

  const introductions = data?.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>تاریخچه معرفی‌نامه‌ها</CardTitle>
      </CardHeader>
      <CardContent>
        {introductions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ معرفی‌نامه‌ای صادر نشده است
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>شماره معرفی‌نامه</TableHead>
                <TableHead>فروشگاه</TableHead>
                <TableHead>تاریخ صدور</TableHead>
                <TableHead>مبلغ (ریال)</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead className="text-end">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {introductions.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.introNumber}</TableCell>
                  <TableCell>{item.supplier?.name ?? 'نامشخص'}</TableCell>
                  <TableCell>{toJalali(item.createdAt)}</TableCell>
                  <TableCell className="font-medium">
                    {Number(item.amount).toLocaleString('fa-IR')}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariants[item.status] ?? 'secondary'}>
                      {statusLabels[item.status] ?? item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end">
                    <Link
                      href={`/dashboard/introductions/${item.id}`}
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
