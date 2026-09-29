'use client';

export const dynamic = 'force-dynamic';

import { Fragment } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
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
import { EditWorkspaceContent } from './content';

export default function WorkspaceEditPage() {
  const { t } = useTranslation();
  const params = useParams();
  const workspaceId = (params?.workspaceId as string) ?? '';
  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('workspace.edit.page.title')} />
            <ToolbarDescription>
              {t('workspace.edit.page.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/workspace/all">{t('common.buttons.back')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <EditWorkspaceContent workspaceId={workspaceId} />
      </Container>
    </Fragment>
  );
}
