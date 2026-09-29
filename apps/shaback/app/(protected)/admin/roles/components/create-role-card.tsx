'use client';

import type { UseFormReturn } from 'react-hook-form';
import type { Permission } from '@/types';
import { useTranslation } from 'react-i18next';
import { RiErrorWarningFill } from '@remixicon/react';
import { LoaderCircleIcon } from 'lucide-react';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PermissionCheckboxList } from './permission-checkbox-list';
import type { RoleFormValues } from './use-roles';

export interface CreateRoleCardProps {
  canCreate: boolean;
  roleForm: UseFormReturn<RoleFormValues>;
  systemPermissions: Permission[];
  selectedPermissions: string[];
  setSelectedPermissions: React.Dispatch<React.SetStateAction<string[]>>;
  isSubmitting: boolean;
  onSubmit: (values: RoleFormValues) => void;
}

export function CreateRoleCard({
  canCreate,
  roleForm,
  systemPermissions,
  selectedPermissions,
  setSelectedPermissions,
  isSubmitting,
  onSubmit,
}: CreateRoleCardProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <div className="space-y-1">
          <CardTitle>{t('admin.roles.createRole.title')}</CardTitle>
          <CardDescription>{t('admin.roles.createRole.description')}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {!canCreate ? (
          <Alert variant="destructive">
            <AlertIcon>
              <RiErrorWarningFill />
            </AlertIcon>
            <AlertTitle>{t('admin.roles.createRole.noAccess')}</AlertTitle>
          </Alert>
        ) : (
          <Form {...roleForm}>
            <form onSubmit={roleForm.handleSubmit(onSubmit)} className="grid gap-5">
              <div className="grid gap-5 lg:grid-cols-2">
                <FormField
                  control={roleForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.roles.createRole.nameLabel')}</FormLabel>
                      <FormControl>
                        <Input placeholder={t('admin.roles.createRole.namePlaceholder')} {...field} />
                      </FormControl>
                      <FormMessage />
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
                        <Input placeholder="billing_admin" {...field} />
                      </FormControl>
                      <FormMessage />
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
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid gap-3">
                <div className="text-sm font-medium">{t('admin.roles.createRole.permissionsLabel')}</div>
                <PermissionCheckboxList
                  systemPermissions={systemPermissions}
                  selectedPermissions={selectedPermissions}
                  setSelectedPermissions={setSelectedPermissions}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (
                    <LoaderCircleIcon className="size-4 animate-spin me-2" />
                  )}
                  {t('admin.roles.createRole.save')}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}
