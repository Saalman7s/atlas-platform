'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Badge } from '@atlas/ui';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui';
import { Skeleton } from '@atlas/ui';
import { toJalali } from '@atlas/persian-date';
import { usePersonnelContext } from '../components/personnel-context';
import { usePurchaseRequestList } from '@/hooks/use-purchase-requests';
import { purchaseRequestStatusLabels, purchaseRequestStatusVariants } from '@/lib/constants/credit';

export default function PersonnelPurchaseRequestsPage() {
  const { personnel } = usePersonnelContext();

  const { data, isLoading } = usePurchaseRequestList({ personnelId: personnel.id, limit: 100 });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>خریدهای اعتباری</CardTitle></CardHeader>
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

  const items = data?.data?.items ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>خریدهای اعتباری</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ درخواست خرید اعتباری ثبت نشده است
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>فروشگاه</TableHead>
                <TableHead>تاریخ درخواست</TableHead>
                <TableHead>مبلغ کل (ریال)</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead className="text-end">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.supplier?.name ?? 'نامشخص'}</TableCell>
                  <TableCell>{toJalali(item.requestDate ?? item.createdAt)}</TableCell>
                  <TableCell className="font-medium">
                    {item.totalAmount ? Number(item.totalAmount).toLocaleString('fa-IR') : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={purchaseRequestStatusVariants[item.status] ?? 'secondary'}>
                      {purchaseRequestStatusLabels[item.status] ?? item.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end">
                    <Link
                      href={`/dashboard/purchase-requests/${item.id}`}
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
