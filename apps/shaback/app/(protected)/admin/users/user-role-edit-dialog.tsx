'use client';

// Shared role-editing dialog used by both the users list (list.tsx dialog)
// and the user detail page. Both pages render an identical
// checkbox-per-role dialog that posts to `/api/v1/users/{id}/roles`; only
// the title, container sizing, and open/close wiring differ.

import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { LoaderCircleIcon } from 'lucide-react';
import type { Role } from '@/types';

export interface UserRoleEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  userLabel: string;
  roles: Role[];
  selectedRoleIds: string[];
  onToggleRole: (roleId: string, checked: boolean) => void;
  isSubmitting: boolean;
  onCancel: () => void;
  onSave: () => void;
  containerClassName?: string;
}

export function UserRoleEditDialog({
  open,
  onOpenChange,
  title,
  userLabel,
  roles,
  selectedRoleIds,
  onToggleRole,
  isSubmitting,
  onCancel,
  onSave,
  containerClassName = 'grid gap-3',
}: UserRoleEditDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{t('admin.users.roleEditDialog.userLabel')}: {userLabel}</p>
        <div className={containerClassName}>
          {roles.map((role) => (
            <label key={role.id} className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={selectedRoleIds.includes(role.id)}
                onCheckedChange={(checked) => onToggleRole(role.id, Boolean(checked))}
                disabled={!role.is_active}
              />
              <span className="font-medium">{role.name}</span>
              {role.is_system && (
                <span className="text-xs text-muted-foreground">({t('admin.roles.list.system')})</span>
              )}
            </label>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t('admin.plans.cancel')}
          </Button>
          <Button onClick={onSave} disabled={isSubmitting}>
            {isSubmitting && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
            {t('admin.users.roleEditDialog.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
