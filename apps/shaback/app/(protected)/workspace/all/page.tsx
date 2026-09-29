'use client';

import { Fragment } from 'react';
import Link from 'next/link';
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
import { WorkspaceContent } from '../content';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';

export default function WorkspaceAllPage() {
  const { t } = useTranslation();

  return (
    <Fragment>
      <WorkspacePageNavbar />
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('sidebar.workspaces.my_workspaces')} />
            <ToolbarDescription>
              {t('workspace.all.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="mono">
              <Link href="/workspace/create">{t('workspace.all.createButton')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <WorkspaceContent />
      </Container>
    </Fragment>
  );
}
