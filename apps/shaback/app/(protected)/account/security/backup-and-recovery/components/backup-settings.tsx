// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/backup-and-recovery/components/backup-settings.tsx
'use client';

import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

interface IBackupSettingsItem {
  title: string;
  description: string;
  control: ReactNode;
}
type IBackupSettingsItems = Array<IBackupSettingsItem>;

const BackupSettings = () => {
  const { t } = useTranslation();

  const items: IBackupSettingsItems = [
    {
      title: t('account.security.backup.settings.autoTitle'),
      description: t('account.security.backup.settings.autoDescription'),
      control: <Switch id="auto-backup" size="sm" defaultChecked />,
    },
    {
      title: t('account.security.backup.settings.periodTitle'),
      description: t('account.security.backup.settings.periodDescription'),
      control: (
        <Select defaultValue="1">
          <SelectTrigger className="w-24" size="sm">
            <SelectValue placeholder={t('account.security.backup.settings.periodPlaceholder')} />
          </SelectTrigger>
          <SelectContent className="w-24">
            <SelectItem value="1">{t('account.security.backup.settings.daily')}</SelectItem>
            <SelectItem value="2">{t('account.security.backup.settings.weekly')}</SelectItem>
            <SelectItem value="3">{t('account.security.backup.settings.monthly')}</SelectItem>
            <SelectItem value="4">{t('account.security.backup.settings.yearly')}</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
    {
      title: t('account.security.backup.settings.manualTitle'),
      description: t('account.security.backup.settings.manualDescription'),
      control: (
        <Button variant="outline">{t('account.security.backup.settings.manualAction')}</Button>
      ),
    },
  ];

  const renderItem = (item: IBackupSettingsItem, index: number) => {
    return (
      <CardContent
        key={index}
        className="border-b border-border flex items-center justify-between py-4 gap-2.5"
      >
        <div className="flex flex-col justify-center gap-1.5">
          <span className="leading-none font-medium text-sm text-mono">
            {item.title}
          </span>
          <span className="text-sm text-secondary-foreground">
            {item.description}
          </span>
        </div>
        {item.control}
      </CardContent>
    );
  };

  return (
    <ComingSoonOverlay
      title={t('account.security.backup.comingSoonTitle')}
      description={t('account.security.backup.settingsComingSoonDescription')}
    >
      <Card>
        <CardHeader className="mb-1">
          <CardTitle>{t('account.security.backup.settings.title')}</CardTitle>
        </CardHeader>
        {items.map((item, index) => {
          return renderItem(item, index);
        })}
      </Card>
    </ComingSoonOverlay>
  );
};

export { BackupSettings, type IBackupSettingsItem, type IBackupSettingsItems };
