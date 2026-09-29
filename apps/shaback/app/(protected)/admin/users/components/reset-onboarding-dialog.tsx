'use client';

import type { UserRoleResponse } from '@/types';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { LoaderCircleIcon } from 'lucide-react';

export interface ResetOnboardingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userToReset: UserRoleResponse | null;
  isSubmitting: boolean;
  onConfirm: () => void;
}

export function ResetOnboardingDialog({
  open,
  onOpenChange,
  userToReset,
  isSubmitting,
  onConfirm,
}: ResetOnboardingDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.users.resetDialog.title')}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {t('admin.users.resetDialog.confirmPrefix')}{' '}
          <strong>{userToReset?.full_name || userToReset?.phone}</strong> {t('admin.users.resetDialog.confirmSuffix')}
        </p>
        <p className="text-sm text-destructive">
          {t('admin.users.resetDialog.warning')}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('admin.plans.cancel')}
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isSubmitting}>
            {isSubmitting && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
            {t('admin.users.table.reset')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
