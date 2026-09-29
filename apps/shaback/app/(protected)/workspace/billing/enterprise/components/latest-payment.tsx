'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import { formatDateFa, formatPriceToman } from '@/app/(protected)/workspace/billing/shared/billing-utils';
import type { BillingPaymentTransaction } from '@/types';

const getGatewayLabels = (t: TFunction): Record<string, string> => ({
  zibal: t('workspace.billing.enterprise.latestPayment.gatewayLabels.zibal'),
  card_to_card: t('workspace.billing.enterprise.latestPayment.gatewayLabels.cardToCard'),
  eitaa_wallet: t('workspace.billing.enterprise.latestPayment.gatewayLabels.eitaaWallet'),
  bale_wallet: t('workspace.billing.enterprise.latestPayment.gatewayLabels.baleWallet'),
  other: t('workspace.billing.enterprise.latestPayment.gatewayLabels.other'),
});

const getStatusConfig = (
  t: TFunction,
): Record<string, { label: string; variant: 'success' | 'destructive' | 'secondary' | 'warning' }> => ({
  success: { label: t('workspace.billing.enterprise.latestPayment.statusLabels.success'), variant: 'success' },
  failed: { label: t('workspace.billing.enterprise.latestPayment.statusLabels.failed'), variant: 'destructive' },
  expired: { label: t('workspace.billing.enterprise.latestPayment.statusLabels.expired'), variant: 'destructive' },
  pending: { label: t('workspace.billing.enterprise.latestPayment.statusLabels.pending'), variant: 'warning' },
  initiated: { label: t('workspace.billing.enterprise.latestPayment.statusLabels.initiated'), variant: 'secondary' },
  cancelled: { label: t('workspace.billing.enterprise.latestPayment.statusLabels.cancelled'), variant: 'secondary' },
});

const renderRow = (
  tx: BillingPaymentTransaction,
  t: TFunction,
  gatewayLabels: Record<string, string>,
  statusConfig: Record<string, { label: string; variant: 'success' | 'destructive' | 'secondary' | 'warning' }>,
) => {
  const sc = statusConfig[tx.status] ?? { label: tx.status, variant: 'secondary' as const };
  return (
    <TableRow key={tx.id}>
      <TableCell className="font-mono text-xs text-muted-foreground">
        {tx.invoice_number}
      </TableCell>
      <TableCell>{formatPriceToman(tx.amount, t)}</TableCell>
      <TableCell className="text-muted-foreground text-sm">
        {gatewayLabels[tx.gateway] ?? tx.gateway}
      </TableCell>
      <TableCell>
        <Badge variant={sc.variant} appearance="light">
          {sc.label}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground text-sm">
        {formatDateFa(tx.created_at)}
      </TableCell>
      <TableCell className="text-muted-foreground text-sm">
        {tx.paid_at ? formatDateFa(tx.paid_at) : '—'}
      </TableCell>
    </TableRow>
  );
};

const LatestPayment = () => {
  const { t } = useTranslation();
  const { paymentTransactions } = useBillingContext();
  const gatewayLabels = getGatewayLabels(t);
  const statusConfig = getStatusConfig(t);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{t('workspace.billing.enterprise.latestPayment.cardTitle')}</CardTitle>
        <Button variant="outline" disabled>
          <Download size={16} />
          {t('workspace.billing.enterprise.latestPayment.downloadAll')}
        </Button>
      </CardHeader>
        <CardContent className="p-0">
          {paymentTransactions.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {t('workspace.billing.enterprise.latestPayment.empty')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('workspace.billing.enterprise.latestPayment.columns.invoiceNumber')}</TableHead>
                    <TableHead>{t('workspace.billing.enterprise.latestPayment.columns.amount')}</TableHead>
                    <TableHead>{t('workspace.billing.enterprise.latestPayment.columns.gateway')}</TableHead>
                    <TableHead>{t('workspace.billing.enterprise.latestPayment.columns.status')}</TableHead>
                    <TableHead>{t('workspace.billing.enterprise.latestPayment.columns.createdAt')}</TableHead>
                    <TableHead>{t('workspace.billing.enterprise.latestPayment.columns.paidAt')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentTransactions.map((tx) => renderRow(tx, t, gatewayLabels, statusConfig))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/workspace/billing/history">{t('workspace.billing.enterprise.latestPayment.viewAll')}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { LatestPayment };
