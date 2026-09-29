'use client';

import { useTranslation } from 'react-i18next';
import { PlatformGuidePage } from '../../components/platform-guide-page';

export default function AparatGuidePage() {
  const { t } = useTranslation();
  return (
    <PlatformGuidePage
      platform="APARAT"
      title={t('channels.platforms.aparat.guideTitle')}
      description={t('channels.platforms.aparat.guideDescription')}
      steps={[
        {
          title: t('channels.platforms.genericGuideSteps.prepareAccess.title'),
          description: t('channels.platforms.aparat.guide.prepareAccessDescription'),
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
