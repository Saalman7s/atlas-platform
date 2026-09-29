'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { SubscriptionPlan, Workspace } from '@/types';
import { Crown, Sparkles, Wallet as WalletIcon } from 'lucide-react';
import { api } from '@/lib/axios';
import { cn } from '@/lib/utils';
import { useSettings } from '@/providers/settings-provider';
import { useWalletBalance } from '@/hooks/use-wallet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  BILLING_TIER_ORDER,
  formatDateFa,
  formatPriceToman,
  resolveCurrentPlan,
  toBillingCycleLabel,
  toBillingPageByWorkspaceType,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';

type WorkspaceDetail = Workspace;

const toStatusLabel = (status: string | null | undefined, t: TFunction) => {
  if (status === 'active') return t('components.layouts.subscriptionWidget.statusLabels.active');
  if (status === 'trial') return t('components.layouts.subscriptionWidget.statusLabels.trial');
  if (status === 'expired') return t('components.layouts.subscriptionWidget.statusLabels.expired');
  if (status === 'cancelled') return t('components.layouts.subscriptionWidget.statusLabels.cancelled');
  return t('components.layouts.subscriptionWidget.statusLabels.unknown');
};

const toStatusVariant = (
  status?: string | null,
): 'success' | 'warning' | 'destructive' | 'secondary' => {
  if (status === 'active') return 'success';
  if (status === 'trial') return 'secondary';
  if (status === 'expired') return 'warning';
  if (status === 'cancelled') return 'destructive';
  return 'secondary';
};

