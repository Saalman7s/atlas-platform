'use client';

import { useTranslation } from 'react-i18next';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface DeviceRevokeAllDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isRevokingAll: boolean;
  onConfirm: () => void;
}

export function DeviceRevokeAllDialog({
  open,
  onOpenChange,
  isRevokingAll,
  onConfirm,
}: DeviceRevokeAllDialogProps) {
  const { t } = useTranslation();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('account.security.deviceManagement.revokeAllTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('account.security.deviceManagement.revokeAllDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('account.security.common.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={isRevokingAll}>
            {isRevokingAll ? t('account.security.deviceManagement.revoking') : t('account.security.deviceManagement.revokeAllConfirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
