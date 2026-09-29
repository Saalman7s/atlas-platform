'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { toBillingPageByWorkspaceType } from '@/app/(protected)/workspace/billing/shared/billing-utils';
import { Container } from '@/components/common/container';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function WorkspaceBillingPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const isLoading = useWorkspaceStore((state) => state.isLoading);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const activeWorkspace = useMemo(() => {
    if (!activeWorkspaceId) return null;
    return workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null;
  }, [workspaces, activeWorkspaceId]);

  useEffect(() => {
    if (!activeWorkspace) return;
    const target = toBillingPageByWorkspaceType(activeWorkspace.type);
    router.replace(target);
  }, [activeWorkspace, router]);

  return (
    <>
      <WorkspacePageNavbar />
      <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={t('workspace.billing.redirectPage.title')} />
          <ToolbarDescription>
            {t('workspace.billing.redirectPage.description')}
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <Card>
        <CardHeader>
          <CardTitle>{t('workspace.billing.redirectPage.cardTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-secondary-foreground">
          {isLoading && t('workspace.billing.redirectPage.loadingWorkspace')}
          {!isLoading && !activeWorkspace && t('workspace.billing.redirectPage.noActiveWorkspace')}
          {!isLoading && activeWorkspace && t('workspace.billing.redirectPage.redirecting')}
        </CardContent>
      </Card>
    </Container>
    </>
  );
}
