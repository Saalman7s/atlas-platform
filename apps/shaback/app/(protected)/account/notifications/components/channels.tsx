'use client';

import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CardNotification } from '@/app/components/partials/cards';
import { LucideIcon, MessageSquare, Send, Phone, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  useNotificationPreferences,
  useUpdateNotificationItem,
  useUpdateNotificationMaster,
} from '@/hooks/use-notification-preferences';
import { getCategoryConfig } from './other-notifications';

interface IChannelsItem {
  icon: LucideIcon;
  title: string;
  description: string;
  button?: boolean;
  status?: 'active' | 'coming-soon';
  actions: ReactNode;
}
type IChannelsItems = Array<IChannelsItem>;

const EitaaSettingsDialog = () => {
  const { t } = useTranslation();
  const { data: preferences } = useNotificationPreferences();
  const updateItem = useUpdateNotificationItem();
  const itemsByCategory = new Map((preferences?.items ?? []).map((item) => [item.category, item]));

  return (
    <Dialog>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" mode="icon" disabled={!preferences?.eitaa_master_enabled}>
              <Settings className="size-4" />
            </Button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent>{t('account.notifications.channels.eitaa.settingsButton')}</TooltipContent>
      </Tooltip>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('account.notifications.channels.eitaa.dialogTitle')}</DialogTitle>
          <DialogDescription>{t('account.notifications.channels.eitaa.dialogDescription')}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {getCategoryConfig(t).map((config) => {
            const item = itemsByCategory.get(config.category);
            return (
              <div key={config.category} className="flex items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-mono">{config.title}</span>
                    {item?.differs_from_in_app && (
                      <Badge variant="warning" appearance="light" size="sm">
                        {t('account.notifications.channels.eitaa.differsBadge')}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-secondary-foreground">{config.description}</span>
                </div>
                <Switch
                  size="sm"
                  checked={item?.eitaa_enabled ?? false}
                  onCheckedChange={(checked) =>
                    updateItem.mutate({ category: config.category, channel: 'EITAA', enabled: checked })
                  }
                />
              </div>
            );
          })}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t('account.notifications.channels.eitaa.close')}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const EitaaActions = () => {
  const { t } = useTranslation();
  const { data: preferences } = useNotificationPreferences();
  const updateMaster = useUpdateNotificationMaster();
  const available = preferences?.eitaa_available ?? false;

  const switchEl = (
    <Switch
      size="sm"
      disabled={!available}
      checked={preferences?.eitaa_master_enabled ?? false}
      onCheckedChange={(checked) => updateMaster.mutate(checked)}
    />
  );

  return (
    <div className="flex items-center gap-2.5">
      {available ? (
        switchEl
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>
            <span>{switchEl}</span>
          </TooltipTrigger>
          <TooltipContent>{t('account.notifications.channels.eitaa.unavailableTooltip')}</TooltipContent>
        </Tooltip>
      )}
      <EitaaSettingsDialog />
    </div>
  );
};

const Channels = () => {
  const { t } = useTranslation();
  const items: IChannelsItems = [
    {
      icon: Phone,
      title: t('account.notifications.channels.sms.title'),
      description: t('account.notifications.channels.sms.description'),
      button: true,
      status: 'active',
      actions: <Switch id="size-sm" size="sm" defaultChecked />,
    },
    {
      icon: Send,
      title: t('account.notifications.channels.eitaa.title'),
      description: t('account.notifications.channels.eitaa.description'),
      button: true,
      status: 'active',
      actions: <EitaaActions />,
    },
    {
      icon: MessageSquare,
      title: t('account.notifications.channels.rubika.title'),
      description: t('account.notifications.channels.rubika.description'),
      button: true,
      status: 'active',
      actions: <Switch id="size-sm" size="sm" />,
    },
    {
      icon: MessageSquare,
      title: t('account.notifications.channels.bale.title'),
      description: t('account.notifications.channels.bale.description'),
      button: true,
      status: 'coming-soon',
      actions: (
        <Badge variant="outline" className="text-muted-foreground">
          {t('common.coming_soon.badge')}
        </Badge>
      ),
    },
    {
      icon: MessageSquare,
      title: t('account.notifications.channels.gap.title'),
      description: t('account.notifications.channels.gap.description'),
      button: false,
      status: 'coming-soon',
      actions: (
        <Badge variant="outline" className="text-muted-foreground">
          {t('common.coming_soon.badge')}
        </Badge>
      ),
    },
  ];

  const renderItem = (item: IChannelsItem, index: number) => {
    return (
      <CardNotification
        icon={item.icon}
        title={item.title}
        description={item.description}
        button={item.button}
        actions={item.actions}
        key={index}
      />
    );
  };

  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle>{t('account.notifications.channels.cardTitle')}</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="size-sm" className="text-sm">
            {t('account.notifications.channels.enableAll')}
          </Label>
          <Switch id="size-sm" size="sm" />
        </div>
      </CardHeader>
      <div id="notifications_cards">
        {items.map((item, index) => {
          return renderItem(item, index);
        })}
      </div>
    </Card>
  );
};

export { Channels, type IChannelsItem, type IChannelsItems };
