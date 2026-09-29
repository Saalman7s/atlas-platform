// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-client/checkout/payment-method/components/payment.tsx
'use client';

import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';

interface GatewayItem {
  key: string;
  logo: string;
  darkLogo?: string;
  title: string;
  description: string;
  available: boolean;
}

interface GatewaySelectProps {
  selected: string;
  onSelect: (gateway: string) => void;
}

const getDefaultGateways = (t: TFunction): GatewayItem[] => [
  {
    key: 'zibal',
    logo: 'zibal.svg',
    darkLogo: 'zibal-dark.svg',
    title: t('workspace.billing.checkout.gatewaySelect.defaults.zibal.title'),
    description: t('workspace.billing.checkout.gatewaySelect.defaults.zibal.description'),
    available: true,
  },
  {
    key: 'card_to_card',
    logo: 'visa.svg',
    title: t('workspace.billing.checkout.gatewaySelect.defaults.cardToCard.title'),
    description: t('workspace.billing.checkout.gatewaySelect.defaults.cardToCard.description'),
    available: false,
  },
  {
    key: 'eitaa_wallet',
    logo: 'eitaa.svg',
    title: t('workspace.billing.checkout.gatewaySelect.defaults.eitaaWallet.title'),
    description: t('workspace.billing.checkout.gatewaySelect.defaults.eitaaWallet.description'),
    available: false,
  },
];

export function GatewaySelect({ selected, onSelect }: GatewaySelectProps) {
  const { t } = useTranslation();
  const { paymentMethods } = useBillingContext();

  const gateways: GatewayItem[] =
    paymentMethods.length > 0
      ? paymentMethods.map((m) => ({
          key: m.key,
          logo: m.icon_light?.replace('/media/brand-logos/', '') || 'zibal.svg',
          darkLogo: m.icon_dark?.replace('/media/brand-logos/', '') || undefined,
          title: m.title,
          description: m.description,
          available: m.available && !m.coming_soon,
        }))
      : getDefaultGateways(t);

  return (
    <Card>
      <CardHeader className="px-5">
        <CardTitle>{t('workspace.billing.checkout.gatewaySelect.cardTitle')}</CardTitle>
      </CardHeader>
      <CardContent className="px-5 pb-6 grid gap-3">
        {gateways.map((gw) => (
          <div
            key={gw.key}
            onClick={() => gw.available && onSelect(gw.key)}
            className={cn(
              'relative flex items-center gap-4 rounded-xl border px-4 py-4 transition-colors',
              gw.available
                ? 'cursor-pointer hover:border-primary/40'
                : 'cursor-not-allowed opacity-60',
              selected === gw.key
                ? 'border-primary bg-primary/5'
                : 'border-border bg-secondary-clarity',
            )}
          >
            {/* radio indicator */}
            <div className={cn(
              'size-4 rounded-full border-2 shrink-0 transition-colors',
              selected === gw.key ? 'border-primary bg-primary' : 'border-muted-foreground',
            )} />

            <img
              src={toAbsoluteUrl(`/media/brand-logos/${gw.logo}`)}
              className={cn('w-10 shrink-0', gw.darkLogo && 'dark:hidden')}
              alt={gw.title}
            />
            {gw.darkLogo && (
              <img
                src={toAbsoluteUrl(`/media/brand-logos/${gw.darkLogo}`)}
                className="w-10 shrink-0 hidden dark:block"
                alt={gw.title}
              />
            )}

            <div className="flex flex-col gap-0.5 grow">
              <span className="text-sm font-medium text-mono">{gw.title}</span>
              <span className="text-xs text-secondary-foreground">{gw.description}</span>
            </div>

            {selected === gw.key && (
              <Badge variant="success" appearance="light">{t('workspace.billing.checkout.gatewaySelect.selected')}</Badge>
            )}
            {!gw.available && (
              <Badge variant="secondary" appearance="light">{t('workspace.billing.checkout.gatewaySelect.comingSoon')}</Badge>
            )}

            {!gw.available && (
              <div className="absolute inset-0 rounded-xl bg-background/30 backdrop-blur-[1px] pointer-events-none" />
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
