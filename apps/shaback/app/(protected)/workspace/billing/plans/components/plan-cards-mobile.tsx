'use client';

import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import type { SubscriptionPlan } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  formatPriceToman,
  toPlanDescription,
  toTierLabel,
  type BillingPlanTier,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';
import type { IPlansItem } from './plans';

interface PlanCardsMobileProps {
  tiers: readonly BillingPlanTier[];
  plansByTier: Record<BillingPlanTier, SubscriptionPlan>;
  features: IPlansItem[];
  currentTier?: BillingPlanTier;
  isYearly: boolean;
  isOnboarding: boolean;
  pendingTier: BillingPlanTier | null;
  disabled?: boolean;
  getButtonLabel: (tier: BillingPlanTier) => string;
  onSelectPlan: (tier: BillingPlanTier, plan: SubscriptionPlan) => void;
}

export function PlanCardsMobile({
  tiers,
  plansByTier,
  features,
  currentTier,
  isYearly,
  isOnboarding,
  pendingTier,
  disabled,
  getButtonLabel,
  onSelectPlan,
}: PlanCardsMobileProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4">
      {tiers.map((tier) => {
        const plan = plansByTier[tier];
        const isCurrent = currentTier === tier;
        const tierIndex = tiers.indexOf(tier);
        const currentIndex = currentTier ? tiers.indexOf(currentTier) : -1;
        const isDowngrade = currentIndex >= 0 && tierIndex < currentIndex;

        return (
          <Card
            key={tier}
            className={isCurrent ? 'border-primary shadow-sm shadow-primary/10' : ''}
          >
            <CardContent className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold text-mono">
                  {plan.name || toTierLabel(tier, t)}
                </h3>
                {isCurrent && !isOnboarding && (
                  <Badge variant="success" appearance="light">
                    {t('workspace.billing.plans.cards.currentBadge')}
                  </Badge>
                )}
              </div>

              <p className="mb-3 text-sm text-secondary-foreground">
                {toPlanDescription(plan, t)}
              </p>

              <div className="mb-4 flex items-end gap-1.5">
                {tier === 'free' ? (
                  <span className="text-2xl font-semibold text-mono">{t('workspace.billing.plans.cards.free')}</span>
                ) : (
                  <>
                    <span className="text-2xl font-semibold text-mono">
                      {isYearly && plan.yearly_enabled
                        ? formatPriceToman(plan.price_yearly, t)
                        : formatPriceToman(plan.price_monthly, t)}
                    </span>
                    <span className="mb-0.5 text-xs text-secondary-foreground">
                      {isYearly && plan.yearly_enabled
                        ? t('workspace.billing.plans.cards.perYear')
                        : t('workspace.billing.plans.cards.perMonth')}
                    </span>
                  </>
                )}
              </div>

              <ul className="mb-4 space-y-1.5">
                {features.map((feature) => {
                  const detail = feature.plans[tier];
                  if (detail === false || detail === '-') return null;
                  return (
                    <li key={feature.title} className="flex items-center gap-2 text-xs">
                      <Check className="size-3.5 shrink-0 text-green-500" />
                      <span className="text-foreground">
                        {feature.title}
                        {typeof detail === 'string' && detail !== '-' ? ` — ${detail}` : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <Button
                variant={isCurrent || isDowngrade ? 'outline' : 'primary'}
                className="w-full justify-center"
                disabled={disabled || pendingTier === tier || isDowngrade}
                onClick={() => onSelectPlan(tier, plan)}
              >
                {getButtonLabel(tier)}
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
