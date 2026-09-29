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
import { WorkspacesContent } from './content';

export default function AdminWorkspacesPage() {
  const { t } = useTranslation();
  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('admin.workspaces.pageTitle')} />
            <ToolbarDescription>
              {t('admin.workspaces.pageDescription')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/admin">{t('admin.plans.back')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <WorkspacesContent />
      </Container>
    </Fragment>
  );
}
