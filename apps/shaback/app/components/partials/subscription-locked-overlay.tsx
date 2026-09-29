'use client';

import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';

interface SubscriptionLockedOverlayProps {
  children: React.ReactNode;
}

export function SubscriptionLockedOverlay({ children }: SubscriptionLockedOverlayProps) {
  const { t } = useTranslation();
  return (
    <div className="relative">
      <div aria-hidden="true" className="pointer-events-none select-none blur-sm opacity-60">
        {children}
      </div>

      <div className="absolute inset-0 z-30 flex items-start justify-center overflow-y-auto bg-background/40 pt-16 backdrop-blur-[1px] sm:pt-24">
        <div className="mx-4 flex w-full max-w-[420px] flex-col items-center rounded-xl border border-border bg-background p-6 text-center shadow-lg sm:p-8">
          <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-destructive/10">
            <LockKeyhole className="size-7 text-destructive" />
          </div>

          <img
            src={toAbsoluteUrl('/media/illustrations/23.svg')}
            className="mb-5 max-h-[120px] dark:hidden"
            alt=""
          />
          <img
            src={toAbsoluteUrl('/media/illustrations/23-dark.svg')}
            className="mb-5 hidden max-h-[120px] dark:block"
            alt=""
          />

          <h3 className="mb-2 text-lg font-medium text-mono">{t('partials.subscriptionLockedOverlay.heading')}</h3>
          <p className="mb-6 text-sm text-secondary-foreground">
            {t('partials.subscriptionLockedOverlay.description')}
          </p>

          <div className="flex w-full flex-col gap-2.5">
            <Button asChild className="w-full">
              <Link href="/workspace/billing/plans">{t('partials.subscriptionLockedOverlay.renewButton')}</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/workspace/billing">{t('partials.subscriptionLockedOverlay.billingButton')}</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
