'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useAuthStore } from '@/store/authStore';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function AccountDeactivatedDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.push('/signin');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-[500px] max-h-[95%] scrollable-y-auto">
        <DialogHeader className="justify-end border-0 pt-5">
          <DialogTitle>{t('partials.accountDeactivatedDialog.title')}</DialogTitle>
          <DialogDescription>{t('partials.accountDeactivatedDialog.srDescription')}</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col items-center pt-0 pb-10">
          <div className="mb-9">
            <img
              src={toAbsoluteUrl('/media/illustrations/23.svg')}
              className="dark:hidden max-h-[150px]"
              alt="image"
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/23-dark.svg')}
              className="light:hidden max-h-[150px]"
              alt="image"
            />
          </div>

          <h3 className="text-lg font-medium text-mono text-center mb-3">
            {t('partials.accountDeactivatedDialog.heading')}
          </h3>

          <div className="text-sm text-center text-secondary-foreground mb-7">
            {t('partials.accountDeactivatedDialog.line1')}
            <br />
            {t('partials.accountDeactivatedDialog.line2')}
          </div>

          <div className="flex flex-col gap-2.5 w-full">
            <Link
              href="/workspace/billing/plans"
              className="btn btn-primary flex justify-center"
            >
              {t('partials.accountDeactivatedDialog.renewPlan')}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-light flex justify-center"
            >
              {t('partials.accountDeactivatedDialog.logout')}
            </button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
