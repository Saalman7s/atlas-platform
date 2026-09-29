'use client';

import { useTranslation } from 'react-i18next';
import { PlatformGuidePage } from '../../components/platform-guide-page';

export default function SoroushGuidePage() {
  const { t } = useTranslation();
  return (
    <PlatformGuidePage
      platform="SOROUSH"
      title={t('channels.platforms.soroush.guideTitle')}
      description={t('channels.platforms.soroush.guideDescription')}
      steps={[
        {
          title: t('channels.platforms.genericGuideSteps.prepareAccess.title'),
          description: t('channels.platforms.genericGuideSteps.prepareAccess.description', {
            platform: t('channels.shared.platforms.soroush'),
          }),
        },
        {
          title: t('channels.platforms.genericGuideSteps.registerChannel.title'),
          description: t('channels.platforms.genericGuideSteps.registerChannel.description'),
        },
        {
          title: t('channels.platforms.genericGuideSteps.testConnection.title'),
          description: t('channels.platforms.genericGuideSteps.testConnection.description'),
        },
      ]}
    />
  );
}
