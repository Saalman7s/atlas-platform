'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/common/container';
import { PostsContent } from '../content';

export default function PostsAllPage() {
  const { t } = useTranslation();
  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('sidebar.posts.title')} />
            <ToolbarDescription>
              {t('posts.all.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" disabled>
              {t('posts.all.bulkSend')}
            </Button>
            <Button asChild variant="primary">
              <Link href="/posts/create">{t('sidebar.posts.create')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <PostsContent />
      </Container>
    </Fragment>
  );
}
