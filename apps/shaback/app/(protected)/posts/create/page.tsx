'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
import { CreatePostContent } from './content';

export const dynamic = 'force-dynamic';

export default function CreatePostPage() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const preSelectedChannelId = searchParams.get('channel') ?? undefined;
  const preSelectedDate = searchParams.get('date') ?? undefined;

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('posts.create.title')} />
            <ToolbarDescription>
              {t('posts.create.description')}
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
        <CreatePostContent preSelectedChannelId={preSelectedChannelId} preSelectedDate={preSelectedDate} />
      </Container>
    </Fragment>
  );
}
