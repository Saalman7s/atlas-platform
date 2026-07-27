'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Badge } from '@atlas/ui';
import {
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  CardTitle,
  CardDescription,
} from '@atlas/ui';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui';
import { ContentLoader } from '@atlas/ui';
import {
  formatDateFa,
  formatPriceToman,
  toItemTypeLabel,
  toPaymentStatus,
} from '@/app/(protected)/account/billing/shared/billing-utils';
import type { BillingHistoryItem } from '@/app/api/user-management/account/billing-history/route';

const PaymentHistory = () => {
  const { data, isLoading } = useQuery<{ items: BillingHistoryItem[] }>({
    queryKey: ['account-billing-history'],
    queryFn: async () => {
      const response = await apiFetch(
        '/api/user-management/account/billing-history',
      );
      if (!response.ok) {
        const { message } = await response.json();
        throw new Error(message);
      }
      return response.json();
    },
  });

  const items = data?.items ?? [];

  return (
    <Card>
      <CardHeader className="py-4">
        <CardHeading>
          <CardTitle>تاریخچه پرداخت</CardTitle>
          <CardDescription>
            سوابق خرید افزونه‌ها و سفارش‌های طراحی شما
          </CardDescription>
        </CardHeading>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <ContentLoader className="py-10" />
        ) : items.length === 0 ? (
          <div className="py-10 text-center text-sm text-secondary-foreground">
            هنوز پرداختی برای حساب شما ثبت نشده است.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-accent/60">
                <TableHead className="min-w-40 h-10">شرح</TableHead>
                <TableHead className="min-w-24 h-10">نوع</TableHead>
                <TableHead className="min-w-28 text-end h-10">وضعیت</TableHead>
                <TableHead className="min-w-32 text-end h-10">تاریخ</TableHead>
                <TableHead className="min-w-28 text-end h-10">مبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const status = toPaymentStatus(item.status);
                return (
                  <TableRow key={item.id}>
                    <TableCell className="text-sm text-foreground font-normal">
                      {item.title}
                    </TableCell>
                    <TableCell className="text-sm text-secondary-foreground font-normal">
                      {toItemTypeLabel(item.type)}
                    </TableCell>
                    <TableCell className="text-end">
                      <Badge variant={status.variant} appearance="light">
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-foreground font-normal text-end">
                      {formatDateFa(item.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm text-secondary-foreground font-normal text-end">
                      {formatPriceToman(item.amount)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export { PaymentHistory };