export function SubscriptionStatusWidget() {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [workspaceDetail, setWorkspaceDetail] =
    useState<WorkspaceDetail | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (!activeWorkspaceId) {
      setWorkspaceDetail(null);
      return;
    }

    let mounted = true;
    const load = async () => {
      try {
        const [workspaceResponse, plansResponse] = await Promise.all([
          api.get<WorkspaceDetail>(`/api/v1/workspaces/${activeWorkspaceId}`),
          api.get<SubscriptionPlan[]>('/api/v1/subscriptions/plans'),
        ]);
        if (!mounted) return;
        setWorkspaceDetail(workspaceResponse.data);
        setPlans((plansResponse.data || []).filter((item) => item.is_active));
      } catch {
        if (!mounted) return;
        setWorkspaceDetail(null);
      }
    };
    load();

    return () => {
      mounted = false;
    };
  }, [activeWorkspaceId]);

  const activeWorkspace = useMemo(() => {
    if (!activeWorkspaceId) return null;
    return (
      workspaceDetail ??
      workspaces.find((workspace) => workspace.id === activeWorkspaceId) ??
      null
    );
  }, [activeWorkspaceId, workspaceDetail, workspaces]);

  const currentPlan = useMemo(
    () => resolveCurrentPlan(plans, activeWorkspace),
    [plans, activeWorkspace],
  );

  const channelsUsed = activeWorkspace?.channels_count ?? 0;
  const usersUsed = activeWorkspace?.members_count ?? 0;
  const channelsMax = currentPlan?.max_channels ?? 0;
  const usersMax = currentPlan?.max_users ?? 0;
  const channelsPercent =
    channelsMax > 0
      ? Math.min(100, Math.round((channelsUsed / channelsMax) * 100))
      : 0;
  const usersPercent =
    usersMax > 0 ? Math.min(100, Math.round((usersUsed / usersMax) * 100)) : 0;
  const billingPath = toBillingPageByWorkspaceType(activeWorkspace?.type);

  const currentTierIndex = currentPlan?.tier
    ? BILLING_TIER_ORDER.indexOf(
        currentPlan.tier as (typeof BILLING_TIER_ORDER)[number],
      )
    : -1;
  const isTopTier = currentTierIndex === BILLING_TIER_ORDER.length - 1;

  const remainingDays = useMemo(() => {
    const nextDate = activeWorkspace?.subscription_next_billing_date;
    if (!nextDate) return null;
    const diff = Math.ceil(
      (new Date(nextDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
    return diff > 0 ? diff : 0;
  }, [activeWorkspace?.subscription_next_billing_date]);

  const { data: walletBalance, isLoading: isWalletLoading } = useWalletBalance(activeWorkspaceId);

  const isCollapsed = settings.layouts.main.sidebarCollapse;

  if (!activeWorkspace) return null;

  return (
    <div className="px-3 lg:px-4 py-3 border-b border-border/60">
      <div
        className={cn(
          'rounded-xl border border-primary/20 bg-linear-to-r from-primary/10 via-primary/5 to-transparent p-3',
          isCollapsed && 'p-2',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-8 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
              <Crown size={16} className="text-primary" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="text-[11px] text-secondary-foreground">
                  {t('components.layouts.subscriptionWidget.activePlanLabel')}
                </div>
                <div className="text-sm font-semibold text-foreground truncate">
                  {currentPlan?.name ?? t('components.layouts.subscriptionWidget.loadingPlan')}
                </div>
              </div>
            )}
          </div>
          <Badge
            variant={toStatusVariant(activeWorkspace.subscription_status)}
            appearance="light"
            className={cn('shrink-0', isCollapsed && 'px-1.5')}
          >
            {isCollapsed ? (
              <Sparkles size={12} />
            ) : isTopTier && remainingDays !== null ? (
              <span>
                <span className="font-bold">
                  {remainingDays.toLocaleString('fa-IR')}
                </span>
                {t('components.layouts.subscriptionWidget.daysRemainingSuffix')}
              </span>
            ) : !isTopTier && remainingDays !== null ? (
              <span>
                {t('components.layouts.subscriptionWidget.daysRemainingShort', {
                  count: remainingDays.toLocaleString('fa-IR'),
                })}{' '}
                |{' '}
                <Link
                  href="/workspace/billing/plans"
                  className="font-medium hover:underline"
                >
                  {t('components.layouts.subscriptionWidget.upgrade')}
                </Link>
              </span>
            ) : (
              toStatusLabel(activeWorkspace.subscription_status, t)
            )}
          </Badge>
        </div>

        {!isCollapsed && (
          <>
            <div className="mt-3 space-y-2">
              <div>
                <div className="flex items-center justify-between text-[11px] text-secondary-foreground">
                  <span>{t('components.layouts.subscriptionWidget.channelsLabel')}</span>
                  <span>
                    {channelsUsed.toLocaleString('fa-IR')} /{' '}
                    {channelsMax.toLocaleString('fa-IR')}
                  </span>
                </div>
                <Progress value={channelsPercent} className="h-1.5 mt-1" />
              </div>
              <div>
                <div className="flex items-center justify-between text-[11px] text-secondary-foreground">
                  <span>{t('components.layouts.subscriptionWidget.membersLabel')}</span>
                  <span>
                    {usersUsed.toLocaleString('fa-IR')} /{' '}
                    {usersMax.toLocaleString('fa-IR')}
                  </span>
                </div>
                <Progress value={usersPercent} className="h-1.5 mt-1" />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-secondary-foreground">
              <span>
                {toBillingCycleLabel(
                  activeWorkspace.subscription_billing_cycle,
                  t,
                )}
              </span>
              <span>
                {formatDateFa(activeWorkspace.subscription_next_billing_date)}
              </span>
            </div>

            <Link
              href="/workspace/wallet"
              className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/60 px-2.5 py-1.5 text-[11px] hover:border-primary/40"
            >
              <span className="flex items-center gap-1.5 text-secondary-foreground">
                <WalletIcon size={12} />
                {t('components.layouts.subscriptionWidget.walletLabel')}
              </span>
              <span className="font-semibold text-foreground">
                {isWalletLoading ? '...' : formatPriceToman(walletBalance?.balance, t)}
              </span>
            </Link>
          </>
        )}

        <Button
          asChild
          size="sm"
          className={cn('mt-3 w-full', isCollapsed && 'mt-2 px-0')}
        >
          <Link href={billingPath}>
            {isCollapsed
              ? t('components.layouts.subscriptionWidget.manageSubscriptionShort')
              : t('components.layouts.subscriptionWidget.manageSubscription')}
          </Link>
        </Button>
      </div>
    </div>
  );
}
