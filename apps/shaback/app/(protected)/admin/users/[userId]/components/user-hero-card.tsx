'use client';

import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { UserAvatar } from '@/components/common/user-avatar';
import { LoaderCircleIcon, Shield, KeyRound } from 'lucide-react';
import { formatDateTime } from '@/lib/helpers';
import type { AdminUserDetail } from './types';

export interface UserHeroCardProps {
  user: AdminUserDetail;
  canUpdate: boolean;
  isStatusLoading: boolean;
  isResetLoading: boolean;
  onToggleStatus: () => void;
  onOpenRoleDialog: () => void;
  onResetPassword: () => void;
}

export function UserHeroCard({
  user,
  canUpdate,
  isStatusLoading,
  isResetLoading,
  onToggleStatus,
  onOpenRoleDialog,
  onResetPassword,
}: UserHeroCardProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <UserAvatar
              src={user.avatar_url}
              name={user.full_name}
              phone={user.phone}
              size="lg"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold">
                  {user.full_name || t('admin.users.table.noName')}
                </h2>
                {user.is_admin && (
                  <Badge variant="destructive" className="text-xs">
                    {t('admin.userDetail.superadmin')}
                  </Badge>
                )}
                <Badge variant={user.is_active ? 'success' : 'secondary'}>
                  {user.is_active ? t('admin.dashboard.active') : t('admin.dashboard.inactive')}
                </Badge>
                {user.is_verified && (
                  <Badge variant="outline" className="text-xs text-emerald-600">
                    {t('admin.userDetail.verified')}
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground">{user.phone}</p>
              {user.email && (
                <p className="text-sm text-muted-foreground">{user.email}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {t('admin.userDetail.memberSince', { date: formatDateTime(user.created_at) })}
              </p>
            </div>
          </div>

          {canUpdate && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant={user.is_active ? 'destructive' : 'outline'}
                size="sm"
                onClick={onToggleStatus}
                disabled={isStatusLoading}
              >
                {isStatusLoading && (
                  <LoaderCircleIcon className="size-3.5 animate-spin me-1" />
                )}
                {user.is_active ? t('admin.plans.deactivate') : t('admin.plans.activate')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenRoleDialog}
              >
                <Shield className="size-3.5 me-1" />
                {t('admin.userDetail.editRoles')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onResetPassword}
                disabled={isResetLoading}
              >
                {isResetLoading && (
                  <LoaderCircleIcon className="size-3.5 animate-spin me-1" />
                )}
                <KeyRound className="size-3.5 me-1" />
                {t('admin.userDetail.sendResetLink')}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
