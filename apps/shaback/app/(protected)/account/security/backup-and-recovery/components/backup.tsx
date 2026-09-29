// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/backup-and-recovery/components/backup.tsx
'use client';

import { useTranslation } from 'react-i18next';
import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';
import { BackupHistoryCard } from './backup-history-card';
import { useBackup } from './use-backup';

const Backup = () => {
  const { t } = useTranslation();
  const { table, filteredData, searchQuery, setSearchQuery } = useBackup();

  return (
    <ComingSoonOverlay
      title={t('account.security.backup.comingSoonTitle')}
      description={t('account.security.backup.comingSoonDescription')}
    >
      <BackupHistoryCard
        table={table}
        recordCount={filteredData?.length || 0}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />
    </ComingSoonOverlay>
  );
};

export { Backup };
