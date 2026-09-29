'use client';

import { useTranslation } from 'react-i18next';
import { PlatformChannelsPage } from '../components/platform-channels-page';

export default function RubikaChannelsPage() {
  const { t } = useTranslation();
  return (
    <PlatformChannelsPage
      platform="RUBIKA"
      title={t('channels.platforms.rubika.channelsTitle')}
      description={t('channels.platforms.rubika.channelsDescription')}
    />
  );
}
