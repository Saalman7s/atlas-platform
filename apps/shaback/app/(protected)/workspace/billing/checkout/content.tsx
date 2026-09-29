// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-client/checkout/order-summary/content.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import type { SubscriptionPlan } from '@/types';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { api } from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { appToast } from '@/components/common/app-toast';
import {
  BillingDataProvider,
  useBillingContext,
} from '@/app/(protected)/workspace/billing/shared/billing-context';
import {
  BILLING_TIER_ORDER,
  formatPriceToman,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';
import { GatewaySelect } from './components/gateway-select';
import { PlanSummary } from './components/plan-summary';
import { CheckoutSteps } from './steps';

type CheckoutType = 'renew' | 'upgrade' | 'downgrade';

interface CheckoutPricingPreview {
  base_amount: number;
  referral_discount_amount: number;
  referral_credit_amount: number;
  amount: number;
}

export function CheckoutContent() {
  return (
    <BillingDataProvider>
      <CheckoutContentInner />
    </BillingDataProvider>
  );
}

function CheckoutContentInner() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { plans, activeWorkspace, currentPlan, isLoading } =
    useBillingContext();

  const planId = searchParams.get('plan_id');
  const isYearly = searchParams.get('cycle') === 'yearly';
  const checkoutType = (searchParams.get('type') ?? 'upgrade') as CheckoutType;
  const isOnboarding = searchParams.get('onboarding') === '1';
  const workspaceType = searchParams.get('workspace_type') || 'personal';

  const [selectedGateway, setSelectedGateway] = useState('zibal');
  const [isPending, setIsPending] = useState(false);
  const [pricingPreview, setPricingPreview] = useState<CheckoutPricingPreview | null>(null);

  const selectedPlan: SubscriptionPlan | null =
    plans.find((p) => p.id === planId) ?? null;

  // مبلغ واقعی قابل پرداخت (با احتساب تخفیف/اعتبار معرفی دوستان و prorate ارتقا)
  // را قبل از رفتن به درگاه پیش‌نمایش می‌کند — فقط برای محیط کاری موجود
  // (در onboarding هنوز workspace ساخته نشده، پیش‌نمایش امکان‌پذیر نیست)
  useEffect(() => {
    if (isOnboarding || !activeWorkspace?.id || !selectedPlan || selectedPlan.tier === 'free') {
      setPricingPreview(null);
      return;
    }
    let cancelled = false;
    api
      .get<CheckoutPricingPreview>(
        `/api/v1/workspaces/${activeWorkspace.id}/billing/checkout/preview`,
        {
          params: {
            plan_id: selectedPlan.id,
            checkout_type: checkoutType,
            billing_cycle: isYearly && selectedPlan.yearly_enabled ? 'yearly' : 'monthly',
          },
        },
      )
      .then(({ data }) => {
        if (!cancelled) setPricingPreview(data);
      })
      .catch(() => {
        if (!cancelled) setPricingPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOnboarding, activeWorkspace?.id, selectedPlan, checkoutType, isYearly]);

  // اگر پلن انتخابی free باشد مستقیم ثبت کن
  useEffect(() => {
    if (!selectedPlan || isPending) return;
    if (selectedPlan.tier === 'free' && activeWorkspace?.id) {
      setIsPending(true);
      api
        .put(`/api/v1/workspaces/${activeWorkspace.id}`, {
          subscription_plan_id: selectedPlan.id,
        })
        .then(() => {
          appToast.success(t('workspace.billing.checkout.content.updateSuccess'));
          router.push('/workspace/billing/basic?payment=success');
        })
        .catch(() => {
          appToast.error(t('workspace.billing.checkout.content.updateError'));
          setIsPending(false);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlan?.id]);

  const handleConfirm = async () => {
    if (!selectedPlan) return;
    
    // در حالت onboarding باید ابتدا workspace بسازیم
    if (isOnboarding) {
      setIsPending(true);
      try {
        // دریافت اطلاعات workspace از localStorage
        const workspaceName = localStorage.getItem('onboarding_workspace_name') || t('workspace.billing.checkout.content.defaultWorkspaceName');
        const workspaceDescription = localStorage.getItem('onboarding_workspace_description') || '';
        
        // ساخت workspace با پلن انتخابی
        const { data: workspace } = await api.post('/api/v1/workspaces/', {
          name: workspaceName,
          description: workspaceDescription,
          type: workspaceType,
          subscription_plan_id: selectedPlan.id,
        });
        
        // پاک کردن localStorage
        localStorage.removeItem('onboarding_workspace_name');
        localStorage.removeItem('onboarding_workspace_description');
        
        // شروع فرآیند پرداخت
        const { data: paymentData } = await api.post<{ payment_url: string }>(
          `/api/v1/workspaces/${workspace.id}/billing/checkout`,
          {
            plan_id: selectedPlan.id,
            billing_cycle: isYearly && selectedPlan.yearly_enabled ? 'yearly' : 'monthly',
            gateway: selectedGateway,
            checkout_type: 'new',
          },
        );
        
        if (!paymentData?.payment_url) {
          appToast.error(t('workspace.billing.checkout.content.paymentUrlMissing'));
          setIsPending(false);
          return;
        }

        window.location.href = paymentData.payment_url;
      } catch (err: any) {
        let message = t('workspace.billing.checkout.content.onboardingGenericError');
        if (err?.response?.data?.detail) {
          const detail = err.response.data.detail;
          if (Array.isArray(detail)) {
            message = detail.map((e: any) => e.msg || e).join(', ');
          } else if (typeof detail === 'string') {
            message = detail;
          }
        }
        appToast.error(message);
        setIsPending(false);
      }
      return;
    }
    
    // حالت عادی (workspace موجود است)
    if (!activeWorkspace?.id) return;

    setIsPending(true);
    try {
      const { data } = await api.post<{ payment_url: string }>(
        `/api/v1/workspaces/${activeWorkspace.id}/billing/checkout`,
        {
          plan_id: selectedPlan.id,
          billing_cycle:
            isYearly && selectedPlan.yearly_enabled ? 'yearly' : 'monthly',
          gateway: selectedGateway,
          checkout_type: checkoutType,
        },
      );
      if (!data?.payment_url) {
        appToast.error(t('workspace.billing.checkout.content.paymentUrlMissing'));
        setIsPending(false);
        return;
      }
      window.location.href = data.payment_url;
    } catch (err: any) {
      let message = t('workspace.billing.checkout.content.genericCheckoutError');
      if (err?.response?.data?.detail) {
        const detail = err.response.data.detail;
        if (Array.isArray(detail)) {
          message = detail.map((e: any) => e.msg || e).join(', ');
        } else if (typeof detail === 'string') {
          message = detail;
        }
      }
      appToast.error(message);
      setIsPending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoaderCircle className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!selectedPlan) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-secondary-foreground">
          {t('workspace.billing.checkout.content.planNotFound')}{' '}
          <Button
            variant="ghost"
            onClick={() => router.push('/workspace/billing/plans')}
          >
            {t('workspace.billing.checkout.content.backToPlans')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const cycle = isYearly && selectedPlan.yearly_enabled ? 'yearly' : 'monthly';
  const rawPrice =
    cycle === 'yearly' ? selectedPlan.price_yearly : selectedPlan.price_monthly;
  // مبلغ نمایش‌داده‌شده همان مبلغی است که واقعاً پرداخت می‌شود (با تخفیف/اعتبار/prorate)
  const price = pricingPreview?.amount ?? rawPrice;
  const currentTier = currentPlan?.tier;
  const selectedTier = selectedPlan.tier as (typeof BILLING_TIER_ORDER)[number];
  
  // تعیین متن دکمه
  let actionLabel = t('workspace.billing.checkout.content.actionLabels.changePlan');
  if (isOnboarding) {
    actionLabel = t('workspace.billing.checkout.content.actionLabels.activatePlan');
  } else if (checkoutType === 'renew') {
    actionLabel = t('workspace.billing.checkout.content.actionLabels.renewPlan');
  } else if (currentTier && BILLING_TIER_ORDER.indexOf(selectedTier) > BILLING_TIER_ORDER.indexOf(currentTier as (typeof BILLING_TIER_ORDER)[number])) {
    actionLabel = t('workspace.billing.checkout.content.actionLabels.upgradePlan');
  }

  return (
    <>
      <CheckoutSteps currentStep={1} />
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-9 mb-5 lg:mb-10">
        {/* ستون چپ: انتخاب درگاه */}
        <div className="xl:col-span-2 space-y-5">
          <GatewaySelect
            selected={selectedGateway}
            onSelect={setSelectedGateway}
          />

          <div className="flex justify-between items-center flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => {
                const params = new URLSearchParams();
                if (isOnboarding) {
                  params.set('onboarding', '1');
                  params.set('type', workspaceType);
                }
                router.push(`/workspace/billing/plans?${params.toString()}`);
              }}
              disabled={isPending}
            >
              <ArrowRight className="size-4" />
              {t('workspace.billing.checkout.content.backToPlans')}
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirm}
              disabled={isPending || !selectedGateway}
            >
              {isPending ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" />
                  {t('workspace.billing.checkout.content.transferring')}
                </>
              ) : (
                t('workspace.billing.checkout.content.priceCta', {
                  action: actionLabel,
                  price: formatPriceToman(price, t),
                })
              )}
            </Button>
          </div>
        </div>

        {/* ستون راست: خلاصه پلن */}
        <div className="xl:col-span-1">
          <PlanSummary plan={selectedPlan} isYearly={isYearly} pricingPreview={pricingPreview} />
        </div>
      </div>
    </>
  );
}
