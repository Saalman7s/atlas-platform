'use client';

import { useTranslation } from 'react-i18next';
import { RecentUploads } from '@/app/(protected)/public-profile/profiles/default/components/recent-uploads';
import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';
import {
  BasicSettings,
  CalendarAccounts,
  CommunityBadges,
  Connections,
  PersonalInfo,
  StartNow,
  Work,
} from './components';

export function AccountUserProfileContent() {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 lg:gap-7.5">
      <div className="col-span-1">
        <div className="grid gap-5 lg:gap-7.5">
          <PersonalInfo />
          <BasicSettings />
          <Work />
          <CommunityBadges />
        </div>
      </div>
      <div className="col-span-1">
        <div className="grid gap-5 lg:gap-7.5">
          <StartNow />
          <CalendarAccounts />
          <Connections url="#" />
          <ComingSoonOverlay>
            <RecentUploads title={t('account.editProfile.myFiles')} />
          </ComingSoonOverlay>
        </div>
      </div>
    </div>
  );
}
