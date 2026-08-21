'use client';

import { Check } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { useAccount } from '@/hooks/useAPI';
import { Badge } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { ContentLoader } from '@atlas/ui';

interface PricingPlan {
  plan: string;
  nameFa: string;
  descriptionFa: string | null;
  priceTomanAnnual: number | null;
  diskQuotaMb: number;
  bandwidthMb: number;
  sitesLimit: number;
  features: string[] | null;
}

function formatMB(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(0)} گیگابایت`;
  }
  return `${mb} مگابایت`;
}

function formatPriceToman(price: number | null): string {
  if (price === null) return 'تماس بگیرید';
  return `${price.toLocaleString('fa-IR')} تومان`;
}

const Plans = () => {
  const { data: plansData, isLoading } = useQuery<{ plans: PricingPlan[] }>({
    queryKey: ['pricing-plans'],
    queryFn: async () => {
      const response = await apiFetch('/api/plans');
      if (!response.ok) throw new Error('خطا در دریافت پلن‌ها');
      return response.json();
    },
  });

  const { data: account } = useAccount();
  const currentPlan: string | undefined = account?.subscription?.plan;

  if (isLoading || !plansData) {
    return <ContentLoader className="mt-[10%]" />;
  }

  const plans = plansData.plans;

  return (
    <div className="grid gap-5 lg:gap-7.5 lg:grid-cols-4">
      {plans.map((plan) => {
        const isCurrent = plan.plan === currentPlan;
        return (
          <div
            key={plan.plan}
            className="relative flex flex-col gap-4 rounded-xl border border-border bg-background p-5"
          >
            {isCurrent && (
              <Badge
                variant="success"
                appearance="light"
                className="absolute top-0 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2"
              >
                پلن فعلی
              </Badge>
            )}

            <div>
              <h3 className="text-lg text-mono font-medium pb-2">{plan.nameFa}</h3>
              <div className="text-secondary-foreground text-sm">
                {plan.descriptionFa}
              </div>
            </div>

            <div className="py-2">
              <h4 className="text-2xl text-mono font-semibold leading-none">
                {formatPriceToman(plan.priceTomanAnnual)}
              </h4>
              {plan.priceTomanAnnual !== null && (
                <div className="text-secondary-foreground text-xs mt-1">در سال</div>
              )}
            </div>

            <ul className="flex flex-col gap-2 text-sm text-foreground">
              <li className="flex items-center gap-2">
                <Check className="text-green-500 w-4 h-4 shrink-0" />
                فضای هاست {formatMB(plan.diskQuotaMb)}
              </li>
              <li className="flex items-center gap-2">
                <Check className="text-green-500 w-4 h-4 shrink-0" />
                پهنای باند {formatMB(plan.bandwidthMb)} در ماه
              </li>
              <li className="flex items-center gap-2">
                <Check className="text-green-500 w-4 h-4 shrink-0" />
                {plan.sitesLimit >= 999999 ? 'تعداد سایت نامحدود' : `تا ${plan.sitesLimit.toLocaleString('fa-IR')} سایت`}
              </li>
              {(plan.features ?? []).map((feature) => (
                <li key={feature} className="flex items-center gap-2">
                  <Check className="text-green-500 w-4 h-4 shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-2">
              <Button
                variant={isCurrent ? 'outline' : 'primary'}
                className="w-full justify-center"
                disabled={isCurrent}
              >
                {isCurrent ? 'پلن فعلی شما' : 'ارتقا'}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export { Plans };
