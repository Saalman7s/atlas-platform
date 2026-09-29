'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, BellOff, Settings, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { SheetBody, SheetFooter } from '@/components/ui/sheet';
import { AdaptiveSheet } from '@/components/common/adaptive-sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  NOTIFICATIONS_PAGE_SIZE,
  useArchiveAllNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
} from '@/hooks/use-notifications';
import type { AppNotification, NotificationFilter } from '@/types';
import { NotificationItem } from './notifications/notification-item';

export function NotificationsSheet({ trigger }: { trigger: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<NotificationFilter>('all');

  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const archiveAll = useArchiveAllNotifications();

  const handleItemClick = (notification: AppNotification) => {
    if (!notification.read_at) {
      markRead.mutate(notification.id);
    }
    setOpen(false);
    if (notification.link) {
      router.push(notification.link);
    }
  };

  return (
    <AdaptiveSheet
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
      title={t('topbar.notifications.title')}
      desktopClassName="sm:w-[500px]"
    >
      <SheetBody className="p-0 flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as NotificationFilter)}
            className="w-full relative"
          >
            <TabsList variant="line" className="w-full px-5 mb-5">
              <TabsTrigger value="all">
                {t('topbar.notifications.tabs.all')}
              </TabsTrigger>
              <TabsTrigger value="unread">
                {t('topbar.notifications.tabs.unread')}
              </TabsTrigger>
              <TabsTrigger value="team">
                {t('topbar.notifications.tabs.team')}
              </TabsTrigger>
              <div className="grow flex items-center justify-end">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      mode="icon"
                      className="mb-1"
                    >
                      <Settings className="size-4.5!" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-52"
                    side="bottom"
                    align="end"
                  >
                    <DropdownMenuItem asChild>
                      <Link href="/account/notifications" onClick={() => setOpen(false)}>
                        <Bell /> {t('topbar.notifications.settings_menu.notification_settings')}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/workspace/members" onClick={() => setOpen(false)}>
                        <Users /> {t('topbar.notifications.settings_menu.manage_members')}
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </TabsList>

            <NotificationsTabPanel
              filter="all"
              activeTab={tab}
              open={open}
              onItemClick={handleItemClick}
            />
            <NotificationsTabPanel
              filter="unread"
              activeTab={tab}
              open={open}
              onItemClick={handleItemClick}
            />
            <NotificationsTabPanel
              filter="team"
              activeTab={tab}
              open={open}
              onItemClick={handleItemClick}
            />
          </Tabs>
        </ScrollArea>
      </SheetBody>
      <SheetFooter className="border-t border-border p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Button
          variant="outline"
          onClick={() => archiveAll.mutate()}
          disabled={archiveAll.isPending}
        >
          {t('topbar.notifications.actions.archive_all')}
        </Button>
        <Button
          variant="outline"
          onClick={() => markAllRead.mutate()}
          disabled={markAllRead.isPending}
        >
          {t('topbar.notifications.actions.mark_all_read')}
        </Button>
      </SheetFooter>
    </AdaptiveSheet>
  );
}

function NotificationsTabPanel({
  filter,
  activeTab,
  open,
  onItemClick,
}: {
  filter: NotificationFilter;
  activeTab: NotificationFilter;
  open: boolean;
  onItemClick: (notification: AppNotification) => void;
}) {
  const { t } = useTranslation();
  const [limit, setLimit] = useState(NOTIFICATIONS_PAGE_SIZE);
  const { data, isLoading } = useNotificationsList(filter, open && activeTab === filter, limit);
  const notifications = data ?? [];

  return (
    <TabsContent value={filter} className="mt-0">
      {isLoading && (
        <div className="flex flex-col gap-4 px-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="size-9 rounded-full shrink-0" />
              <div className="flex grow flex-col gap-2">
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && notifications.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-sm text-muted-foreground">
          <BellOff className="size-8 text-muted-foreground/50" />
          {t(`topbar.notifications.empty.${filter}`)}
        </div>
      )}

      {!isLoading && notifications.length > 0 && (
        <div className="flex flex-col">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onClick={onItemClick}
            />
          ))}

          {notifications.length >= limit && (
            <div className="flex justify-center px-5 py-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLimit((prev) => prev + NOTIFICATIONS_PAGE_SIZE)}
              >
                {t('topbar.notifications.actions.load_more')}
              </Button>
            </div>
          )}
        </div>
      )}
    </TabsContent>
  );
}
