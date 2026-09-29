'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { SquarePlus } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBillingContext } from '@/app/(protected)/workspace/billing/shared/billing-context';

interface IPaymentMethodsItem {
  logo: string;
  darkLogo?: string;
  title: string;
  description: string;
  active: boolean;
  comingSoon: boolean;
}

type IPaymentMethodsItems = Array<IPaymentMethodsItem>;

const PaymentMethods = () => {
  const { t } = useTranslation();
  const { paymentSummary, paymentMethods } = useBillingContext();

  const items: IPaymentMethodsItems = paymentMethods.map((method) => ({
    logo: method.icon_light?.replace('/media/brand-logos/', '') || 'ideal.svg',
    darkLogo: method.icon_dark?.replace('/media/brand-logos/', '') || undefined,
    title: method.title,
    description: method.available
      ? t('workspace.billing.basic.paymentMethods.descriptionWithCycle', {
          description: method.description,
          cycle: paymentSummary.cycleLabel,
        })
      : method.description,
    active: method.active,
    comingSoon: method.coming_soon,
  }));

  if (items.length === 0) {
    items.push(
      {
        logo: 'zibal.svg',
        darkLogo: 'zibal-dark.svg',
        title: paymentSummary.gateway || t('workspace.billing.basic.paymentMethods.defaultGatewayTitle'),
        description: t('workspace.billing.basic.paymentMethods.defaultGatewayDescription', {
          cycle: paymentSummary.cycleLabel,
        }),
        active: true,
        comingSoon: false,
      },
      {
        logo: 'visa.svg',
        title: t('workspace.billing.basic.paymentMethods.cardToCardTitle'),
        description: t('workspace.billing.basic.paymentMethods.cardToCardDescription'),
        active: false,
        comingSoon: true,
      },
      {
        logo: 'eitaa.svg',
        title: t('workspace.billing.basic.paymentMethods.eitaaWalletTitle'),
        description: t('workspace.billing.basic.paymentMethods.eitaaWalletDescription'),
        active: false,
        comingSoon: true,
      },
    );
  }

  const renderItem = (item: IPaymentMethodsItem, index: number) => {
    return (
      <div
        key={index}
        className={cn(
          'relative flex items-center justify-between border border-border rounded-xl gap-2 px-4 py-4 bg-secondary-clarity overflow-hidden',
          item.comingSoon && 'opacity-95',
        )}
      >
        <div className="flex items-center gap-3.5">
          <img
            src={toAbsoluteUrl(`/media/brand-logos/${item.logo}`)}
            className={cn('w-10 shrink-0', item.darkLogo && 'dark:hidden')}
            alt="payment-logo"
          />
          {item.darkLogo && (
            <img
              src={toAbsoluteUrl(`/media/brand-logos/${item.darkLogo}`)}
              className="w-10 shrink-0 hidden dark:block"
              alt="payment-logo-dark"
            />
          )}
          <div className="flex flex-col">
            <Link
              href="#"
              className="text-sm font-medium text-mono hover:text-primary-active mb-px"
            >
              {item.title}
            </Link>
            <span className="text-sm text-secondary-foreground">
              {item.description}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-5">
          {item.active && (
            <Badge variant="success" appearance="light">
              {t('workspace.billing.basic.paymentMethods.primaryMethodBadge')}
            </Badge>
          )}
          {!item.active && item.comingSoon && (
            <Badge variant="secondary" appearance="light">
              {t('workspace.billing.basic.paymentMethods.comingSoonBadge')}
            </Badge>
          )}
          <div className="flex gap-0.5"></div>
        </div>
        {item.comingSoon && (
          <div className="absolute inset-0 bg-background/35 backdrop-blur-[1px] pointer-events-none flex items-center justify-center">
            <span className="text-xs font-semibold text-mono px-2.5 py-1 rounded-md bg-background/80 border border-border">
              {t('workspace.billing.basic.paymentMethods.comingSoonBadge')}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <Card className="grow">
      <CardHeader>
        <CardTitle>{t('workspace.billing.basic.paymentMethods.cardTitle')}</CardTitle>
        <Button variant="outline" disabled>
          <SquarePlus size={16} />
          {t('workspace.billing.basic.paymentMethods.addNewMethod')}
        </Button>
      </CardHeader>
      <CardContent className="lg:pb-7.5">
        <div className="grid gap-5">
          {items.map((item, index) => {
            return renderItem(item, index);
          })}
          {items.length === 0 && (
            <div className="text-sm text-secondary-foreground text-center py-6">
              {t('workspace.billing.basic.paymentMethods.empty')}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export { PaymentMethods, type IPaymentMethodsItem, type IPaymentMethodsItems };
