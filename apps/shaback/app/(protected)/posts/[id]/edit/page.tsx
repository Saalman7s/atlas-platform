'use client';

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
import { EditPostContent } from './content';

export const dynamic = 'force-dynamic';

export default function EditPostPage() {
  const { t } = useTranslation();
  const params = useParams();
  const id = (params?.id as string) ?? '';

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('posts.edit.title')} />
            <ToolbarDescription>
              {t('posts.edit.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/posts/all">{t('common.buttons.back')}</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <EditPostContent postId={id} />
      </Container>
    </Fragment>
  );
}
