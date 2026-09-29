'use client';

import { useTranslation } from 'react-i18next';
import { Engage } from '@/app/components/partials/common/engage';
import {
  HighlightedPosts,
  HighlightedPostsItems,
} from '@/app/components/partials/common/highlighted-posts';
import { Palette, Eye, Sparkles } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useSupport } from '@/lib/hooks/use-support';
import { Branding } from '@/app/(protected)/account/home/company-profile/components/branding';
import { AdvancedSettingsAppearance } from '@/app/(protected)/account/home/settings-sidebar/components/advanced-settings-appearance';
import { Accessibility, DisableDefaultBrand, AppearanceFaq } from './components';

export function AccountAppearanceContent() {
  const { t } = useTranslation();
  const { openSupport } = useSupport();

  const posts: HighlightedPostsItems = [
    {
      icon: Palette,
      title: t('account.appearance.highlights.themeTitle'),
      summary: t('account.appearance.highlights.themeSummary'),
      path: '/docs/theme-customization',
    },
    {
      icon: Eye,
      title: t('account.appearance.highlights.accessibilityTitle'),
      summary: t('account.appearance.highlights.accessibilitySummary'),
      path: '/docs/accessibility',
    },
    {
      icon: Sparkles,
      title: t('account.appearance.highlights.brandingTitle'),
      summary: t('account.appearance.highlights.brandingSummary'),
      path: '/docs/professional-branding',
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      <div className="col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <AdvancedSettingsAppearance title={t('account.appearance.themeLabel')} />
          <Branding />
          <Accessibility />
          <AppearanceFaq />
          <Engage
            title={t('account.appearance.supportTitle')}
            description={t('account.appearance.supportDescription')}
            image={
              <>
                <img
                  src={toAbsoluteUrl('/media/illustrations/31.svg')}
                  className="dark:hidden max-h-[150px]"
                  alt="image"
                />
                <img
                  src={toAbsoluteUrl('/media/illustrations/31-dark.svg')}
                  className="light:hidden max-h-[150px]"
                  alt="image"
                />
              </>
            }
            more={{
              title: t('account.appearance.supportTitle'),
              url: '#',
              onClick: openSupport,
            }}
          />
        </div>
      </div>
      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <DisableDefaultBrand />
          <HighlightedPosts posts={posts} />
        </div>
      </div>
    </div>
  );
}
