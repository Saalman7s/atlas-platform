'use client';

import { useTranslation } from 'react-i18next';
import { PlatformGuidePage } from '../../components/platform-guide-page';

export default function WordpressGuidePage() {
  const { t } = useTranslation();
  return (
    <PlatformGuidePage
      platform="WORDPRESS"
      title={t('channels.platforms.wordpress.guideTitle')}
      description={t('channels.platforms.wordpress.guideDescription')}
      steps={[
        {
          title: t('channels.platforms.genericGuideSteps.prepareAccess.title'),
          description: t('channels.platforms.genericGuideSteps.prepareAccess.description', {
            platform: t('channels.shared.platforms.wordpress'),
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
