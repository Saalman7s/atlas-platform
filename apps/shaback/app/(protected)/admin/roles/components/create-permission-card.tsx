'use client';

import type { UseFormReturn } from 'react-hook-form';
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
import type { PermissionFormValues } from './use-roles';

export interface CreatePermissionCardProps {
  canCreate: boolean;
  permissionForm: UseFormReturn<PermissionFormValues>;
  isSubmitting: boolean;
  onSubmit: (values: PermissionFormValues) => void;
}

export function CreatePermissionCard({
  canCreate,
  permissionForm,
  isSubmitting,
  onSubmit,
}: CreatePermissionCardProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <div className="space-y-1">
          <CardTitle>{t('admin.roles.createPermission.title')}</CardTitle>
          <CardDescription>{t('admin.roles.createPermission.description')}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {!canCreate ? (
          <Alert variant="destructive">
            <AlertIcon>
              <RiErrorWarningFill />
            </AlertIcon>
            <AlertTitle>{t('admin.roles.createPermission.noAccess')}</AlertTitle>
          </Alert>
        ) : (
          <Form {...permissionForm}>
            <form onSubmit={permissionForm.handleSubmit(onSubmit)} className="grid gap-5">
              <div className="grid gap-5 lg:grid-cols-2">
                <FormField
                  control={permissionForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.roles.createPermission.nameLabel')}</FormLabel>
                      <FormControl>
                        <Input placeholder={t('admin.roles.createPermission.namePlaceholder')} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={permissionForm.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.roles.slugLabel')}</FormLabel>
                      <FormControl>
                        <Input placeholder="ads.manage" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={permissionForm.control}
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
              <div className="flex justify-end">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (
                    <LoaderCircleIcon className="size-4 animate-spin me-2" />
                  )}
                  {t('admin.roles.createPermission.save')}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}
