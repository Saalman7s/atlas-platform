'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { SubscriptionPlan, WorkspaceType } from '@/types';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { Check, Gift } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { appToast } from '@/components/common/app-toast';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';
import {
  BILLING_TIER_ORDER,
  formatPriceToman,
  getFeatureFlag,
  toDefaultPlanSlugByWorkspaceType,
  toPlanDescription,
  toTierLabel,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';
import { WorkspaceTypeSelector } from './workspace-type-selector';
import { PlanCardsMobile } from './plan-cards-mobile';

type PlanTier = (typeof BILLING_TIER_ORDER)[number];

interface IFeaturePlans {
  [key: string]: string | boolean;
}

interface IPlansItem {
  title: string;
  plans: IFeaturePlans;
}

const getEmptyPlanByTier = (t: TFunction): Record<PlanTier, SubscriptionPlan> => ({
  free: {
    id: 'empty-free',
    name: t('workspace.billing.plans.plans.emptyPlanNames.free'),
    slug: 'personal-free',
    workspace_type: 'personal',
    tier: 'free',
    price_monthly: 0,
    price_yearly: 0,
    max_users: 1,
    max_channels: 2,
    max_scheduled_posts: 20,
    is_active: true,
    yearly_enabled: true,
    created_at: '',
    features: {},
  },
  basic: {
    id: 'empty-basic',
    name: t('workspace.billing.plans.plans.emptyPlanNames.basic'),
    slug: 'default-basic',
    workspace_type: 'personal',
    tier: 'basic',
    price_monthly: 0,
    price_yearly: 0,
    max_users: 1,
    max_channels: 5,
    max_scheduled_posts: 120,
    is_active: true,
    yearly_enabled: true,
    created_at: '',
    features: {},
  },
  growth: {
    id: 'empty-growth',
    name: t('workspace.billing.plans.plans.emptyPlanNames.growth'),
    slug: 'default-growth',
    workspace_type: 'personal',
    tier: 'growth',
    price_monthly: 0,
    price_yearly: 0,
    max_users: 1,
    max_channels: 10,
    max_scheduled_posts: 400,
    is_active: true,
    yearly_enabled: true,
    created_at: '',
    features: {},
  },
  pro: {
    id: 'empty-pro',
    name: t('workspace.billing.plans.plans.emptyPlanNames.pro'),
    slug: 'default-pro',
    workspace_type: 'personal',
    tier: 'pro',
    price_monthly: 0,
    price_yearly: 0,
    max_users: 1,
    max_channels: 20,
    max_scheduled_posts: 1200,
    is_active: true,
    yearly_enabled: true,
    created_at: '',
    features: {},
  },
});

const toLimitLabel = (value?: number) => {
  if (!value || value <= 0) return '-';
  return value.toLocaleString('fa-IR');
};

const Plans = () => {
  const { t } = useTranslation();
  const EMPTY_PLAN_BY_TIER = useMemo(() => getEmptyPlanByTier(t), [t]);
  const [isYearly, setIsYearly] = useState(false);
  const [pendingTier, setPendingTier] = useState<PlanTier | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const searchParams = useSearchParams();
  const router = useRouter();
  const { plans, currentPlan, activeWorkspace } = useBillingContext();
  const { fetchWorkspaces, setActiveWorkspace } = useWorkspaceStore();

  useEffect(() => {
    api
      .get<{ available_wallet_balance: number }>('/api/v1/referrals/stats')
      .then(({ data }) => setWalletBalance(data.available_wallet_balance || 0))
      .catch(() => setWalletBalance(0));
  }, []);

  // تشخیص حالت onboarding
  const isOnboarding = searchParams.get('onboarding') === '1';
  const onboardingType = searchParams.get('type') as WorkspaceType | null;

  // نوع محیط‌کاری الان مستقیم روی همین صفحه قابل انتخاب است — پیش‌فرض از
  // query (onboarding) یا نوع محیط کاری فعلی، ولی کاربر می‌تواند تغییرش دهد
  const [selectedWorkspaceType, setSelectedWorkspaceType] = useState<WorkspaceType>(
    () => (isOnboarding && onboardingType ? onboardingType : (activeWorkspace?.type ?? 'personal')),
  );
  const workspaceType = selectedWorkspaceType;

  // در حالت غیر onboarding، خرید/ارتقا فقط برای نوع محیط‌کاری فعلی ممکن است؛
  // بقیه فقط برای مشاهده/مقایسه‌اند (تغییر نوع محیط‌کاری self-service نیست)
  const isTypeMismatch =
    !isOnboarding && !!activeWorkspace?.type && activeWorkspace.type !== workspaceType;

  const visibleTiers =
    workspaceType === 'personal'
      ? BILLING_TIER_ORDER
      : BILLING_TIER_ORDER.filter((tier) => tier !== 'free');

  const plansByTier = useMemo(() => {
    const filtered = plans.filter(
      (plan) => plan.workspace_type === workspaceType && plan.is_active,
    );
    const map = new Map<PlanTier, SubscriptionPlan>();
    filtered.forEach((plan) => map.set(plan.tier as PlanTier, plan));

    return visibleTiers.reduce<Record<PlanTier, SubscriptionPlan>>(
      (acc, tier) => {
        const fallback = {
          ...EMPTY_PLAN_BY_TIER[tier],
          workspace_type: workspaceType,
          tier,
        } as SubscriptionPlan;
        acc[tier] = map.get(tier) ?? fallback;
        return acc;
      },
      { ...EMPTY_PLAN_BY_TIER },
    );
  }, [plans, visibleTiers, workspaceType, EMPTY_PLAN_BY_TIER]);

  const getButtonLabel = (tier: PlanTier) => {
   if (pendingTier === tier) return t('workspace.billing.plans.plans.buttonLabels.processing');

   // اگر در حالت onboarding است
   if (isOnboarding) {
     if (tier === 'free') return t('workspace.billing.plans.plans.buttonLabels.onboardingFree');
     if (tier === 'growth') return t('workspace.billing.plans.plans.buttonLabels.onboardingRecommended');
     return t('workspace.billing.plans.plans.buttonLabels.select');
   }

   // اگر بسته فعلی است
   if (currentTier === tier) return t('workspace.billing.plans.plans.buttonLabels.renew');

   // اگر downgrade است
   if (
     !!currentTier &&
     BILLING_TIER_ORDER.indexOf(tier) < BILLING_TIER_ORDER.indexOf(currentTier)
   ) {
      return t('workspace.billing.plans.plans.buttonLabels.disabled');
   }

   // اگر upgrade است
   if (
     !!currentTier &&
     BILLING_TIER_ORDER.indexOf(tier) > BILLING_TIER_ORDER.indexOf(currentTier)
   ) {
     return t('workspace.billing.plans.plans.buttonLabels.upgrade');
   }

   return t('workspace.billing.plans.plans.buttonLabels.select');
 };

  const fallbackCurrent = toDefaultPlanSlugByWorkspaceType(
    activeWorkspace?.type,
  );
  // «بسته فعلی» فقط وقتی معنا دارد که تب انتخاب‌شده همان نوع محیط‌کاری واقعی باشد
  const currentTier = isTypeMismatch
    ? undefined
    : ((currentPlan?.tier as PlanTier | undefined) ??
      (workspaceType === 'personal' ? fallbackCurrent : undefined));

  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    if (paymentStatus === 'success') {
      appToast.success(t('workspace.billing.plans.plans.toasts.paymentSuccess'));
    }
    if (paymentStatus === 'failed') {
      appToast.error(t('workspace.billing.plans.plans.toasts.paymentFailed'));
    }
  }, [searchParams, t]);

  const handleCreateWorkspaceWithFreePlan = async () => {
    setPendingTier('free');
    try {
      // دریافت اطلاعات workspace از localStorage
      const name = localStorage.getItem('onboarding_workspace_name') || t('workspace.billing.plans.plans.toasts.defaultWorkspaceName');
      const type = localStorage.getItem('onboarding_workspace_type') || 'personal';
      const description = localStorage.getItem('onboarding_workspace_description') || '';
      
      // ساخت workspace
      const { data } = await api.post('/api/v1/workspaces/', {
        name,
        type,
        description,
      });
      
      // تنظیم workspace فعال
      setActiveWorkspace(data.id);
      await fetchWorkspaces({ force: true });
      
      // پاک کردن localStorage
      localStorage.removeItem('onboarding_workspace_name');
      localStorage.removeItem('onboarding_workspace_type');
      localStorage.removeItem('onboarding_workspace_description');
      
      appToast.success(t('workspace.billing.plans.plans.toasts.workspaceCreateSuccess'));

      // redirect به صفحه اتصال کانال
      router.push('/channels/connect?onboarding=1');
    } catch (e: any) {
      appToast.error(e.response?.data?.detail || t('workspace.billing.plans.plans.toasts.workspaceCreateError'));
      setPendingTier(null);
    }
  };

  const handleSelectPlan = (tier: PlanTier, plan: SubscriptionPlan) => {
    // در حالت onboarding، ابتدا workspace را بسازیم
    if (isOnboarding) {
      if (!plan.id || plan.id.startsWith('empty-')) {
        appToast.error(t('workspace.billing.plans.plans.toasts.planNotDefined'));
        return;
      }

      // برای پلن رایگان، workspace را بسازیم
      if (tier === 'free') {
        handleCreateWorkspaceWithFreePlan();
        return;
      }
      
      // برای پلن‌های پولی، به checkout برویم
      const cycle = isYearly && plan.yearly_enabled ? 'yearly' : 'monthly';
      const params = new URLSearchParams({
        plan_id: plan.id,
        cycle,
        type: 'new',
        onboarding: '1',
        workspace_type: workspaceType,
      });
      router.push(`/workspace/billing/checkout?${params.toString()}`);
      return;
    }
    
    // حالت عادی (غیر onboarding)
    if (!activeWorkspace?.id) {
      appToast.error(t('workspace.billing.plans.plans.toasts.noActiveWorkspace'));
      return;
    }

    if (isTypeMismatch) {
      appToast.error(t('workspace.billing.plans.plans.toasts.typeChangeNotAllowed'));
      return;
    }

    if (!plan.id || plan.id.startsWith('empty-')) {
     appToast.error(t('workspace.billing.plans.plans.toasts.planNotDefined'));
     return;
   }

    // جلوگیری از downgrade
    const isDowngradeAttempt =
      !!currentTier &&
      BILLING_TIER_ORDER.indexOf(tier) <
        BILLING_TIER_ORDER.indexOf(currentTier);
    
    if (isDowngradeAttempt) {
      appToast.error(t('workspace.billing.plans.plans.toasts.downgradeNotAllowed'));
      return;
    }

   const isRenew = currentTier === tier;
    const checkout_type: 'renew' | 'upgrade' = isRenew
     ? 'renew'
      : 'upgrade';

    setPendingTier(tier);
    const cycle = isYearly && plan.yearly_enabled ? 'yearly' : 'monthly';
    const params = new URLSearchParams({
      plan_id: plan.id,
      cycle,
      type: checkout_type,
    });
    router.push(`/workspace/billing/checkout?${params.toString()}`);
  };

  const features: IPlansItem[] = [
    {
      title: t('workspace.billing.plans.plans.features.maxUsers'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          toLimitLabel(plansByTier[tier].max_users),
        ]),
      ),
    },
    {
      title: t('workspace.billing.plans.plans.features.maxChannels'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          toLimitLabel(plansByTier[tier].max_channels),
        ]),
      ),
    },
    {
      title: t('workspace.billing.plans.plans.features.maxScheduledPosts'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          toLimitLabel(plansByTier[tier].max_scheduled_posts),
        ]),
      ),
    },
    {
      title: t('workspace.billing.plans.plans.features.analytics'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          getFeatureFlag(plansByTier[tier], 'analytics'),
        ]),
      ),
    },
    {
      title: t('workspace.billing.plans.plans.features.advancedScheduling'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          getFeatureFlag(plansByTier[tier], 'advanced_scheduling'),
        ]),
      ),
    },
    {
      title: t('workspace.billing.plans.plans.features.prioritySupport'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          getFeatureFlag(plansByTier[tier], 'priority_support'),
        ]),
      ),
    },
    {
      title: t('workspace.billing.plans.plans.features.customBranding'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          getFeatureFlag(plansByTier[tier], 'custom_branding'),
        ]),
      ),
    },
    {
      title: t('workspace.billing.plans.plans.features.apiAccess'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          getFeatureFlag(plansByTier[tier], 'api_access'),
        ]),
      ),
    },
    {
      title: t('workspace.billing.plans.plans.features.teamCollaboration'),
      plans: Object.fromEntries(
        visibleTiers.map((tier) => [
          tier,
          getFeatureFlag(plansByTier[tier], 'team_collaboration'),
        ]),
      ),
    },
  ];

  const renderPlanInfo = (tier: PlanTier, plan: SubscriptionPlan) => (
   <Fragment>
      <h3 className="text-lg text-mono font-medium pb-2 text-center">
       {plan.name || toTierLabel(tier, t)}
     </h3>
      <div className="text-secondary-foreground text-sm min-h-[40px] text-center">
       {toPlanDescription(plan, t)}
     </div>
      <div className="py-4 min-h-[80px] flex items-center justify-center">
       {tier === 'free' ? (
         <h4 className="text-2xl text-mono font-semibold leading-none">
           {t('workspace.billing.plans.cards.free')}
          </h4>
        ) : (
          <div className="flex flex-col gap-1">
            <div className="flex items-end gap-1.5" data-plan-type={tier}>
              <div
                className="text-2xl text-mono font-semibold leading-none"
                data-plan-price-monthly={plan.price_monthly}
                data-plan-price-yearly={plan.price_yearly}
              >
                {isYearly && plan.yearly_enabled
                  ? formatPriceToman(plan.price_yearly, t)
                  : formatPriceToman(plan.price_monthly, t)}
              </div>
              <div className="text-secondary-foreground text-xs mb-0.5">
                {isYearly && plan.yearly_enabled
                  ? t('workspace.billing.plans.cards.perYear')
                  : t('workspace.billing.plans.cards.perMonth')}
              </div>
            </div>
            {isYearly && !plan.yearly_enabled && (
              <div className="text-xs text-amber-500">
                {t('workspace.billing.plans.plans.yearlyNotAvailable')}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="min-h-[48px] flex items-end">
       <Button
         variant={
           tier === 'growth' && isOnboarding
             ? 'secondary'
             : currentTier === tier ||
               (!!currentTier &&
                 BILLING_TIER_ORDER.indexOf(tier) <
                   BILLING_TIER_ORDER.indexOf(currentTier))
             ? 'outline'
             : 'primary'
         }
         className="w-full justify-center"
          disabled={
            isTypeMismatch ||
            pendingTier === tier ||
            (!!currentTier &&
              BILLING_TIER_ORDER.indexOf(tier) <
                BILLING_TIER_ORDER.indexOf(currentTier))
          }
         onClick={() => handleSelectPlan(tier, plan)}
       >
          {getButtonLabel(tier)}
        </Button>
      </div>
    </Fragment>
  );

  const renderFeatureDetail = (detail: string | boolean) => {
    if (typeof detail === 'boolean') {
      return detail ? (
        <Check className="text-green-500 text-lg" />
      ) : (
        <span className="text-muted-foreground">-</span>
      );
    }
    return <div className="text-foreground text-sm">{detail}</div>;
  };

  return (
    <div className="flex flex-col gap-5">
      {walletBalance > 0 && (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm">
          <Gift className="size-4 text-primary" />
          <span>
            {t('workspace.billing.plans.plans.walletCreditBefore')}{' '}
            <strong>
              {t('workspace.billing.plans.plans.walletCreditAmount', {
                amount: walletBalance.toLocaleString('fa-IR'),
              })}
            </strong>{' '}
            {t('workspace.billing.plans.plans.walletCreditSuffix')}
          </span>
        </div>
      )}

      <WorkspaceTypeSelector
        value={selectedWorkspaceType}
        onChange={setSelectedWorkspaceType}
        currentType={activeWorkspace?.type}
      />

      {/* موبایل: کارت‌های استک‌شده — جدول مقایسه‌ای عریض روی صفحه کوچک تجربه بدی می‌دهد */}
      <div className="sm:hidden">
        <PlanCardsMobile
          tiers={visibleTiers}
          plansByTier={plansByTier}
          features={features}
          currentTier={currentTier}
          isYearly={isYearly}
          isOnboarding={isOnboarding}
          pendingTier={pendingTier}
          disabled={isTypeMismatch}
          getButtonLabel={getButtonLabel}
          onSelectPlan={handleSelectPlan}
        />
      </div>

      <div className="hidden overflow-x-auto sm:block">
    <Table
      className="table-fixed border-separate border-spacing-0 mt-3 min-w-[840px] rounded-xl
      [&_tr:nth-of-type(2)>td]:border-t"
    >
      <TableBody>
        <TableRow className="*:border-border [&:has(td):hover]:bg-transparent">
          <TableCell className="border-b-0! align-bottom p-5! pt-7.5! pb-6!">
            <div className="flex items-center space-x-2">
              <Switch
                size="sm"
                checked={isYearly}
                onCheckedChange={setIsYearly}
              />
              <Label className="text-sm">{t('workspace.billing.plans.plans.annualBillingLabel')}</Label>
            </div>
          </TableCell>

          {visibleTiers.map((tier, index) => {
            const plan = plansByTier[tier];
            const isCurrent = currentTier === tier;
            const isFirst = index === 0;
            const isLast = index === visibleTiers.length - 1;
            const positionClasses = [
              'relative!',
              'border-b-0! border-t ltr:border-l rtl:border-s p-5! pt-7.5!',
              isFirst ? 'ltr:rounded-tl-xl rtl:rounded-tr-xl' : '',
              isCurrent ? 'bg-muted/40 dark:bg-coal-100' : '',
              isLast ? 'ltr:rounded-tr-xl rtl:rounded-tl-xl border-e' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <TableCell key={tier} className={positionClasses}>
                {isCurrent && !isOnboarding && (
                  <Badge
                    variant="success"
                    appearance="light"
                    className="absolute top-0 start-1/2 rtl:translate-x-1/2 -translate-x-1/2 -translate-y-1/2"
                  >
                    {t('workspace.billing.plans.cards.currentBadge')}
                  </Badge>
                )}
                {renderPlanInfo(tier, plan)}
              </TableCell>
            );
          })}
        </TableRow>

        {features.map((feature, rowIndex) => (
          <TableRow
            key={rowIndex}
            className="*:border-border hover:bg-transparent"
          >
            <TableCell className="border-s border-b px-5! py-3.5! sticky start-0 bg-background z-10">
              <div className="text-mono text-sm leading-none font-medium">
                {feature.title}
              </div>
            </TableCell>
            {visibleTiers.map((tier, index) => {
              const isCurrentTier = currentTier === tier;
              const isLastTier = index === visibleTiers.length - 1;
              const cellClass = [
                'border-b border-s px-5! py-3.5!',
                isLastTier ? 'border-e' : '',
                isCurrentTier && !isOnboarding ? 'bg-muted/40 dark:bg-coal-100' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <TableCell
                  key={`${feature.title}-${tier}`}
                  className={cellClass}
                >
                  {renderFeatureDetail(feature.plans[tier])}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
      </div>
    </div>
  );
};

export { Plans, type IPlansItem };
