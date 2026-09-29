'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { useAccessStore } from '@/store/accessStore';
import { toast } from 'sonner';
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
import { Switch } from '@/components/ui/switch';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { RiErrorWarningFill } from '@remixicon/react';

interface PermissionToggle {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

export default function PermissionsTogglePage() {
  const { t } = useTranslation();
  const permissions = useAccessStore((state) => state.permissions);
  const canUpdate = permissions.includes('permissions.update');

  const [loading, setLoading] = useState(false);
  const [toggles, setToggles] = useState<PermissionToggle[]>([
    {
      id: '1',
      name: t('admin.permissionsToggle.items.channelsCreate.name'),
      description: t('admin.permissionsToggle.items.channelsCreate.description'),
      enabled: true,
    },
    {
      id: '2',
      name: t('admin.permissionsToggle.items.postsUpdate.name'),
      description: t('admin.permissionsToggle.items.postsUpdate.description'),
      enabled: true,
    },
    {
      id: '3',
      name: t('admin.permissionsToggle.items.postsDelete.name'),
      description: t('admin.permissionsToggle.items.postsDelete.description'),
      enabled: false,
    },
    {
      id: '4',
      name: t('admin.permissionsToggle.items.membersManage.name'),
      description: t('admin.permissionsToggle.items.membersManage.description'),
      enabled: true,
    },
    {
      id: '5',
      name: t('admin.permissionsToggle.items.mapCreate.name'),
      description: t('admin.permissionsToggle.items.mapCreate.description'),
      enabled: false,
    },
    {
      id: '6',
      name: t('admin.permissionsToggle.items.dataExport.name'),
      description: t('admin.permissionsToggle.items.dataExport.description'),
      enabled: true,
    },
    {
      id: '7',
      name: t('admin.permissionsToggle.items.userRoles.name'),
      description: t('admin.permissionsToggle.items.userRoles.description'),
      enabled: true,
    },
    {
      id: '8',
      name: t('admin.permissionsToggle.items.securitySettings.name'),
      description: t('admin.permissionsToggle.items.securitySettings.description'),
      enabled: true,
    },
    {
      id: '9',
      name: t('admin.permissionsToggle.items.budgetManage.name'),
      description: t('admin.permissionsToggle.items.budgetManage.description'),
      enabled: false,
    },
  ]);

  const handleToggle = async (id: string) => {
    if (!canUpdate) {
      toast.error(t('admin.permissionsToggle.noPermission'));
      return;
    }

    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));

      setToggles((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, enabled: !item.enabled } : item
        )
      );
      toast.success(t('admin.permissionsToggle.toggleSuccess'));
    } catch (error) {
      toast.error(t('admin.permissionsToggle.toggleError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('admin.permissionsToggle.title')} />
            <ToolbarDescription>
              {t('admin.permissionsToggle.description')}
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
        {!canUpdate && (
          <Alert variant="destructive" className="mb-5">
            <AlertIcon>
              <RiErrorWarningFill />
            </AlertIcon>
            <AlertTitle>{t('admin.permissionsToggle.noPermission')}</AlertTitle>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{t('admin.permissionsToggle.systemPermissionsTitle')}</CardTitle>
            <CardDescription>
              {t('admin.permissionsToggle.systemPermissionsDescription')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {toggles.map((toggle) => (
                <div
                  key={toggle.id}
                  className="rounded-xl border border-border p-4 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex flex-col gap-1">
                      <span className="flex items-center gap-1.5 leading-none font-medium text-sm">
                        {toggle.name}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {toggle.description}
                      </span>
                    </div>
                  </div>
                  <Switch
                    checked={toggle.enabled}
                    onCheckedChange={() => handleToggle(toggle.id)}
                    disabled={loading || !canUpdate}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </Container>
    </Fragment>
  );
}
