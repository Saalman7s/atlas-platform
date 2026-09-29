'use client';

import { useTranslation } from 'react-i18next';
import { PlatformChannelsPage } from '../components/platform-channels-page';

export default function WordpressChannelsPage() {
  const { t } = useTranslation();
  return (
    <PlatformChannelsPage
      platform="WORDPRESS"
      title={t('channels.platforms.wordpress.channelsTitle')}
      description={t('channels.platforms.wordpress.channelsDescription')}
    />
  );
}
