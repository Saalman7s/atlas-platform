'use client';

import { useTranslation } from 'react-i18next';
import { PlatformChannelsPage } from '../components/platform-channels-page';

export default function IGapChannelsPage() {
  const { t } = useTranslation();
  return (
    <PlatformChannelsPage
      platform="IGAP"
      title={t('channels.platforms.igap.channelsTitle')}
      description={t('channels.platforms.igap.channelsDescription')}
    />
  );
}
