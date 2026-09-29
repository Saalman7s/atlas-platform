'use client';

import { useTranslation } from 'react-i18next';
import { PlatformGuidePage } from '../../components/platform-guide-page';

export default function GapGuidePage() {
  const { t } = useTranslation();
  return (
    <PlatformGuidePage
      platform="GAP"
      title={t('channels.platforms.gap.guideTitle')}
      description={t('channels.platforms.gap.guideDescription')}
      steps={[
        {
          title: t('channels.platforms.genericGuideSteps.prepareAccess.title'),
          description: t('channels.platforms.genericGuideSteps.prepareAccess.description', {
            platform: t('channels.shared.platforms.gap'),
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
