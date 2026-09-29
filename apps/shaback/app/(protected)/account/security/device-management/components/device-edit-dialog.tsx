'use client';

import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface DeviceEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editName: string;
  setEditName: (value: string) => void;
  onSave: () => void;
}

export function DeviceEditDialog({
  open,
  onOpenChange,
  editName,
  setEditName,
  onSave,
}: DeviceEditDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('account.security.deviceManagement.editTitle')}</DialogTitle>
          <DialogDescription>
            {t('account.security.deviceManagement.editDescription')}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="device-name">{t('account.security.deviceManagement.editLabel')}</Label>
            <Input
              id="device-name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder={t('account.security.deviceManagement.editPlaceholder')}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('account.security.common.cancel')}
          </Button>
          <Button onClick={onSave}>{t('account.security.deviceManagement.editSave')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
