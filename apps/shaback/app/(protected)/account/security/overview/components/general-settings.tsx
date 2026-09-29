'use client';

import { Fragment, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { HexagonBadge } from '@/app/components/partials/common/hexagon-badge';
import {
  BadgeCheck,
  CheckCircle,
  LocateFixed,
  LucideIcon,
  Puzzle,
  ShieldCheck,
  TabletSmartphone,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

interface IGeneralSettingsItem {
  icon: LucideIcon;
  title: ReactNode;
  description: string;
  actions: ReactNode;
}
type IGeneralSettingsItems = Array<IGeneralSettingsItem>;

const GeneralSettings = () => {
  const { t } = useTranslation();

  const items: IGeneralSettingsItems = [
    {
      icon: Users,
      title: (
        <Fragment>
          {t('account.security.overview.generalSettings.preventInvitesTitle')}
          <Badge size="sm" variant="primary" appearance="light">
            {t('account.security.overview.generalSettings.badgePro')}
          </Badge>
        </Fragment>
      ),
      description: t('account.security.overview.generalSettings.preventInvitesDescription'),
      actions: <Switch size="sm" id="prevent-invites" />,
    },
    {
      icon: Puzzle,
      title: (
        <Fragment>
          {t('account.security.overview.generalSettings.preventIntegrationsTitle')}
          <Badge size="sm" variant="primary" appearance="light">
            {t('account.security.overview.generalSettings.badgePro')}
          </Badge>
        </Fragment>
      ),
      description: t('account.security.overview.generalSettings.preventIntegrationsDescription'),
      actions: <Switch size="sm" id="prevent-integrations" />,
    },
    {
      icon: LocateFixed,
      title: t('account.security.overview.generalSettings.allowLocationTitle'),
      description: t('account.security.overview.generalSettings.allowLocationDescription'),
      actions: <Switch size="sm" defaultChecked id="allow-location" />,
    },
    {
      icon: ShieldCheck,
      title: (
        <Fragment>
          {t('account.security.overview.generalSettings.pushProtectionTitle')}
          <Badge variant="info" appearance="light">
            {t('account.security.overview.generalSettings.badgeBeta')}
          </Badge>
        </Fragment>
      ),
      description: t('account.security.overview.generalSettings.pushProtectionDescription'),
      actions: (
        <Button variant="outline">{t('account.security.overview.generalSettings.pushProtectionAction')}</Button>
      ),
    },
    {
      icon: BadgeCheck,
      title: t('account.security.overview.generalSettings.publicProfileTitle'),
      description: t('account.security.overview.generalSettings.publicProfileDescription'),
      actions: <Switch size="sm" defaultChecked id="allow-public-profile" />,
    },
    {
      icon: CheckCircle,
      title: t('account.security.overview.generalSettings.allowLocationTitle'),
      description: t('account.security.overview.generalSettings.allowLocationDescription'),
      actions: <Switch size="sm" id="allow-location-2" />,
    },
    {
      icon: TabletSmartphone,
      title: (
        <Fragment>
          {t('account.security.overview.generalSettings.vulnerabilityTitle')}
          <Badge variant="info" appearance="light">
            {t('account.security.overview.generalSettings.badgeBeta')}
          </Badge>
        </Fragment>
      ),
      description: t('account.security.overview.generalSettings.vulnerabilityDescription'),
      actions: (
        <Fragment>
          <Button
            variant="outline"
            className="bg-red-100 border-red-200 text-red-600 hover:text-white hover:bg-red-500 dark:border-red-950 dark:bg-red-950/30"
          >
            {t('account.security.overview.generalSettings.disableAll')}
          </Button>
          <Button variant="outline">{t('account.security.overview.generalSettings.enableAll')}</Button>
        </Fragment>
      ),
    },
  ];

  const renderItem = (item: IGeneralSettingsItem, index: number) => {
    // Every row in this card is still a placeholder.
    const isComingSoon = true;
    
    return (
      <CardContent
        key={index}
        className="border-b border-border flex items-center flex-wrap sm:flex-nowrap justify-between py-4 gap-2.5 relative"
      >
        {isComingSoon && (
          <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px] z-10 flex items-center justify-center rounded">
            <div className="bg-primary/10 text-primary px-4 py-2 rounded-lg font-medium text-sm">
              {t('account.security.common.comingSoon')}
            </div>
          </div>
        )}
        <div className="flex items-center gap-3.5">
          <HexagonBadge
            stroke="stroke-input"
            fill="fill-muted/30"
            size="size-[50px]"
            badge={<item.icon className="text-xl text-muted-foreground" />}
          />
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 leading-none font-medium text-sm text-mono">
              {item.title}
            </span>
            <span className="text-sm text-gray700">{item.description}</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">{item.actions}</div>
      </CardContent>
    );
  };

  return (
    <Card>
      {items.map((item, index) => {
        return renderItem(item, index);
      })}
    </Card>
  );
};

export {
  GeneralSettings,
  type IGeneralSettingsItem,
  type IGeneralSettingsItems,
};
