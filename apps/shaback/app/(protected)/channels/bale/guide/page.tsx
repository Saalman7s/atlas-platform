'use client';

import { useTranslation } from 'react-i18next';
import { PlatformGuidePage } from '../../components/platform-guide-page';

export default function BaleGuidePage() {
  const { t } = useTranslation();
  return (
    <PlatformGuidePage
      platform="BALE"
      title={t('channels.platforms.bale.guideTitle')}
      description={t('channels.platforms.bale.guideDescription')}
      steps={[
        {
          title: t('channels.platforms.genericGuideSteps.prepareAccess.title'),
          description: t('channels.platforms.genericGuideSteps.prepareAccess.description', {
            platform: t('channels.shared.platforms.bale'),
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
