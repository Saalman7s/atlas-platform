'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import {
  Archive,
  Calendar,
  CheckSquare,
  Settings,
  Settings2,
  Shield,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Item1 from './notifications/item-1';
import Item2 from './notifications/item-2';
import Item3 from './notifications/item-3';
import Item4 from './notifications/item-4';
import Item5 from './notifications/item-5';
import Item6 from './notifications/item-6';
import Item7 from './notifications/item-7';
import Item8 from './notifications/item-8';
import Item9 from './notifications/item-9';
import Item10 from './notifications/item-10';
import Item11 from './notifications/item-11';
import Item12 from './notifications/item-12';
import Item13 from './notifications/item-13';
import Item15 from './notifications/item-15';
import Item16 from './notifications/item-16';
import Item17 from './notifications/item-17';

export function SheetNotifications({ trigger }: { trigger: ReactNode }) {
  const { t } = useTranslation();
  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="p-0 sm:max-w-[500px]">
        <SheetHeader className="mb-0">
          <h3 className="text-base font-semibold p-3 text-gray-900">
            {t('topbar.notifications.title')}
          </h3>
        </SheetHeader>
        <SheetBody className="grow p-0">
          <Tabs defaultValue="all" className="w-full relative">
            <TabsList variant="line" className="w-full px-5 mb-5">
              <TabsTrigger value="all">
                {t('topbar.notifications.tabs.all')}
              </TabsTrigger>
              <TabsTrigger value="inbox" className="relative">
                {t('topbar.notifications.tabs.inbox')}
                <div className="w-1.5 h-1.5 rounded-full bg-success absolute top-1 -end-1" />
              </TabsTrigger>
              <TabsTrigger value="team">
                {t('topbar.notifications.tabs.team')}
              </TabsTrigger>
              <TabsTrigger value="following">
                {t('topbar.notifications.tabs.following')}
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
                    className="w-44"
                    side="bottom"
                    align="end"
                    >
                      <DropdownMenuItem asChild>
                        <Link href="/workspace/all">
                          <Users /> {t('topbar.menu.invite_users')}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                          <Settings2 />
                          <span>{t('topbar.menu.team_settings')}</span>
                        </DropdownMenuSubTrigger>
                        <DropdownMenuPortal>
                          <DropdownMenuSubContent className="w-44">
                            <DropdownMenuItem asChild>
                              <Link href="/workspace/all">
                                <Shield />
                                {t('topbar.menu.find_members')}
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href="/workspace/all">
                                <Calendar /> {t('topbar.menu.meetings')}
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href="/workspace/all">
                                <Shield /> {t('topbar.menu.group_settings')}
                              </Link>
                            </DropdownMenuItem>
                        </DropdownMenuSubContent>
                      </DropdownMenuPortal>
                    </DropdownMenuSub>
                    <DropdownMenuItem asChild>
                      <Link href="/account/security">
                        <Shield /> {t('topbar.menu.group_settings')}
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </TabsList>

            {/* All Tab */}
            <TabsContent value="all" className="mt-0">
              <div className="flex flex-col gap-5 overflow-y-auto">
                <Item1
                  userName="Joe Lincoln"
                  avatar="300-4.png"
                  description={t('topbar.notifications.samples.mentioned_you_in')}
                  link={t('topbar.notifications.samples.latest_trends')}
                  label={t('topbar.notifications.samples.topic')}
                  time={t('topbar.notifications.samples.time_18_mins_ago')}
                  specialist={t('topbar.notifications.samples.web_design_2024')}
                  text={t('topbar.notifications.samples.expert_opinion')}
                />
                <Item2 />
                <Item3
                  userName="Guy Hawkins"
                  avatar="300-27.png"
                  badgeColor="online"
                  description={t('topbar.notifications.samples.requested_access_to')}
                  link={t('topbar.notifications.samples.airspace')}
                  day={t('topbar.notifications.samples.project')}
                  date={t('topbar.notifications.samples.time_14_hours_ago')}
                  info={t('topbar.notifications.samples.dev_team')}
                />
                <Item4 />
                <Item5
                  userName="Raymond Pawell"
                  avatar="300-11.png"
                  badgeColor="busy"
                  description={t('topbar.notifications.samples.posted_new_article')}
                  link={t('topbar.notifications.samples.roadmap_2024')}
                  day=""
                  date={t('topbar.notifications.samples.time_1_hour_ago')}
                  info={t('topbar.notifications.samples.roadmap')}
                />
                <Item6 />
              </div>
            </TabsContent>

            {/* Inbox Tab */}
            <TabsContent value="inbox" className="mt-0">
              <div className="flex flex-col gap-5 overflow-y-auto">
                <Item10 />
                <Item11 />
                <Item12 />
                <Item13 />
                <Item3
                  userName="Benjamin Harris"
                  avatar="300-30.png"
                  badgeColor="away"
                  description={t(
                    'topbar.notifications.samples.requested_upgrade_plan',
                  )}
                  link=""
                  day=""
                  date={t('topbar.notifications.samples.time_4_days_ago')}
                  info={t('topbar.notifications.samples.marketing')}
                />
                <Item5
                  userName="Isaac Morgan"
                  avatar="300-24.png"
                  badgeColor={undefined}
                  description={t('topbar.notifications.samples.mentioned_you_in')}
                  link={t('topbar.notifications.samples.data_transmission')}
                  day={t('topbar.notifications.samples.topic')}
                  date={t('topbar.notifications.samples.time_6_days_ago')}
                  info={t('topbar.notifications.samples.dev_team')}
                />
              </div>
            </TabsContent>

            {/* Team Tab */}
            <TabsContent value="team" className="mt-0">
              <div className="flex flex-col gap-5 overflow-y-auto">
                <Item7 />
                <Item5
                  userName="Adrian Vale"
                  avatar="300-6.png"
                  badgeColor={undefined}
                  description={t('topbar.notifications.samples.posted_new_article')}
                  link={t('topbar.notifications.samples.marketing')}
                  day={t('topbar.notifications.samples.to_13_may')}
                  date={t('topbar.notifications.samples.time_2_days_ago')}
                  info={t('topbar.notifications.samples.marketing')}
                />
                <Item8 />
                <Item1
                  userName="Selene Silverleaf"
                  avatar="300-21.png"
                  description={t('topbar.notifications.samples.commented_on')}
                  link={t('topbar.notifications.samples.sitesculpt')}
                  label=""
                  time={t('topbar.notifications.samples.time_4_days_ago')}
                  specialist={t('topbar.notifications.samples.manager')}
                  text={t('topbar.notifications.samples.design_stunning')}
                />
                <Item3
                  userName="Thalia Fox"
                  avatar="300-13.png"
                  badgeColor={undefined}
                  description={t(
                    'topbar.notifications.samples.has_invited_you_to_join',
                  )}
                  link={t('topbar.notifications.samples.design_research')}
                  day=""
                  date={t('topbar.notifications.samples.time_4_days_ago')}
                  info={t('topbar.notifications.samples.dev_team')}
                />
              </div>
            </TabsContent>

            {/* Following Tab */}
            <TabsContent value="following" className="mt-0">
              <div className="flex flex-col gap-5 overflow-y-auto">
                <Item9 />
                <Item15 />
                <Item16 />
                <Item5
                  userName="Chloe Morgan"
                  avatar="300-34.png"
                  badgeColor={undefined}
                  description={t('topbar.notifications.samples.posted_new_article')}
                  link={t('topbar.notifications.samples.user_experience')}
                  day=""
                  date={t('topbar.notifications.samples.time_1_day_ago')}
                  info={t('topbar.notifications.samples.nexus')}
                />
                <Item17 />
                <Item3
                  userName="Thalia Fox"
                  avatar="300-13.png"
                  badgeColor={undefined}
                  description={t(
                    'topbar.notifications.samples.has_invited_you_to_join',
                  )}
                  link={t('topbar.notifications.samples.design_research')}
                  day=""
                  date={t('topbar.notifications.samples.time_4_days_ago')}
                  info={t('topbar.notifications.samples.dev_team')}
                />
              </div>
            </TabsContent>
          </Tabs>
        </SheetBody>
        <SheetFooter className="border-t border-gray-100 p-5 grid grid-cols-2 gap-2.5">
          <Button variant="outline" size="sm">
            <Archive className="w-4 h-4" />{' '}
            {t('topbar.notifications.actions.archive_all')}
          </Button>
          <Button variant="outline" size="sm">
            <CheckSquare className="w-4 h-4" />{' '}
            {t('topbar.notifications.actions.mark_all_read')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
