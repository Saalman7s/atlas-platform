'use client';

import { useTranslation } from 'react-i18next';
import { PlatformChannelsPage } from '../components/platform-channels-page';

export default function BaleChannelsPage() {
  const { t } = useTranslation();
  return (
    <PlatformChannelsPage
      platform="BALE"
      title={t('channels.platforms.bale.channelsTitle')}
      description={t('channels.platforms.bale.channelsDescription')}
    />
  );
}
