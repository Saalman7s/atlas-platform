// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/backup-and-recovery/components/backup.tsx
// Mock backup history. Placeholder rows only — the card sits behind a
// coming-soon overlay until real backup/restore ships.

import type { TFunction } from 'i18next';

export interface IData {
  id: string;
  when: {
    duration: string;
    datetime: string;
  };
  details: {
    title: string;
    pages: string;
    media: string;
  };
}

export function getBackupData(t: TFunction): IData[] {
  return [
  {
    id: '1',
    when: {
      duration: t('account.backup.durations.sevenMinutesAgo'),
      datetime: '۱۴۰۳/۱۲/۱۵، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.quickBackupRoutine'),
      pages: '۴۷',
      media: '۲۳۵',
    },
  },
  {
    id: '2',
    when: {
      duration: t('account.backup.durations.today'),
      datetime: '۱۴۰۳/۱۲/۱۵، ۲:۰۹:۲۶ صبح',
    },
    details: {
      title: t('account.backup.titles.morningSync'),
      pages: '۱۲',
      media: '۱۲۰',
    },
  },
  {
    id: '3',
    when: {
      duration: t('account.backup.durations.yesterday'),
      datetime: '۱۴۰۳/۱۲/۱۴، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.morningSync'),
      pages: '۱۲',
      media: '۱۲۰',
    },
  },
  {
    id: '4',
    when: {
      duration: t('account.backup.durations.twoDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۳، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.endOfDayArchive'),
      pages: '۸',
      media: '۱۰۹',
    },
  },
  {
    id: '5',
    when: {
      duration: t('account.backup.durations.yesterday'),
      datetime: '۱۴۰۳/۱۲/۱۴، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.endOfDayArchive'),
      pages: '۸',
      media: '۱۰۹',
    },
  },
  {
    id: '6',
    when: {
      duration: t('account.backup.durations.twoDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۳، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.systemUpdateMidweek'),
      pages: '۱۲',
      media: '۱۵۰',
    },
  },
  {
    id: '7',
    when: {
      duration: t('account.backup.durations.threeDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۲، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyFullBackup'),
      pages: '۲۳۶',
      media: '۳۲۷۶',
    },
  },
  {
    id: '8',
    when: {
      duration: t('account.backup.durations.fourDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۱، ۱:۱۷:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyBackupDocuments'),
      pages: '۱۶',
      media: '۳۲',
    },
  },
  {
    id: '9',
    when: {
      duration: t('account.backup.durations.fiveDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۰، ۲:۳۴:۱۳ صبح',
    },
    details: {
      title: t('account.backup.titles.quickDataBackupUserProfile'),
      pages: '۱۲',
      media: '۱۷',
    },
  },
  {
    id: '10',
    when: {
      duration: t('account.backup.durations.sixDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۹، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyDataBackupInvoices'),
      pages: '۵',
      media: '۳',
    },
  },
  {
    id: '11',
    when: {
      duration: t('account.backup.durations.sevenDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۸، ۱۰:۱۵:۴۳ صبح',
    },
    details: {
      title: t('account.backup.titles.systemMaintenance'),
      pages: '۲۰',
      media: '۵۰',
    },
  },
  {
    id: '12',
    when: {
      duration: t('account.backup.durations.eightDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۷، ۱۱:۰۵:۳۳ صبح',
    },
    details: {
      title: t('account.backup.titles.databaseOptimization'),
      pages: '۱۵',
      media: '۶۰',
    },
  },
  {
    id: '13',
    when: {
      duration: t('account.backup.durations.nineDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۶، ۱:۲۵:۲۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.nightlyCleanup'),
      pages: '۱۰',
      media: '۱۰۰',
    },
  },
  {
    id: '14',
    when: {
      duration: t('account.backup.durations.tenDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۵، ۳:۴۵:۱۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.monthlyReportGeneration'),
      pages: '۳۰',
      media: '۲۰۰',
    },
  },
  {
    id: '15',
    when: {
      duration: t('account.backup.durations.today'),
      datetime: '۱۴۰۳/۱۲/۱۵، ۲:۰۹:۲۶ صبح',
    },
    details: {
      title: t('account.backup.titles.morningSync'),
      pages: '۱۲',
      media: '۱۲۰',
    },
  },
  {
    id: '16',
    when: {
      duration: t('account.backup.durations.today'),
      datetime: '۱۴۰۳/۱۲/۱۵، ۲:۰۹:۲۶ صبح',
    },
    details: {
      title: t('account.backup.titles.morningSync'),
      pages: '۱۲',
      media: '۱۲۰',
    },
  },
  {
    id: '17',
    when: {
      duration: t('account.backup.durations.today'),
      datetime: '۱۴۰۳/۱۲/۱۴، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.endOfDayArchive'),
      pages: '۸',
      media: '۱۰۹',
    },
  },
  {
    id: '18',
    when: {
      duration: t('account.backup.durations.yesterday'),
      datetime: '۱۴۰۳/۱۲/۱۴، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.endOfDayArchive'),
      pages: '۸',
      media: '۱۰۹',
    },
  },
  {
    id: '19',
    when: {
      duration: t('account.backup.durations.twoDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۳، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.systemUpdateMidweek'),
      pages: '۱۲',
      media: '۱۵۰',
    },
  },
  {
    id: '20',
    when: {
      duration: t('account.backup.durations.threeDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۲، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyFullBackup'),
      pages: '۲۳۶',
      media: '۳۲۷۶',
    },
  },
  {
    id: '21',
    when: {
      duration: t('account.backup.durations.fourDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۱، ۱:۱۷:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyBackupDocuments'),
      pages: '۱۶',
      media: '۳۲',
    },
  },
  {
    id: '22',
    when: {
      duration: t('account.backup.durations.fiveDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۱۰، ۲:۳۴:۱۳ صبح',
    },
    details: {
      title: t('account.backup.titles.quickDataBackupUserProfile'),
      pages: '۱۲',
      media: '۱۷',
    },
  },
  {
    id: '23',
    when: {
      duration: t('account.backup.durations.sixDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۹، ۹:۲۴:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyDataBackupInvoices'),
      pages: '۵',
      media: '۳',
    },
  },
  {
    id: '24',
    when: {
      duration: t('account.backup.durations.sevenDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۸، ۱۰:۱۵:۴۳ صبح',
    },
    details: {
      title: t('account.backup.titles.systemMaintenance'),
      pages: '۲۰',
      media: '۵۰',
    },
  },
  {
    id: '25',
    when: {
      duration: t('account.backup.durations.eightDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۷، ۱۱:۰۵:۳۳ صبح',
    },
    details: {
      title: t('account.backup.titles.databaseOptimization'),
      pages: '۱۵',
      media: '۶۰',
    },
  },
  {
    id: '26',
    when: {
      duration: t('account.backup.durations.nineDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۶، ۱:۲۵:۲۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.nightlyCleanup'),
      pages: '۱۰',
      media: '۱۰۰',
    },
  },
  {
    id: '27',
    when: {
      duration: t('account.backup.durations.tenDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۵، ۳:۴۵:۱۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.monthlyReportGeneration'),
      pages: '۳۰',
      media: '۲۰۰',
    },
  },
  {
    id: '28',
    when: {
      duration: t('account.backup.durations.elevenDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۴، ۵:۵۵:۰۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.securityPatchInstall'),
      pages: '۲۵',
      media: '۷۵',
    },
  },
  {
    id: '29',
    when: {
      duration: t('account.backup.durations.twelveDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۳، ۷:۰۵:۵۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.logFileCleanup'),
      pages: '۱۸',
      media: '۸۵',
    },
  },
  {
    id: '30',
    when: {
      duration: t('account.backup.durations.thirteenDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۲، ۹:۱۵:۴۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.routineDataBackup'),
      pages: '۲۲',
      media: '۹۵',
    },
  },
  {
    id: '31',
    when: {
      duration: t('account.backup.durations.fourteenDaysAgo'),
      datetime: '۱۴۰۳/۱۲/۰۱، ۱۱:۲۵:۳۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.serverMaintenance'),
      pages: '۲۸',
      media: '۶۵',
    },
  },
  {
    id: '32',
    when: {
      duration: t('account.backup.durations.fifteenDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۳۰، ۱۲:۳۵:۲۳ صبح',
    },
    details: {
      title: t('account.backup.titles.nightDataSync'),
      pages: '۱۴',
      media: '۱۰۵',
    },
  },
  {
    id: '33',
    when: {
      duration: t('account.backup.durations.sixteenDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۹، ۲:۴۵:۱۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyDataAudit'),
      pages: '۳۲',
      media: '۱۱۵',
    },
  },
  {
    id: '34',
    when: {
      duration: t('account.backup.durations.seventeenDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۸، ۴:۵۵:۰۳ صبح',
    },
    details: {
      title: t('account.backup.titles.systemLogBackup'),
      pages: '۴۰',
      media: '۱۲۵',
    },
  },
  {
    id: '35',
    when: {
      duration: t('account.backup.durations.eighteenDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۷، ۶:۰۵:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyEndDataArchive'),
      pages: '۳۵',
      media: '۱۳۵',
    },
  },
  {
    id: '36',
    when: {
      duration: t('account.backup.durations.nineteenDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۶، ۸:۱۵:۴۳ صبح',
    },
    details: {
      title: t('account.backup.titles.fullSystemBackup'),
      pages: '۵۰',
      media: '۱۴۵',
    },
  },
  {
    id: '37',
    when: {
      duration: t('account.backup.durations.twentyDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۵، ۱۰:۲۵:۳۳ صبح',
    },
    details: {
      title: t('account.backup.titles.quickDatabaseBackup'),
      pages: '۳۸',
      media: '۱۵۵',
    },
  },
  {
    id: '38',
    when: {
      duration: t('account.backup.durations.twentyOneDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۴، ۱۲:۳۵:۲۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.nightSecurityCheck'),
      pages: '۲۷',
      media: '۱۶۵',
    },
  },
  {
    id: '39',
    when: {
      duration: t('account.backup.durations.twentyTwoDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۳، ۲:۴۵:۱۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.routineSystemCheck'),
      pages: '۴۲',
      media: '۱۷۵',
    },
  },
  {
    id: '40',
    when: {
      duration: t('account.backup.durations.twentyThreeDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۲، ۴:۵۵:۰۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.monthlyMaintenance'),
      pages: '۳۶',
      media: '۱۸۵',
    },
  },
  {
    id: '41',
    when: {
      duration: t('account.backup.durations.twentyFourDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۱، ۶:۰۵:۵۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.yearEndBackup'),
      pages: '۴۸',
      media: '۱۹۵',
    },
  },
  {
    id: '42',
    when: {
      duration: t('account.backup.durations.twentyFiveDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۲۰، ۸:۱۵:۴۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.quickBackupRoutine'),
      pages: '۴۷',
      media: '۲۳۵',
    },
  },
  {
    id: '43',
    when: {
      duration: t('account.backup.durations.twentySixDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۱۹، ۱۰:۲۵:۳۳ بعدازظهر',
    },
    details: {
      title: t('account.backup.titles.morningSync'),
      pages: '۱۲',
      media: '۱۲۰',
    },
  },
  {
    id: '44',
    when: {
      duration: t('account.backup.durations.twentySevenDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۱۸، ۱۲:۳۵:۲۳ صبح',
    },
    details: {
      title: t('account.backup.titles.endOfDayArchive'),
      pages: '۸',
      media: '۱۰۹',
    },
  },
  {
    id: '45',
    when: {
      duration: t('account.backup.durations.twentyEightDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۱۷، ۲:۴۵:۱۳ صبح',
    },
    details: {
      title: t('account.backup.titles.systemUpdateMidweek'),
      pages: '۱۲',
      media: '۱۵۰',
    },
  },
  {
    id: '46',
    when: {
      duration: t('account.backup.durations.twentyNineDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۱۶، ۴:۵۵:۰۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyFullBackup'),
      pages: '۲۳۶',
      media: '۳۲۷۶',
    },
  },
  {
    id: '47',
    when: {
      duration: t('account.backup.durations.thirtyDaysAgo'),
      datetime: '۱۴۰۳/۱۱/۱۵، ۶:۰۵:۵۳ صبح',
    },
    details: {
      title: t('account.backup.titles.weeklyBackupDocuments'),
      pages: '۱۶',
      media: '۳۲',
    },
  },
];
}
