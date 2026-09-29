'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { CloudDownload, Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import type { BillingInvoiceRow } from '@/app/(protected)/workspace/billing/shared/billing-utils';

interface IInvoicingItem extends BillingInvoiceRow {}

type IInvoicingItems = Array<IInvoicingItem>;

const Invoicing = () => {
  const { t } = useTranslation();
  const { invoiceRows } = useBillingContext();
  const tables: IInvoicingItems = invoiceRows.slice(0, 5);

  const renderItem = (table: IInvoicingItem, index: number) => {
    return (
      <TableRow key={index}>
        <TableCell className="text-sm text-foreground font-normal">
          {table.invoice}
        </TableCell>
        <TableCell className="lg:text-end">
          <Badge variant={table.status} appearance="light">
            {table.label}
          </Badge>
        </TableCell>
        <TableCell className="text-sm text-foreground font-normal lg:text-end">
          {table.date}
        </TableCell>
        <TableCell className="text-sm text-secondary-foreground font-normal lg:text-end">
          {table.amount}
        </TableCell>
        <TableCell>
          <Button variant="ghost" mode="icon" disabled>
            <Download className="text-blue-500" />
          </Button>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('workspace.billing.basic.invoicing.cardTitle')}</CardTitle>
        <Button variant="outline" disabled>
          <CloudDownload size={16} />
          {t('workspace.billing.basic.invoicing.downloadAll')}
        </Button>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-accent/60">
              <TableHead className="min-w-52 h-10">{t('workspace.billing.basic.invoicing.columns.invoiceNumber')}</TableHead>
              <TableHead className="min-w-24 text-end h-10">{t('workspace.billing.basic.invoicing.columns.status')}</TableHead>
              <TableHead className="min-w-32 text-end h-10">{t('workspace.billing.basic.invoicing.columns.date')}</TableHead>
              <TableHead className="min-w-20 text-end h-10">{t('workspace.billing.basic.invoicing.columns.amount')}</TableHead>
              <TableHead className="w-8 h-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tables.map((table, index) => {
              return renderItem(table, index);
            })}
            {tables.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-secondary-foreground py-6">
                  {t('workspace.billing.basic.invoicing.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/workspace/billing/history">{t('workspace.billing.basic.invoicing.viewAll')}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { Invoicing, type IInvoicingItem, type IInvoicingItems };
