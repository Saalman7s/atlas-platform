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
import { ScheduledPostsContent } from './content';

export default function ScheduledPostsPage() {
  const { t } = useTranslation();
  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('posts.scheduled.title')} />
            <ToolbarDescription>
              {t('posts.scheduled.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="mono">
              <Link href="/posts/create">{t('sidebar.posts.create')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <ScheduledPostsContent />
      </Container>
    </Fragment>
  );
}
