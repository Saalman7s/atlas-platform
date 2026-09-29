'use client';

import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function WelcomeMessageDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader className="border-0">
          <DialogTitle></DialogTitle>
          <DialogDescription></DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col items-center pt-10 pb-10">
          <div className="mb-10">
            <img
              src={toAbsoluteUrl('/media/illustrations/21.svg')}
              className="dark:hidden max-h-[140px]"
              alt=""
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/21-dark.svg')}
              className="light:hidden max-h-[140px]"
              alt=""
            />
          </div>

          <h3 className="text-lg font-medium text-mono text-center mb-3">
            {t('partials.welcomeMessageDialog.heading')}
          </h3>

          <div className="text-sm text-center text-secondary-foreground mb-7">
            {t('partials.welcomeMessageDialog.line1')} <br />
            {t('partials.welcomeMessageDialog.line2')}
          </div>

          <div className="flex justify-center mb-2 w-full">
            <Button onClick={onOpenChange} size="lg" className="w-full">
              {t('partials.welcomeMessageDialog.startButton')}
            </Button>
          </div>

          <button
            type="button"
            onClick={onOpenChange}
            className="text-sm font-medium text-secondary-foreground hover:text-primary py-3"
          >
            {t('partials.welcomeMessageDialog.dismiss')}
          </button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
