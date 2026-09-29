'use client';

import { useTranslation } from 'react-i18next';
import { PlatformGuidePage } from '../../components/platform-guide-page';

export default function RubikaGuidePage() {
  const { t } = useTranslation();
  return (
    <PlatformGuidePage
      platform="RUBIKA"
      title={t('channels.platforms.rubika.guideTitle')}
      description={t('channels.platforms.rubika.guideDescription')}
      steps={[
        {
          title: t('channels.platforms.rubika.guide.addAssistant.title'),
          description: t('channels.platforms.rubika.guide.addAssistant.description'),
        },
        {
          title: t('channels.platforms.rubika.guide.registerChannel.title'),
          description: t('channels.platforms.rubika.guide.registerChannel.description'),
        },
        {
          title: t('channels.platforms.rubika.guide.testConnection.title'),
          description: t('channels.platforms.rubika.guide.testConnection.description'),
        },
      ]}
    />
  );
}
