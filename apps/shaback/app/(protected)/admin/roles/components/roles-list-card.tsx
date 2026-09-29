'use client';

import { useMemo } from 'react';
import type { Role } from '@/types';
import { useTranslation } from 'react-i18next';
import { RiErrorWarningFill } from '@remixicon/react';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface RolesListCardProps {
  canRead: boolean;
  canUpdate: boolean;
  canArchive: boolean;
  roles: Role[];
  isLoading: boolean;
  error: string | null;
  onEditRole: (role: Role) => void;
  onArchiveRole: (roleId: string) => void;
}

export function RolesListCard({
  canRead,
  canUpdate,
  canArchive,
  roles,
  isLoading,
  error,
  onEditRole,
  onArchiveRole,
}: RolesListCardProps) {
  const { t } = useTranslation();
  const content = useMemo(() => {
    if (!canRead) {
      return (
        <Alert variant="destructive">
          <AlertIcon>
            <RiErrorWarningFill />
          </AlertIcon>
          <AlertTitle>{t('admin.roles.list.noAccess')}</AlertTitle>
        </Alert>
      );
    }

    if (isLoading) {
      return (
        <div className="py-8 text-center text-sm text-muted-foreground">
          {t('admin.roles.list.loading')}
        </div>
      );
    }

    if (error) {
      return (
        <Alert variant="destructive">
          <AlertIcon>
            <RiErrorWarningFill />
          </AlertIcon>
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('admin.roles.list.table.name')}</TableHead>
            <TableHead>{t('admin.roles.slugLabel')}</TableHead>
            <TableHead>{t('admin.roles.list.table.type')}</TableHead>
            <TableHead>{t('admin.dashboard.table.status')}</TableHead>
            <TableHead className="text-left rtl:text-right">{t('admin.roles.list.table.actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.map((role) => (
            <TableRow key={role.id}>
              <TableCell className="font-medium">{role.name}</TableCell>
              <TableCell>{role.slug}</TableCell>
              <TableCell>{role.is_system ? t('admin.roles.list.system') : t('admin.roles.list.custom')}</TableCell>
              <TableCell>
                <span
                  className={role.is_active ? 'text-emerald-600' : 'text-muted-foreground'}
                >
                  {role.is_active ? t('admin.dashboard.active') : t('admin.roles.list.archived')}
                </span>
              </TableCell>
              <TableCell className="flex gap-2">
                {canUpdate && (
                  <Button size="sm" variant="outline" onClick={() => onEditRole(role)}>
                    {t('admin.plans.edit')}
                  </Button>
                )}
                {canArchive && !role.is_system && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="ghost">
                        {t('admin.plans.archive')}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t('admin.roles.list.archiveDialogTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {t('admin.roles.list.archiveDialogDescription')}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t('admin.plans.cancel')}</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => onArchiveRole(role.id)}
                        >
                          {t('admin.plans.archive')}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }, [roles, canRead, canUpdate, canArchive, isLoading, error, onEditRole, onArchiveRole, t]);

  return (
    <Card>
      <CardHeader>
        <div className="space-y-1">
          <CardTitle>{t('admin.roles.list.title')}</CardTitle>
          <CardDescription>{t('admin.roles.list.description')}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  );
}
