'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { DropdownMenu2 } from '@/app/components/partials/dropdown-menu/dropdown-menu-2';
import { Download, EllipsisVertical } from 'lucide-react';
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

interface IBillingInvoicingItem extends BillingInvoiceRow {}

type IBillingInvoicingItems = Array<IBillingInvoicingItem>;

const BillingInvoicing = () => {
  const { t } = useTranslation();
  const { invoiceRows } = useBillingContext();
  const tables: IBillingInvoicingItems = invoiceRows.slice(0, 4);

  const renderItem = (table: IBillingInvoicingItem, index: number) => {
    return (
      <TableRow key={index}>
        <TableCell className="text-sm text-foreground">
          {table.invoice}
        </TableCell>
        <TableCell className="lg:text-end">
          <Badge variant={table.status} appearance="light">
            {table.label}
          </Badge>
        </TableCell>
        <TableCell className="text-sm text-foreground lg:text-end">
          {table.date}
        </TableCell>
        <TableCell className="text-sm text-foreground lg:text-end">
          {table.amount}
        </TableCell>
        <TableCell>
          <DropdownMenu2
            trigger={
              <Button variant="ghost" mode="icon">
                <EllipsisVertical />
              </Button>
            }
          />
        </TableCell>
      </TableRow>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('workspace.billing.basic.invoicing.cardTitle')}</CardTitle>
        <Button variant="outline" disabled>
          <Download size={20} />
          {t('workspace.billing.basic.invoicing.downloadAll')}
        </Button>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-accent/60">
              <TableHead className="min-w-50 h-10">{t('workspace.billing.basic.invoicing.columns.invoiceNumber')}</TableHead>
              <TableHead className="min-w-16 text-end h-10">{t('workspace.billing.basic.invoicing.columns.status')}</TableHead>
              <TableHead className="min-w-30 text-end h-10">{t('workspace.billing.basic.invoicing.columns.date')}</TableHead>
              <TableHead className="min-w-16 text-end h-10">{t('workspace.billing.basic.invoicing.columns.amount')}</TableHead>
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

export {
  BillingInvoicing,
  type IBillingInvoicingItem,
  type IBillingInvoicingItems,
};
