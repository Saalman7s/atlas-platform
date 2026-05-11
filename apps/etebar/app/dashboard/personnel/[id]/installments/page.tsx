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
  PAID: 'پرداخت شده',
  OVERDUE: 'معوق',
  CANCELLED: 'لغو شده',
};

const statusVariants: Record<string, 'warning' | 'success' | 'destructive' | 'secondary'> = {
  PENDING: 'warning',
  PAID: 'success',
  OVERDUE: 'destructive',
  CANCELLED: 'secondary',
};

export default function PersonnelInstallmentsPage() {
  const { personnel } = usePersonnelContext();

  const { data, isLoading } = useQuery({
    queryKey: ['personnel-installments', personnel.id],
    queryFn: async () => {
      const response = await fetch(`/api/personnel/${personnel.id}/installments?limit=100`);
      if (!response.ok) throw new Error('خطا در بارگذاری اقساط');
      return response.json();
    },
    enabled: !!personnel?.id,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>تاریخچه اقساط</CardTitle></CardHeader>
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

  const installments = data?.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>تاریخچه اقساط</CardTitle>
      </CardHeader>
      <CardContent>
        {installments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ قسطی ثبت نشده است
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>شماره قسط</TableHead>
                <TableHead>سررسید</TableHead>
                <TableHead>مبلغ (ریال)</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead className="text-end">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {installments.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">قسط {item.installmentNumber}</TableCell>
                  <TableCell>{toJalali(item.dueDate)}</TableCell>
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
                      href={`/dashboard/installments/${item.id}`}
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
