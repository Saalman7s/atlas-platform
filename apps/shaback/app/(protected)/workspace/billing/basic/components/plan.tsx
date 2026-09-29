'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import {
  formatDateFa,
  formatPriceToman,
  toPlanDescription,
  toWorkspaceTypeLabel,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';

interface IPlanItem {
  total: string;
  description: string;
}

type IPlanItems = Array<IPlanItem>;

const Plan = () => {
  const { t } = useTranslation();
  const { activeWorkspace, currentPlan, isLoading, usage } =
    useBillingContext();

  const statistics: IPlanItems = [
    {
      total: formatPriceToman(currentPlan?.price_yearly, t),
      description: t('workspace.billing.basic.plan.yearlyTotalLabel'),
    },
    {
      total: formatPriceToman(currentPlan?.price_monthly, t),
      description: t('workspace.billing.basic.plan.nextPeriodAmountLabel'),
    },
    {
      total: formatDateFa(activeWorkspace?.updated_at),
      description: t('workspace.billing.basic.plan.lastUpdateLabel'),
    },
  ];

  const maxUsers = usage.maxMembers || currentPlan?.max_users || 0;
  const usedUsers = usage.members;
  const usagePercent = usage.membersPercent;

  const renderItem = (statistic: IPlanItem, index: number) => {
    return (
      <div
        key={index}
        className="grid grid-cols-1 content-between gap-1.5 border border-dashed border-input shrink-0 rounded-md px-3.5 py-2 min-w-24 max-w-auto"
      >
        <span className="text-mono text-base leading-none font-medium">
          {statistic.total}
        </span>
        <span className="text-secondary-foreground text-sm">
          {statistic.description}
        </span>
      </div>
    );
  };

  return (
    <Card>
      <CardContent className="lg:py-7.5">
        <div className="flex flex-col items-stretch gap-5 lg:gap-7.5">
          <div className="flex flex-wrap items-center gap-5 justify-between">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl font-semibold text-mono">
                  {currentPlan?.name ?? t('workspace.billing.basic.plan.defaultPlanName')}
                </h2>
                <Badge size="md" variant="success" appearance="light">
                  {toWorkspaceTypeLabel(activeWorkspace?.type, t)}
                </Badge>
              </div>
              <p className="text-sm text-secondary-foreground">
                {currentPlan
                  ? toPlanDescription(currentPlan, t)
                  : t('workspace.billing.basic.plan.loadingPlanDescription')}
              </p>
            </div>
            <div className="flex gap-2.5">
              <Button variant="outline" asChild>
                <Link href="/workspace/billing/history">{t('workspace.billing.basic.plan.paymentHistory')}</Link>
              </Button>
              <Button asChild>
                <Link href="/workspace/billing/plans">{t('workspace.billing.basic.plan.changePlan')}</Link>
              </Button>
            </div>
          </div>
          <div className="flex items-center flex-wrap gap-2 lg:gap-5">
            {statistics.map((statistic, index) => {
              return renderItem(statistic, index);
            })}
          </div>
          <div className="flex flex-col gap-3.5">
            <span className="text-sm text-secondary-foreground">
              {isLoading
                ? t('workspace.billing.basic.plan.loadingUsage')
                : t('workspace.billing.basic.plan.usersUsageLabel', {
                    used: usedUsers.toLocaleString('fa-IR'),
                    max: maxUsers.toLocaleString('fa-IR'),
                  })}
            </span>
            <Slider value={[usagePercent]} max={100} step={1} disabled />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export { Plan, type IPlanItem, type IPlanItems };
