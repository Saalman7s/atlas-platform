'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { Help } from '@/app/components/partials/common/help';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2 } from 'lucide-react';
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
import { toBillingPageByWorkspaceType, toWorkspaceTypeLabel } from '@/app/(protected)/workspace/billing/shared/billing-utils';
import {
  LatestPayment,
  CompanyProfile,
  Upgrade,
} from './components';

export function AccountEnterpriseContent() {
  return (
    <BillingDataProvider>
      <AccountEnterpriseContentInner />
    </BillingDataProvider>
  );
}

function AccountEnterpriseContentInner() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activeWorkspace, currentPlan } = useBillingContext();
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

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-7.5">
      {!isOrganization && (
        <div className="col-span-2">
          <Card>
            <CardContent className="py-4 text-sm text-secondary-foreground">
              {t('workspace.billing.enterprise.content.notOrgNotice.prefix')}{' '}
              <span className="font-semibold text-foreground">{toWorkspaceTypeLabel(activeWorkspace?.type, t)}</span>{' '}
              {t('workspace.billing.enterprise.content.notOrgNotice.middle')}{' '}
              <Link href={toBillingPageByWorkspaceType(activeWorkspace?.type)} className="font-medium text-primary hover:underline">{t('workspace.billing.enterprise.content.notOrgNotice.linkText')}</Link>{' '}
              {t('workspace.billing.enterprise.content.notOrgNotice.suffix')}
              <div className="mt-1 text-xs">
                {t('workspace.billing.enterprise.content.notOrgNotice.currentPlan', {
                  plan: currentPlan?.name ?? t('workspace.billing.enterprise.content.notOrgNotice.noPlanValue'),
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      <div className="col-span-2">
        <Upgrade />
      </div>
      <div className="col-span-2">
        <CompanyProfile />
      </div>
      <div className="col-span-2">
        <LatestPayment />
      </div>
      <div className="col-span-2">
        <Help />
      </div>
    </div>
    </>
  );
}
