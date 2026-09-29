'use client';

import { useTranslation } from 'react-i18next';
import { PlatformChannelsPage } from '../components/platform-channels-page';

export default function AparatChannelsPage() {
  const { t } = useTranslation();
  return (
    <PlatformChannelsPage
      platform="APARAT"
      title={t('channels.platforms.aparat.channelsTitle')}
      description={t('channels.platforms.aparat.channelsDescription')}
    />
  );
}
