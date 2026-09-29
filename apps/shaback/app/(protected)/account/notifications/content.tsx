'use client';

import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Engage } from '@/app/components/partials/common/engage';
import {
  HighlightedPosts,
  HighlightedPostsItems,
} from '@/app/components/partials/common/highlighted-posts';
import { Send, Bell, MessageCircle } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useSupport } from '@/lib/hooks/use-support';
import { Channels, DoNotDistrub, OtherNotifications, NotificationFaq } from './components';

export function AccountNotificationsContent() {
  const { t } = useTranslation();
  const { openSupport } = useSupport();

  const posts: HighlightedPostsItems = [
    {
      icon: Send,
      title: t('account.notifications.highlights.botsTitle'),
      summary: t('account.notifications.highlights.botsSummary'),
      path: '/docs/notification-bots',
    },
    {
      icon: Bell,
      title: t('account.notifications.highlights.teamTitle'),
      summary: t('account.notifications.highlights.teamSummary'),
      path: '/docs/team-notifications',
    },
    {
      icon: MessageCircle,
      title: t('account.notifications.highlights.optimizeTitle'),
      summary: t('account.notifications.highlights.optimizeSummary'),
      path: '/docs/notification-optimization',
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      <div className="col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <Channels />
          <OtherNotifications />
          <NotificationFaq />
          <Engage
            title={t('account.notifications.supportTitle')}
            description={t('account.notifications.supportDescription')}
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
              title: t('account.notifications.supportTitle'),
              url: '#',
              onClick: openSupport,
            }}
          />
        </div>
      </div>
      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <DoNotDistrub />
          <HighlightedPosts posts={posts} />
        </div>
      </div>
    </div>
  );
}
