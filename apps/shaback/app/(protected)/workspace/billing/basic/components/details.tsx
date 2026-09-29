'use client';

import { useTranslation } from 'react-i18next';
import { SquarePen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import {
  toBillingCycleLabel,
  toWorkspaceTypeLabel,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';

interface IDetailsItem {
  status: string;
  info: string;
}

type IDetailsItems = Array<IDetailsItem>;

const Details = () => {
  const { t } = useTranslation();
  const { activeWorkspace, currentPlan } = useBillingContext();
  const subscriptionStatusLabel =
    activeWorkspace?.subscription_status === 'active'
      ? t('components.layouts.subscriptionWidget.statusLabels.active')
      : activeWorkspace?.subscription_status === 'trial'
        ? t('components.layouts.subscriptionWidget.statusLabels.trial')
        : activeWorkspace?.subscription_status === 'expired'
          ? t('components.layouts.subscriptionWidget.statusLabels.expired')
          : activeWorkspace?.subscription_status === 'cancelled'
            ? t('components.layouts.subscriptionWidget.statusLabels.cancelled')
            : t('components.layouts.subscriptionWidget.statusLabels.unknown');

  const tables: IDetailsItems = [
    { status: t('workspace.billing.basic.details.rows.workspaceName'), info: activeWorkspace?.name ?? '-' },
    {
      status: t('workspace.billing.basic.details.rows.workspaceType'),
      info: toWorkspaceTypeLabel(activeWorkspace?.type, t),
    },
    {
      status: t('workspace.billing.basic.details.rows.activePlan'),
      info: currentPlan?.name ?? t('workspace.billing.basic.details.rows.noPlanValue'),
    },
    { status: t('workspace.billing.basic.details.rows.planId'), info: currentPlan?.slug ?? '-' },
    {
      status: t('workspace.billing.basic.details.rows.billingCycle'),
      info: toBillingCycleLabel(activeWorkspace?.subscription_billing_cycle, t),
    },
    { status: t('workspace.billing.basic.details.rows.subscriptionStatus'), info: subscriptionStatusLabel },
  ];

  const renderItem = (table: IDetailsItem, index: number) => {
    return (
      <TableRow key={index} className="border-0">
        <TableCell className="text-sm text-secondary-foreground min-w-36 pb-5 pe-6 py-2">
          {table.status}
        </TableCell>
        <TableCell className="text-sm text-foreground pb-5 py-2">
          {table.info}
        </TableCell>
      </TableRow>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('workspace.billing.basic.details.cardTitle')}</CardTitle>
        <Button variant="outline" disabled>
          <SquarePen size={16} />
          {t('workspace.billing.basic.details.editButton')}
        </Button>
      </CardHeader>
      <CardContent className="pt-4 pb-2">
        <Table>
          <TableBody>
            {tables.map((table, index) => {
              return renderItem(table, index);
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export { Details, type IDetailsItem, type IDetailsItems };
