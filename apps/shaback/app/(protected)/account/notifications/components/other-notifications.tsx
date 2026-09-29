'use client';

import { useTranslation } from 'react-i18next';
import {
  CalendarClock,
  Send,
  CreditCard,
  AlertCircle,
  UserPlus,
  Users,
  CheckCircle,
  TrendingUp,
} from 'lucide-react';
import { CardNotification } from '@/app/components/partials/cards';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  useNotificationPreferences,
  useUpdateNotificationBulk,
  useUpdateNotificationItem,
} from '@/hooks/use-notification-preferences';
import type { NotificationCategory } from '@/types';

interface ICategoryConfig {
  category: NotificationCategory;
  icon: typeof Send;
  title: string;
  description: string;
}

// Built per render so the labels follow the active language; as a module-scope
// const the t() calls would only ever run once, at import time.
function getCategoryConfig(t: (key: string) => string): ICategoryConfig[] {
  return [
  {
    category: 'POST_PUBLISH',
    icon: Send,
    title: t('account.notifications.otherNotifications.postPublish.title'),
    description: t('account.notifications.otherNotifications.postPublish.description'),
  },
  {
    category: 'SCHEDULE_REMINDER',
    icon: CalendarClock,
    title: t('account.notifications.otherNotifications.scheduleReminder.title'),
    description: t('account.notifications.otherNotifications.scheduleReminder.description'),
  },
  {
    category: 'BILLING',
    icon: CreditCard,
    title: t('account.notifications.otherNotifications.billing.title'),
    description: t('account.notifications.otherNotifications.billing.description'),
  },
  {
    category: 'ERRORS',
    icon: AlertCircle,
    title: t('account.notifications.otherNotifications.errors.title'),
    description: t('account.notifications.otherNotifications.errors.description'),
  },
  {
    category: 'WORKSPACE_INVITE',
    icon: UserPlus,
    title: t('account.notifications.otherNotifications.workspaceInvite.title'),
    description: t('account.notifications.otherNotifications.workspaceInvite.description'),
  },
  {
    category: 'TEAM_CHANGES',
    icon: Users,
    title: t('account.notifications.otherNotifications.teamChanges.title'),
    description: t('account.notifications.otherNotifications.teamChanges.description'),
  },
  {
    category: 'REVIEW',
    icon: CheckCircle,
    title: t('account.notifications.otherNotifications.review.title'),
    description: t('account.notifications.otherNotifications.review.description'),
  },
  {
    category: 'REPORTS',
    icon: TrendingUp,
    title: t('account.notifications.otherNotifications.reports.title'),
    description: t('account.notifications.otherNotifications.reports.description'),
  },
  ];
}

const OtherNotifications = () => {
  const { t } = useTranslation();
  const categoryConfig = getCategoryConfig(t);
  const { data: preferences } = useNotificationPreferences();
  const updateItem = useUpdateNotificationItem();
  const updateBulk = useUpdateNotificationBulk();

  const itemsByCategory = new Map((preferences?.items ?? []).map((item) => [item.category, item]));
  const allEnabled = preferences ? preferences.items.every((item) => item.in_app_enabled) : false;

  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle>{t('account.notifications.otherNotifications.cardTitle')}</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="enable-all-in-app" className="text-sm">
            {t('account.notifications.otherNotifications.enableAll')}
          </Label>
          <Switch
            id="enable-all-in-app"
            size="sm"
            checked={allEnabled}
            onCheckedChange={(checked) => updateBulk.mutate({ channel: 'IN_APP', enabled: checked })}
          />
        </div>
      </CardHeader>
      <div id="notifications_cards">
        {categoryConfig.map((config) => {
          const item = itemsByCategory.get(config.category);
          return (
            <CardNotification
              key={config.category}
              icon={config.icon}
              title={config.title}
              description={config.description}
              actions={
                <Switch
                  size="sm"
                  checked={item?.in_app_enabled ?? false}
                  onCheckedChange={(checked) =>
                    updateItem.mutate({ category: config.category, channel: 'IN_APP', enabled: checked })
                  }
                />
              }
            />
          );
        })}
      </div>
    </Card>
  );
};

export { OtherNotifications, getCategoryConfig, type ICategoryConfig };
