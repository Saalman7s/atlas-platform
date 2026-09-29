'use client';

import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2 } from 'lucide-react';
import { formatDateTime } from '@/lib/helpers';
import { getWorkspaceRoleLabels } from './types';
import type { AdminUserDetail } from './types';

export interface UserProfileTabProps {
  user: AdminUserDetail;
}

export function UserProfileTab({ user }: UserProfileTabProps) {
  const { t } = useTranslation();
  const workspaceRoleLabels = getWorkspaceRoleLabels(t);
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      {/* Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t('admin.userDetail.profileTab.basicInfo')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { label: t('admin.userDetail.profileTab.phone'), value: user.phone },
            { label: t('admin.userDetail.profileTab.fullName'), value: user.full_name || '—' },
            { label: t('admin.userDetail.profileTab.firstName'), value: user.first_name || '—' },
            { label: t('admin.userDetail.profileTab.lastName'), value: user.last_name || '—' },
            { label: t('admin.userDetail.profileTab.email'), value: user.email || '—' },
            {
              label: t('admin.userDetail.profileTab.lastLogin'),
              value: user.last_login_at
                ? formatDateTime(user.last_login_at)
                : '—',
            },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between border-b border-border pb-2 last:border-0 last:pb-0"
            >
              <span className="text-sm text-muted-foreground">{row.label}</span>
              <span className="text-sm font-medium">{row.value}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Roles & Workspaces */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">{t('admin.userDetail.profileTab.systemRoles')}</CardTitle>
          </CardHeader>
          <CardContent>
            {user.roles.length === 0 && !user.is_admin ? (
              <p className="text-sm text-muted-foreground">{t('admin.users.table.noRoles')}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {user.is_admin && (
                  <Badge variant="destructive">{t('admin.userDetail.superadmin')}</Badge>
                )}
                {user.roles.map((r) => (
                  <Badge
                    key={r.id}
                    variant={r.is_system ? 'success' : 'secondary'}
                  >
                    {r.name}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Building2 className="size-4" />
              {t('admin.userDetail.profileTab.workspaces')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {user.workspaces.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t('admin.userDetail.profileTab.noWorkspaces')}
              </p>
            ) : (
              <div className="space-y-2">
                {user.workspaces.map((ws) => (
                  <div
                    key={ws.workspace_id}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium">{ws.workspace_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {workspaceRoleLabels[ws.role] || ws.role}
                        {ws.plan_name && ` · ${ws.plan_name}`}
                      </p>
                    </div>
                    {ws.subscription_status && (
                      <Badge
                        variant={
                          ws.subscription_status === 'active'
                            ? 'success'
                            : 'secondary'
                        }
                        className="text-xs"
                      >
                        {ws.subscription_status === 'active'
                          ? t('admin.dashboard.active')
                          : ws.subscription_status}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
