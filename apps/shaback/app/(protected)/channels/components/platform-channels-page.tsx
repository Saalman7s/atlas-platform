'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { ChannelsContent } from '../content';
import type { ChannelPlatform } from '@/types';
import { getPlatformLabels } from '../content';

interface PlatformChannelsPageProps {
  platform: ChannelPlatform;
  title?: string;
  description?: string;
}

export function PlatformChannelsPage({
  platform,
  title,
  description,
}: PlatformChannelsPageProps) {
  const { t } = useTranslation();
  const label = getPlatformLabels(t)[platform] ?? platform;
  const pageTitle = title ?? t('channels.platformChannelsPage.defaultTitle', { label });
  const pageDescription =
    description ?? t('channels.platformChannelsPage.defaultDescription', { label });

  return (
    <div className="space-y-5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={pageTitle} />
            <ToolbarDescription>{pageDescription}</ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="mono">
              <Link href={`/channels/${platform}/connect`}>
                {t('channels.platformChannelsPage.connectButton')}
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <ChannelsContent
          platform={platform}
          connectPath={`/channels/${platform}/connect`}
          connectTitle={t('channels.platformChannelsPage.connectCardTitle', { label })}
          connectSubtitle={t('channels.platformChannelsPage.connectCardSubtitle', { label })}
        />
      </Container>
    </div>
  );
}
