'use client';

import { Fragment, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  HighlightedPosts,
  HighlightedPostsItems,
} from '@/app/components/partials/common/highlighted-posts';
import { ShieldCheck, ShieldOff, ShieldQuestion } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { FeaturesHighlight } from '@/app/(protected)/public-profile/profiles/creator/components/features-highlight';
import {
  Authentification,
  GeneralSettings,
  LoginSessions,
  ProductInsight,
  QuickSettings,
  TrustedDevices,
} from './components';
import { api } from '@/lib/axios';

interface UserSession {
  id: string;
  jti: string;
  auth_method: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  is_current: boolean;
}

export function AccountOverviewContent() {
  const { t } = useTranslation();
  const [iosCount, setIosCount] = useState(0);
  const [androidCount, setAndroidCount] = useState(0);

  useEffect(() => {
    const loadSessionStats = async () => {
      try {
        const { data } = await api.get<UserSession[]>('/api/v1/auth/sessions');
        let ios = 0;
        let android = 0;
        
        data.forEach((session) => {
          const ua = (session.user_agent || '').toLowerCase();
          if (ua.includes('iphone') || ua.includes('ipad')) {
            ios++;
          } else if (ua.includes('android')) {
            android++;
          }
        });
        
        setIosCount(ios);
        setAndroidCount(android);
      } catch (err) {
        console.error('Error loading session stats:', err);
      }
    };

    loadSessionStats();
  }, []);

  const posts: HighlightedPostsItems = [
    {
      icon: ShieldOff,
      title: t('account.security.overview.highlights.sessionsTitle'),
      summary: t('account.security.overview.highlights.sessionsSummary'),
      path: '/account/security/device-management',
    },
    {
      icon: ShieldCheck,
      title: t('account.security.overview.highlights.logTitle'),
      summary: t('account.security.overview.highlights.logSummary'),
      path: '/account/security/security-log',
    },
    {
      icon: ShieldQuestion,
      title: t('account.security.overview.highlights.authTitle'),
      summary: t('account.security.overview.highlights.authSummary'),
      path: '/account/security/overview',
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      <div className="col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <FeaturesHighlight
            image={
              <Fragment>
                <img
                  src={toAbsoluteUrl('/media/illustrations/5.svg')}
                  className="dark:hidden max-h-36"
                  alt="image"
                />
                <img
                  src={toAbsoluteUrl('/media/illustrations/5-dark.svg')}
                  className="light:hidden max-h-36"
                  alt="image"
                />
              </Fragment>
            }
            title={<>{t('account.security.overview.featuresTitle')}</>}
            description={t('account.security.overview.featuresDescription')}
            more={{
              title: t('account.security.overview.featuresMore'),
              url: '/account/security/device-management',
            }}
            features={[
              [t('account.security.overview.features.sessions'), t('account.security.overview.features.devices')],
              [t('account.security.overview.features.loginHistory'), t('account.security.overview.features.mfa')],
            ]}
          />
          <GeneralSettings />
          <Authentification />
          <QuickSettings />
          <LoginSessions />
          <TrustedDevices />
        </div>
      </div>
      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <ProductInsight
            image={
              <Fragment>
                <img
                  src={toAbsoluteUrl('/media/brand-logos/apple-black.svg')}
                  className="dark:hidden h-5"
                  alt="image"
                />
                <img
                  src={toAbsoluteUrl('/media/brand-logos/apple-white.svg')}
                  className="light:hidden h-5"
                  alt="image"
                />
              </Fragment>
            }
            title="iOS"
            description={t('account.security.overview.insight.activeSessions')}
            number={iosCount}
          />
          <ProductInsight
            image={
              <img
                src={toAbsoluteUrl('/media/brand-logos/android.svg')}
                className="h-5"
                alt="image"
              />
            }
            title={t('account.security.overview.insight.android')}
            description={t('account.security.overview.insight.activeSessions')}
            number={androidCount}
          />
          <HighlightedPosts posts={posts} />
        </div>
      </div>
    </div>
  );
}
