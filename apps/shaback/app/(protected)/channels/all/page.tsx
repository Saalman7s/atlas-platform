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
import { ChannelsContent } from '../content';

export default function ChannelsAllPage() {
  const { t } = useTranslation();
  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('sidebar.channels.title')} />
            <ToolbarDescription>
              {t('channels.allPage.description')}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="primary">
              <Link href="/channels/connect">
                {t('sidebar.channels.connect')}
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <ChannelsContent />
      </Container>
    </Fragment>
  );
}
