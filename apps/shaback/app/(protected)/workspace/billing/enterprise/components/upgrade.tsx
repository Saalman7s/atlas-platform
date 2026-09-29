'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { HexagonBadge } from '@/app/components/partials/common/hexagon-badge';
import { CalendarClock, RefreshCw, ScrollText, TrendingUp } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import {
  BILLING_TIER_ORDER,
  formatDateFa,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';

const getRemainingDays = (endDate?: string | null): number | null => {
  if (!endDate) return null;
  const diffMs = new Date(endDate).getTime() - Date.now();
  if (Number.isNaN(diffMs)) return null;
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
};

const formatRemainingTime = (days: number, t: TFunction): string => {
  if (days === 0) return t('workspace.billing.enterprise.upgrade.expiresTodayMsg');
  if (days < 30) return t('workspace.billing.enterprise.upgrade.daysUntilEnd', { days: days.toLocaleString('fa-IR') });
  const months = Math.floor(days / 30);
  const rem = days % 30;
  if (rem === 0) return t('workspace.billing.enterprise.upgrade.monthsUntilEnd', { months: months.toLocaleString('fa-IR') });
  return t('workspace.billing.enterprise.upgrade.monthsDaysUntilEnd', {
    months: months.toLocaleString('fa-IR'),
    days: rem.toLocaleString('fa-IR'),
  });
};

const Upgrade = () => {
  const { t } = useTranslation();
  const { activeWorkspace, currentPlan, paymentSummary } = useBillingContext();

  const tierIndex = currentPlan?.tier
    ? BILLING_TIER_ORDER.indexOf(
        currentPlan.tier as (typeof BILLING_TIER_ORDER)[number],
      )
    : -1;
  const isTopTier = tierIndex === BILLING_TIER_ORDER.length - 1;
  const isActive = activeWorkspace?.subscription_status === 'active';

  const endDate =
    activeWorkspace?.subscription_expires_at ??
    activeWorkspace?.subscription_next_billing_date;
  const remainingDays = getRemainingDays(endDate);
  const isExpired = remainingDays !== null && remainingDays <= 0;
  const isExpiringSoon =
    remainingDays !== null && remainingDays > 0 && remainingDays <= 15;
  const nextDate =
    paymentSummary?.nextBillingDate ??
    activeWorkspace?.subscription_next_billing_date;

  const cta = (() => {
    if (isExpired)
      return {
        label: t('workspace.billing.enterprise.upgrade.renewPlan'),
        icon: RefreshCw,
        variant: 'destructive' as const,
        hint: t('workspace.billing.enterprise.upgrade.expiredHint'),
      };
    if (isExpiringSoon)
      return {
        label: t('workspace.billing.enterprise.upgrade.renewPlan'),
        icon: RefreshCw,
        variant: 'destructive' as const,
        hint: null,
      };
    if (isTopTier)
      return {
        label: t('workspace.billing.enterprise.upgrade.renewPlan'),
        icon: RefreshCw,
        variant: 'mono' as const,
        hint: t('workspace.billing.enterprise.upgrade.topTierHint'),
      };
    return {
      label: t('workspace.billing.enterprise.upgrade.upgradePlan'),
      icon: TrendingUp,
      variant: 'mono' as const,
      hint: t('workspace.billing.enterprise.upgrade.upgradeHint'),
    };
  })();

  return (
    <>
      <style>{`
        .upgrade-bg { background-image: url('${toAbsoluteUrl('/media/images/2600x1200/bg-14.png')}'); }
        .dark .upgrade-bg { background-image: url('${toAbsoluteUrl('/media/images/2600x1200/bg-14-dark.png')}'); }
      `}</style>

      <Card className="rounded-xl">
        <div className="upgrade-bg flex items-center justify-between gap-5 p-5 bg-[center_right_-8rem] rtl:bg-[center_left_-8rem] bg-no-repeat bg-[length:700px]">
          <div className="flex items-center gap-4">
            <HexagonBadge
              stroke="stroke-blue-200 dark:stroke-blue-950"
              fill="fill-blue-50 dark:fill-blue-950/30"
              size="size-[50px]"
              badge={<ScrollText className="text-xl text-blue-400" />}
            />

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <div className="text-base font-medium flex items-center gap-1.5 text-sm text-secondary-foreground">
                  {(remainingDays !== null || nextDate) && (
                    <CalendarClock className="size-3.5 shrink-0" />
                  )}
                  {remainingDays !== null && (
                    <span
                      className={
                        isExpired || isExpiringSoon
                          ? 'text-destructive font-medium'
                          : ''
                      }
                    >
                      {isExpired
                        ? t('workspace.billing.enterprise.upgrade.expiredHint')
                        : formatRemainingTime(remainingDays, t)}
                    </span>
                  )}
                  {remainingDays !== null && nextDate && (
                    <span className="text-muted-foreground/50">·</span>
                  )}
                  {nextDate && (
                    <span
                      className={
                        isActive ? 'text-green-600' : 'text-yellow-600'
                      }
                    >
                      {t('workspace.billing.enterprise.upgrade.endDateLabel', { date: formatDateFa(nextDate) })}
                    </span>
                  )}
                </div>
                {cta.hint && (
                  <p className="text-xs text-secondary-foreground">
                    {cta.hint}
                  </p>
                )}
              </div>
            </div>
          </div>

          <Button variant={cta.variant} className="shrink-0 gap-1.5" asChild>
            <Link href="/workspace/billing/plans">
              <cta.icon className="size-3.5" />
              {cta.label}
            </Link>
          </Button>
        </div>
      </Card>
    </>
  );
};

export { Upgrade };
