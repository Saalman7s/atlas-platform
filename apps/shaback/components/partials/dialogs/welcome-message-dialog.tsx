'use client';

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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader className="border-0">
          <DialogTitle>خوش آمدید</DialogTitle>
          <DialogDescription>شروع کار با شبک</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col items-center pt-10 pb-10">
          <div className="mb-10">
            <img
              src={toAbsoluteUrl('/media/illustrations/21.svg')}
              className="dark:hidden max-h-[140px]"
              alt="خوش آمدید"
            />
            <img
              src={toAbsoluteUrl('/media/illustrations/21-dark.svg')}
              className="light:hidden max-h-[140px]"
              alt="خوش آمدید"
            />
          </div>

          <h3 className="text-lg font-medium text-mono text-center mb-3">
            به شبک خوش آمدید 🎉
          </h3>

          <div className="text-sm text-center text-secondary-foreground mb-7">
            خوشحالیم که به جمع ما پیوستید. <br />
            بیایید شبکه‌های اجتماعی‌تان را از یک جا مدیریت کنید.
          </div>

          <Button 
            onClick={onOpenChange} 
            variant="primary" 
            className="w-full"
          >
            شروع کنیم!
          </Button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
