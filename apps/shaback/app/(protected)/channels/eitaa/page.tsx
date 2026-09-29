'use client';

import { useTranslation } from 'react-i18next';
import { PlatformChannelsPage } from '../components/platform-channels-page';

export default function EitaaChannelPage() {
  const { t } = useTranslation();
  return (
    <PlatformChannelsPage
      platform="EITAA"
      title={t('channels.platforms.eitaa.channelsTitle')}
      description={t('channels.platforms.eitaa.channelsDescription')}
    />
  );
}
