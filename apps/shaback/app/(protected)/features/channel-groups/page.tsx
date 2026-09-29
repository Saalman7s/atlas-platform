'use client';

export const dynamic = 'force-dynamic';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { ChannelGroupsContent } from './components/channel-groups-content';

export default function FeatureChannelGroupsPage() {
  const { t } = useTranslation();

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={t('channelGroups.pageTitle')} />
            <ToolbarDescription>{t('channelGroups.pageDescription')}</ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <ChannelGroupsContent />
      </Container>
    </Fragment>
  );
}
