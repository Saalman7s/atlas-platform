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
import { getCurrentMonthPayment } from '@/lib/utils/purchase-calc';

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
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>شماره فاکتور</TableHead>
                  <TableHead>تاریخ فاکتور</TableHead>
                  <TableHead>تامین‌کننده</TableHead>
                  <TableHead>مبلغ کل</TableHead>
                  <TableHead>ماه جاری</TableHead>
                  <TableHead>مبلغ این ماه</TableHead>
                  <TableHead>وضعیت</TableHead>
                  <TableHead className="text-end">عملیات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {installments.map((item: any) => {
                  // اگر قسط تمام شده، مبلغ این ماه صفر است
                  let currentPayment = 0;
                  if (!(item.status === 'PAID' && item.currentMonth > item.installmentCount)) {
                    currentPayment = getCurrentMonthPayment(
                      Number(item.installmentValue),
                      Number(item.monthAmount),
                      item.currentMonth
                    ) + Number(item.carryOverAmount || 0);
                  }
                  
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.invoiceNumber}</TableCell>
                      <TableCell>{toJalali(item.invoiceDate)}</TableCell>
                      <TableCell>
                        {item.supplier?.name || '-'}
                      </TableCell>
                      <TableCell className="font-medium">
                        {Number(item.totalAmount).toLocaleString('fa-IR')}
                      </TableCell>
                     <TableCell>
                        {item.status === 'PAID' && item.currentMonth > item.installmentCount ? (
                          <span className="text-sm font-medium text-success">
                            اتمام پرداخت
                          </span>
                        ) : (
                          <span className="text-sm">
                            {Math.min(item.currentMonth, item.installmentCount)} از {item.installmentCount}
                          </span>
                        )}
                     </TableCell>
                     <TableCell className="font-medium text-primary">
                       {currentPayment.toLocaleString('fa-IR')}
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
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
