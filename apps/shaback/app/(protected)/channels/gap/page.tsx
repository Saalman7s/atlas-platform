'use client';

import { useTranslation } from 'react-i18next';
import { PlatformChannelsPage } from '../components/platform-channels-page';

export default function GapChannelsPage() {
  const { t } = useTranslation();
  return (
    <PlatformChannelsPage
      platform="GAP"
      title={t('channels.platforms.gap.channelsTitle')}
      description={t('channels.platforms.gap.channelsDescription')}
    />
  );
}
