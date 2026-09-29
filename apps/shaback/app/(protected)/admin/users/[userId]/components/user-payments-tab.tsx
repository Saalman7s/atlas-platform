'use client';

import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateTime } from '@/lib/helpers';
import { getPaymentStatusLabels, formatPriceToman } from './types';
import type { UserPayment } from './types';

export interface UserPaymentsTabProps {
  payments: UserPayment[];
}

export function UserPaymentsTab({ payments }: UserPaymentsTabProps) {
  const { t } = useTranslation();
  const paymentStatusLabels = getPaymentStatusLabels(t);
  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.dashboard.table.invoiceNumber')}</TableHead>
              <TableHead>{t('admin.dashboard.table.gateway')}</TableHead>
              <TableHead>{t('admin.dashboard.table.amount')}</TableHead>
              <TableHead>{t('admin.dashboard.table.status')}</TableHead>
              <TableHead>{t('admin.userDetail.activityTab.date')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center text-muted-foreground py-8"
                >
                  {t('admin.userDetail.paymentsTab.noTransactions')}
                </TableCell>
              </TableRow>
            ) : (
              payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="text-sm font-mono">
                    {p.invoice_number}
                  </TableCell>
                  <TableCell className="text-sm">
                    {p.gateway === 'zibal' ? t('admin.dashboard.gatewayZibal') : p.gateway}
                  </TableCell>
                  <TableCell className="text-sm">
                    {formatPriceToman(p.amount, t)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        p.status === 'success'
                          ? 'success'
                          : p.status === 'failed'
                          ? 'destructive'
                          : 'secondary'
                      }
                      className="text-xs"
                    >
                      {paymentStatusLabels[p.status] || p.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(p.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
