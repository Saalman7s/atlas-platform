// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-client/checkout/order-summary/components/order.tsx
'use client';

import { useTranslation } from 'react-i18next';
import type { SubscriptionPlan } from '@/types';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  formatPriceToman,
  toBillingCycleLabel,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';

interface CheckoutPricingPreview {
  base_amount: number;
  referral_discount_amount: number;
  referral_credit_amount: number;
  amount: number;
}

interface PlanSummaryProps {
  plan: SubscriptionPlan;
  isYearly: boolean;
  pricingPreview?: CheckoutPricingPreview | null;
}

export function PlanSummary({ plan, isYearly, pricingPreview }: PlanSummaryProps) {
  const { t } = useTranslation();
  const cycle = isYearly && plan.yearly_enabled ? 'yearly' : 'monthly';
  const price = pricingPreview?.amount ?? (cycle === 'yearly' ? plan.price_yearly : plan.price_monthly);
  const baseAmount = pricingPreview?.base_amount ?? (cycle === 'yearly' ? plan.price_yearly : plan.price_monthly);
  const cycleLabel = toBillingCycleLabel(cycle, t);
  const hasReferralBenefit =
    !!pricingPreview &&
    (pricingPreview.referral_discount_amount > 0 || pricingPreview.referral_credit_amount > 0);

  const items = [
    { label: t('workspace.billing.checkout.planSummary.rows.plan'), value: plan.name },
    {
      label: t('workspace.billing.checkout.planSummary.rows.workspaceType'),
      value:
        plan.workspace_type === 'organization'
          ? t('workspace.shared.types.organization')
          : plan.workspace_type === 'team'
            ? t('workspace.shared.types.team')
            : t('workspace.shared.types.personal'),
    },
    { label: t('workspace.billing.checkout.planSummary.rows.maxUsers'), value: plan.max_users.toLocaleString('fa-IR') },
    {
      label: t('workspace.billing.checkout.planSummary.rows.maxChannels'),
      value: plan.max_channels.toLocaleString('fa-IR'),
    },
    { label: t('workspace.billing.checkout.planSummary.rows.billingCycle'), value: cycleLabel },
  ];

  return (
    <Card className="bg-accent/50 sticky top-4">
      <CardHeader className="px-5">
        <CardTitle>{t('workspace.billing.checkout.planSummary.cardTitle')}</CardTitle>
        <Badge variant="primary" appearance="light">
          {plan.name}
        </Badge>
      </CardHeader>

      <CardContent className="px-5 py-4 space-y-2.5">
        {items.map((item, index) => (
          <div key={index} className="flex justify-between items-center">
            <span className="text-sm text-secondary-foreground">
              {item.label}
            </span>
            <span className="text-sm font-medium text-mono">{item.value}</span>
          </div>
        ))}
        <Separator className="my-2" />
        <div className="flex justify-between items-center">
          <span className="text-sm text-secondary-foreground">{t('workspace.billing.checkout.planSummary.amount')}</span>
          <span className="text-sm font-medium text-mono">
            {formatPriceToman(baseAmount, t)}
          </span>
        </div>
        {cycle === 'yearly' && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-secondary-foreground">
              {t('workspace.billing.checkout.planSummary.yearlyDiscount')}
            </span>
            <span className="text-sm font-medium text-green-600">
              {formatPriceToman(plan.price_monthly * 12 - plan.price_yearly, t)}
            </span>
          </div>
        )}
        {hasReferralBenefit && pricingPreview!.referral_discount_amount > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-secondary-foreground">{t('workspace.billing.checkout.planSummary.referralDiscount')}</span>
            <span className="text-sm font-medium text-green-600">
              -{formatPriceToman(pricingPreview!.referral_discount_amount, t)}
            </span>
          </div>
        )}
        {hasReferralBenefit && pricingPreview!.referral_credit_amount > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-secondary-foreground">{t('workspace.billing.checkout.planSummary.walletCredit')}</span>
            <span className="text-sm font-medium text-green-600">
              -{formatPriceToman(pricingPreview!.referral_credit_amount, t)}
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex justify-between items-center px-5 border-t border-border pt-4">
        <span className="text-sm text-secondary-foreground">{t('workspace.billing.checkout.planSummary.total')}</span>
        <span className="text-base font-semibold text-mono">
          {formatPriceToman(price, t)}
        </span>
      </CardFooter>
    </Card>
  );
}
