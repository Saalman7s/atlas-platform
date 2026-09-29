'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { HexagonBadge } from '@/app/components/partials/common/hexagon-badge';
import { CalendarDays, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import { formatDateFa } from '@/app/(protected)/workspace/billing/shared/billing-utils';

const NextPayment = () => {
  const { t } = useTranslation();
  const { activeWorkspace, paymentSummary } = useBillingContext();
  const nextDate = paymentSummary.nextBillingDate ?? activeWorkspace?.subscription_next_billing_date;
  const isActive = activeWorkspace?.subscription_status === 'active';

  return (
    <Card className="grow">
      <CardHeader>
        <CardTitle>{t('workspace.billing.enterprise.nextPayment.cardTitle')}</CardTitle>
      </CardHeader>
      <CardContent className="lg:7.5">
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between flex-wrap border border-border rounded-xl gap-2 px-4 py-4 bg-secondary-clarity">
            <div className="flex items-center gap-3.5">
              <HexagonBadge
                stroke="stroke-orange-200 dark:stroke-orange-950"
                fill="fill-orange-50 dark:fill-orange-950/30"
                size="size-[50px]"
                badge={<CalendarDays className="text-xl text-orange-400" />}
              />
              <div className="flex flex-col">
                <Link
                  href="#"
                  className="text-sm font-medium hover:text-primary text-mono"
                >
                  {formatDateFa(nextDate)}
                </Link>
                <p className="text-sm text-secondary-foreground">{t('workspace.billing.enterprise.nextPayment.forecastLabel')}</p>
              </div>
            </div>
            <Button
              variant="outline"
              shape="circle"
              mode="icon"
              className={isActive ? 'bg-green-200 dark:border-green-950 dark:bg-green-950/30' : 'bg-yellow-100 dark:border-yellow-950 dark:bg-yellow-950/30'}
              disabled
            >
              <Check className={isActive ? 'text-green-600' : 'text-yellow-600'} />
            </Button>
          </div>
          <div className="place-self-end lg:pb-2.5">
            <Button asChild>
              <Link href="/workspace/billing/plans">{t('workspace.billing.enterprise.nextPayment.managePayment')}</Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export { NextPayment };
