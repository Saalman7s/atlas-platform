'use client';

import { useTranslation } from 'react-i18next';
import { PlatformGuidePage } from '../../components/platform-guide-page';

export default function IGapGuidePage() {
  const { t } = useTranslation();
  return (
    <PlatformGuidePage
      platform="IGAP"
      title={t('channels.platforms.igap.guideTitle')}
      description={t('channels.platforms.igap.guideDescription')}
      steps={[
        {
          title: t('channels.platforms.genericGuideSteps.prepareAccess.title'),
          description: t('channels.platforms.genericGuideSteps.prepareAccess.description', {
            platform: t('channels.shared.platforms.igap'),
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
