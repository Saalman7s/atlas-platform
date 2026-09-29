'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { useAccessStore } from '@/store/accessStore';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface PermissionCheck {
  id: string;
  name: string;
  slug: string;
  description: string;
  hasPermission: boolean;
}

export default function PermissionsCheckPage() {
  const { t } = useTranslation();
  const permissions = useAccessStore((state) => state.permissions);

  const [checks] = useState<PermissionCheck[]>([
    {
      id: '1',
      name: t('admin.permissionsCheck.items.channelsCreate.name'),
      slug: 'channels.create',
      description: t('admin.permissionsCheck.items.channelsCreate.description'),
      hasPermission: permissions.includes('channels.create'),
    },
    {
      id: '2',
      name: t('admin.permissionsCheck.items.postsUpdate.name'),
      slug: 'posts.update',
      description: t('admin.permissionsCheck.items.postsUpdate.description'),
      hasPermission: permissions.includes('posts.update'),
    },
    {
      id: '3',
      name: t('admin.permissionsCheck.items.postsDelete.name'),
      slug: 'posts.delete',
      description: t('admin.permissionsCheck.items.postsDelete.description'),
      hasPermission: permissions.includes('posts.delete'),
    },
    {
      id: '4',
      name: t('admin.permissionsCheck.items.membersManage.name'),
      slug: 'members.manage',
      description: t('admin.permissionsCheck.items.membersManage.description'),
      hasPermission: permissions.includes('members.manage'),
    },
    {
      id: '5',
      name: t('admin.permissionsCheck.items.rolesManage.name'),
      slug: 'roles.manage',
      description: t('admin.permissionsCheck.items.rolesManage.description'),
      hasPermission: permissions.includes('roles.manage'),
    },
    {
      id: '6',
      name: t('admin.permissionsCheck.items.reportsRead.name'),
      slug: 'reports.read',
      description: t('admin.permissionsCheck.items.reportsRead.description'),
      hasPermission: permissions.includes('reports.read'),
    },
    {
      id: '7',
      name: t('admin.permissionsCheck.items.settingsUpdate.name'),
      slug: 'settings.update',
      description: t('admin.permissionsCheck.items.settingsUpdate.description'),
      hasPermission: permissions.includes('settings.update'),
    },
    {
      id: '8',
      name: t('admin.permissionsCheck.items.paymentsManage.name'),
      slug: 'payments.manage',
      description: t('admin.permissionsCheck.items.paymentsManage.description'),
      hasPermission: permissions.includes('payments.manage'),
    },
  ]);

  const grantedCount = checks.filter((c) => c.hasPermission).length;
  const deniedCount = checks.filter((c) => !c.hasPermission).length;

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('admin.permissionsCheck.title')} />
            <ToolbarDescription>
              {t('admin.permissionsCheck.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/admin/roles">{t('admin.permissionsCheck.backToRoles')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:grid-cols-2 mb-5">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-12 rounded-lg bg-success/10">
                  <CheckCircle2 className="size-6 text-success" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{grantedCount}</div>
                  <div className="text-sm text-muted-foreground">{t('admin.permissionsCheck.grantedCount')}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center size-12 rounded-lg bg-destructive/10">
                  <XCircle className="size-6 text-destructive" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{deniedCount}</div>
                  <div className="text-sm text-muted-foreground">{t('admin.permissionsCheck.deniedCount')}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t('admin.permissionsCheck.listTitle')}</CardTitle>
            <CardDescription>
              {t('admin.permissionsCheck.listDescription')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {checks.map((check) => (
                <div
                  key={check.id}
                  className="rounded-xl border border-border p-4 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex items-center justify-center size-10 rounded-lg bg-muted">
                      {check.hasPermission ? (
                        <CheckCircle2 className="size-5 text-success" />
                      ) : (
                        <XCircle className="size-5 text-destructive" />
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{check.name}</span>
                        <code className="text-xs bg-muted px-2 py-0.5 rounded">
                          {check.slug}
                        </code>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {check.description}
                      </span>
                    </div>
                  </div>
                  <Badge
                    variant={check.hasPermission ? 'success' : 'destructive'}
                    appearance="light"
                  >
                    {check.hasPermission ? t('admin.dashboard.active') : t('admin.dashboard.inactive')}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Container>
    </Fragment>
  );
}
