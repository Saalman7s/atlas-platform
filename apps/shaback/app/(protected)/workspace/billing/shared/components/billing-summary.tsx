'use client';

import { useTranslation } from 'react-i18next';
import { BarChart3, CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import { formatDateFa, formatPriceToman } from '@/app/(protected)/workspace/billing/shared/billing-utils';

export function BillingSummary() {
  const { t } = useTranslation();
  const { summary } = useBillingContext();

  const stats = [
    {
      title: t('workspace.billing.summary.successTotalTitle'),
      value: formatPriceToman(summary?.success_amount_total, t),
      icon: CheckCircle2,
      iconClassName: 'text-green-600',
      subtitle: t('workspace.billing.summary.transactionCountLabel', {
        count: (summary?.success_count ?? 0).toLocaleString('fa-IR'),
      }),
    },
    {
      title: t('workspace.billing.summary.thisMonthTitle'),
      value: formatPriceToman(summary?.this_month_success_amount, t),
      icon: BarChart3,
      iconClassName: 'text-blue-600',
      subtitle: t('workspace.billing.summary.lastPaymentLabel', {
        date: formatDateFa(summary?.last_payment_at),
      }),
    },
    {
      title: t('workspace.billing.summary.pendingTitle'),
      value: formatPriceToman(summary?.pending_amount_total, t),
      icon: Clock3,
      iconClassName: 'text-amber-600',
      subtitle: t('workspace.billing.summary.transactionCountLabel', {
        count: (summary?.pending_count ?? 0).toLocaleString('fa-IR'),
      }),
    },
    {
      title: t('workspace.billing.summary.failedTitle'),
      value: formatPriceToman(summary?.failed_amount_total, t),
      icon: XCircle,
      iconClassName: 'text-red-600',
      subtitle: t('workspace.billing.summary.transactionCountLabel', {
        count: (summary?.failed_count ?? 0).toLocaleString('fa-IR'),
      }),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('workspace.billing.summary.cardTitle')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 lg:gap-5">
          {stats.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="rounded-xl border border-border bg-secondary-clarity p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-xs text-secondary-foreground">{item.title}</div>
                  <div className="text-base font-semibold text-mono">{item.value}</div>
                  <div className="text-xs text-secondary-foreground">{item.subtitle}</div>
                </div>
                <div className="size-10 rounded-lg bg-background/80 flex items-center justify-center border border-border">
                  <Icon className={item.iconClassName} size={18} />
                </div>
              </div>
            );
          })}
        </div>

        {!!summary?.monthly?.length && (
          <div className="space-y-2">
            <div className="text-sm font-medium text-mono">{t('workspace.billing.summary.monthlyTrendTitle')}</div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {summary.monthly.map((item) => (
                <div
                  key={item.month}
                  className="rounded-lg border border-dashed border-input p-3 bg-background/70"
                >
                  <div className="text-xs text-secondary-foreground mb-1">{item.month}</div>
                  <div className="text-sm font-semibold text-mono">
                    {formatPriceToman(item.success_amount, t)}
                  </div>
                  <div className="text-xs text-secondary-foreground mt-1">
                    {t('workspace.billing.summary.successfulTransactionCountLabel', {
                      count: item.transaction_count.toLocaleString('fa-IR'),
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

