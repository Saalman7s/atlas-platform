'use client';

import type { UseFormReturn } from 'react-hook-form';
import type { Permission, Role } from '@/types';
import { useTranslation } from 'react-i18next';
import { LoaderCircleIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PermissionCheckboxList } from './permission-checkbox-list';
import type { RoleFormValues } from './use-roles';

export interface EditRoleDialogProps {
  editingRole: Role | null;
  onOpenChange: (open: boolean) => void;
  roleForm: UseFormReturn<RoleFormValues>;
  systemPermissions: Permission[];
  selectedPermissions: string[];
  setSelectedPermissions: React.Dispatch<React.SetStateAction<string[]>>;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}

export function EditRoleDialog({
  editingRole,
  onOpenChange,
  roleForm,
  systemPermissions,
  selectedPermissions,
  setSelectedPermissions,
  isSubmitting,
  onCancel,
  onSubmit,
}: EditRoleDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={!!editingRole} onOpenChange={(open) => !open && onOpenChange(open)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.roles.editRole.title')}</DialogTitle>
        </DialogHeader>
        <Form {...roleForm}>
          <form className="grid gap-5">
            <div className="grid gap-5 lg:grid-cols-2">
              <FormField
                control={roleForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('admin.roles.createRole.nameLabel')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={roleForm.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('admin.roles.slugLabel')}</FormLabel>
                    <FormControl>
                      <Input {...field} disabled />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={roleForm.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.roles.descriptionLabel')}</FormLabel>
                  <FormControl>
                    <Textarea rows={3} {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="grid gap-2">
              <div className="text-sm font-medium">{t('admin.roles.createRole.permissionsLabel')}</div>
              <PermissionCheckboxList
                systemPermissions={systemPermissions}
                selectedPermissions={selectedPermissions}
                setSelectedPermissions={setSelectedPermissions}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onCancel}>
                {t('admin.plans.cancel')}
              </Button>
              <Button onClick={onSubmit} disabled={isSubmitting}>
                {isSubmitting && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
                {t('admin.plans.saveChanges')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
