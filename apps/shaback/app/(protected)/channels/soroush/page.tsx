'use client';

import { useTranslation } from 'react-i18next';
import { PlatformChannelsPage } from '../components/platform-channels-page';

export default function SoroushChannelsPage() {
  const { t } = useTranslation();
  return (
    <PlatformChannelsPage
      platform="SOROUSH"
      title={t('channels.platforms.soroush.channelsTitle')}
      description={t('channels.platforms.soroush.channelsDescription')}
    />
  );
}
