'use client';

import { useTranslation } from 'react-i18next';
import { ExternalLink } from '@/components/common/external-link';
import { PlatformGuidePage } from '../../components/platform-guide-page';

export default function EitaaGuidePage() {
  const { t } = useTranslation();
  return (
    <PlatformGuidePage
      platform="EITAA"
      title={t('channels.platforms.eitaa.guideTitle')}
      description={t('channels.platforms.eitaa.guideDescription')}
      steps={[
        {
          title: t('channels.platforms.eitaa.guide.registerToken.title'),
          description: (
            <>
              {t('channels.platforms.eitaa.guide.registerToken.part1')}{' '}
              <ExternalLink
                href="https://eitaayar.ir"
                className="text-primary underline"
              >
                eitaayar.ir
              </ExternalLink>{' '}
              {t('channels.platforms.eitaa.guide.registerToken.part2')}{' '}
              <ExternalLink
                href="https://eitaayar.ir/admin/api"
                className="text-primary underline"
              >
                {t('channels.platforms.eitaa.guide.registerToken.apiPageLinkText')}
              </ExternalLink>{' '}
              {t('channels.platforms.eitaa.guide.registerToken.part3')}
            </>
          ),
        },
        {
          title: t('channels.platforms.eitaa.guide.addChannel.title'),
          description: (
            <>
              {t('channels.platforms.eitaa.guide.addChannel.part1')}{' '}
              <ExternalLink
                href="https://eitaayar.ir/admin/peer/add"
                className="text-primary underline"
              >
                {t('channels.platforms.eitaa.guide.addChannel.linkText')}
              </ExternalLink>{' '}
              {t('channels.platforms.eitaa.guide.addChannel.part2')}
            </>
          ),
        },
        {
          title: t('channels.platforms.eitaa.guide.getChannelId.title'),
          description: (
            <>
              {t('channels.platforms.eitaa.guide.getChannelId.part1')}{' '}
              <ExternalLink
                href="https://eitaayar.ir/admin/peer"
                className="text-primary underline"
              >
                {t('channels.platforms.eitaa.guide.getChannelId.linkText')}
              </ExternalLink>{' '}
              {t('channels.platforms.eitaa.guide.getChannelId.part2')}
            </>
          ),
        },
        {
          title: t('channels.platforms.eitaa.guide.addSenderBot.title'),
          description: (
            <>
              {t('channels.platforms.eitaa.guide.addSenderBot.part1')}
              <ExternalLink
                href="https://eitaayar.ir/assets/download/sender_admin.mp4"
                className="text-primary underline"
              >
                {t('channels.platforms.eitaa.guide.addSenderBot.linkText')}
              </ExternalLink>
              .
            </>
          ),
        },
      ]}
    />
  );
}
