// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/invite-a-friend/content.tsx
'use client';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Engage } from '@/app/components/partials/common/engage';
import {
  HighlightedPosts,
  HighlightedPostsItems,
} from '@/app/components/partials/common/highlighted-posts';
import { Users, Gift, TrendingUp } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useSupport } from '@/lib/hooks/use-support';
import { ReferralStats } from './components/referral-stats';
import { ReferralList } from './components/referral-list';
import { ReferralLink } from './components/referral-link';

export function AccountReferralContent() {
  const { t } = useTranslation();
  const { openSupport } = useSupport();

  const posts: HighlightedPostsItems = [
    {
      icon: Users,
      title: t('account.referral.highlights.networkTitle'),
      summary: t('account.referral.highlights.networkSummary'),
      path: '#',
    },
    {
      icon: Gift,
      title: t('account.referral.highlights.collabTitle'),
      summary: t('account.referral.highlights.collabSummary'),
      path: '#',
    },
    {
      icon: TrendingUp,
      title: t('account.referral.highlights.teamTitle'),
      summary: t('account.referral.highlights.teamSummary'),
      path: '#',
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      <div className="col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <ReferralStats />
          <ReferralLink />
          <ReferralList />
          <Engage
            title={t('account.referral.supportTitle')}
            description={t('account.referral.supportDescription')}
            image={
              <Fragment>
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
              </Fragment>
            }
            more={{
              title: t('account.referral.supportTitle'),
              url: '#',
              onClick: openSupport,
            }}
          />
        </div>
      </div>
      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <HighlightedPosts posts={posts} />
        </div>
      </div>
    </div>
  );
}
