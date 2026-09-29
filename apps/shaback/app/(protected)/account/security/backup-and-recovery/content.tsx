// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/backup-and-recovery/content.tsx
'use client';

import { useTranslation } from 'react-i18next';
import {
  HighlightedPosts,
  HighlightedPostsItems,
} from '@/app/components/partials/common/highlighted-posts';
import { Book, Database } from 'lucide-react';
import { Backup, BackupSettings, BackupFaq } from './components';

export function AccountBackupAndRecoveryContent() {
  const { t } = useTranslation();

  const posts: HighlightedPostsItems = [
    {
      icon: Book,
      title: t('account.security.backup.highlights.guideTitle'),
      summary: t('account.security.backup.highlights.guideSummary'),
      path: '/docs/backup-guide',
    },
    {
      icon: Database,
      title: t('account.security.backup.highlights.recoveryTitle'),
      summary: t('account.security.backup.highlights.recoverySummary'),
      path: '/docs/account-recovery',
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
      <div className="col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <Backup />
          <BackupFaq />
        </div>
      </div>
      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <BackupSettings />
          <HighlightedPosts posts={posts} />
        </div>
      </div>
    </div>
  );
}
