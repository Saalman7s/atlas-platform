'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
  HighlightedPosts,
  HighlightedPostsItems,
} from '@/app/components/partials/common/highlighted-posts';
import { BadgePercent, CheckCircle2, Package2, ReceiptText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  BillingDataProvider,
  useBillingContext,
} from '@/app/(protected)/workspace/billing/shared/billing-context';
import { BillingSummary } from '@/app/(protected)/workspace/billing/shared/components/billing-summary';
import {
  toBillingPageByWorkspaceType,
  toWorkspaceTypeLabel,
} from '@/app/(protected)/workspace/billing/shared/billing-utils';
import { Details, Invoicing, PaymentMethods, Plan } from './components';

export function AccountBasicContent() {
  return (
    <BillingDataProvider>
      <AccountBasicContentInner />
    </BillingDataProvider>
  );
}

function AccountBasicContentInner() {
  const { t } = useTranslation();
  const router = useRouter();
  const { activeWorkspace, currentPlan } = useBillingContext();
  const searchParams = useSearchParams();
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [isOnboarding, setIsOnboarding] = useState(false);

  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    const onboardingParam = searchParams.get('onboarding');
    
    if (paymentStatus === 'success') {
      setShowSuccessDialog(true);
      setIsOnboarding(onboardingParam === '1');
    }
  }, [searchParams]);

  const handleConnectChannel = () => {
    setShowSuccessDialog(false);
    router.push('/channels/connect?onboarding=1');
  };

  const posts: HighlightedPostsItems = [
    {
      icon: BadgePercent,
      title: t('workspace.billing.basic.content.highlights.plans.title'),
      summary: t('workspace.billing.basic.content.highlights.plans.summary'),
      path: '/workspace/billing/plans',
    },
    {
      icon: Package2,
      title: t('workspace.billing.basic.content.highlights.management.title'),
      summary: t('workspace.billing.basic.content.highlights.management.summary'),
      path: '/workspace/billing/basic',
    },
    {
      icon: ReceiptText,
      title: t('workspace.billing.basic.content.highlights.history.title'),
      summary: t('workspace.billing.basic.content.highlights.history.summary'),
      path: '/workspace/billing/history',
    },
  ];

  const isOrganization = activeWorkspace?.type === 'organization';

  return (
    <>
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-success/10">
                <CheckCircle2 className="w-10 h-10 text-success" />
              </div>
              <DialogTitle className="text-center text-xl">
                {t('workspace.billing.basic.content.successDialog.title')}
              </DialogTitle>
            </div>
          </DialogHeader>
          <DialogBody className="py-2">
            <div className="text-center space-y-3">
              <p className="text-secondary-foreground">
                {t('workspace.billing.basic.content.successDialog.description')}
              </p>
              {currentPlan && (
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="text-sm text-secondary-foreground mb-1">
                    {t('workspace.billing.basic.content.successDialog.activePlanLabel')}
                  </div>
                  <div className="text-lg font-semibold text-foreground">
                    {currentPlan.name}
                  </div>
                </div>
              )}
            </div>
          </DialogBody>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            {isOnboarding ? (
              <>
                <DialogClose asChild>
                  <Button variant="outline" className="w-full sm:w-auto">
                    {t('workspace.billing.basic.content.successDialog.later')}
                  </Button>
                </DialogClose>
                <Button variant="primary" className="w-full sm:w-auto" onClick={handleConnectChannel}>
                  {t('workspace.billing.basic.content.successDialog.connectChannel')}
                </Button>
              </>
            ) : (
              <DialogClose asChild>
                <Button variant="primary" className="w-full sm:w-auto">
                  {t('workspace.billing.basic.content.successDialog.gotIt')}
                </Button>
              </DialogClose>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      <div className="col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          {isOrganization && (
            <Card>
              <CardContent className="py-4 text-sm text-secondary-foreground">
                {t('workspace.billing.basic.content.orgNotice.prefix')}{' '}
                <span className="font-semibold text-foreground">{toWorkspaceTypeLabel(activeWorkspace?.type, t)}</span>{' '}
                {t('workspace.billing.basic.content.orgNotice.middle')}{' '}
                <Link href={toBillingPageByWorkspaceType(activeWorkspace?.type)} className="font-medium text-primary hover:underline"> {t('workspace.billing.basic.content.orgNotice.linkText')} </Link>
                {t('workspace.billing.basic.content.orgNotice.suffix')}
                <div className="mt-1 text-xs">
                  {t('workspace.billing.basic.content.orgNotice.currentPlan', {
                    plan: currentPlan?.name ?? t('workspace.billing.basic.content.orgNotice.noPlanValue'),
                  })}
                </div>
              </CardContent>
            </Card>
          )}
          <BillingSummary />
          <Plan />
          <PaymentMethods />
          <Details />
          <Invoicing />
        </div>
      </div>
      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <HighlightedPosts posts={posts} />
        </div>
      </div>
    </div>
    </>
  );
}
