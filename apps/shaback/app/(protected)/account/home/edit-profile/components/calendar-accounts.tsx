'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { CalendarCog, Trash2 } from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComingSoonOverlay } from '@/components/common/coming-soon-overlay';

interface ICalendarAccountsItem {
  logo: string;
  title: string;
  email: string;
}
type ICalendarAccountsItems = Array<ICalendarAccountsItem>;

const CalendarAccounts = () => {
  const { t } = useTranslation();

  const items: ICalendarAccountsItems = [
    {
      logo: 'google-calendar.svg',
      title: 'Google',
      email: 'user@example.com',
    },
    {
      logo: 'monday.svg',
      title: 'Monday',
      email: 'user@example.com',
    },
  ];

  const renderItem = (item: ICalendarAccountsItem, index: number) => {
    return (
      <div
        key={index}
        className="flex items-center justify-between flex-wrap border border-border rounded-xl gap-2 px-3.5 py-2.5"
      >
        <div className="flex items-center flex-wrap gap-3.5">
          <img
            src={toAbsoluteUrl(`/media/brand-logos/${item.logo}`)}
            className="size-6 shrink-0"
            alt=""
          />
          <div className="flex flex-col">
            <Link
              href="#"
              className="text-sm font-medium text-mono hover:text-primary-active mb-px"
            >
              {item.title}
            </Link>
            <Link
              href="#"
              className="text-sm text-secondary-foreground hover:text-primary-active"
            >
              {item.email}
            </Link>
          </div>
        </div>
        <Button variant="ghost">
          <Trash2 />
        </Button>
      </div>
    );
  };

  return (
    <ComingSoonOverlay>
    <Card>
      <CardHeader>
        <CardTitle>
          {t('account.editProfile.calendarAccounts.title')}{' '}
          <span className="text-secondary-foreground font-medium text-sm">
            {t('account.editProfile.calendarAccounts.counter')}
          </span>
        </CardTitle>
        <Button variant="outline">
          <CalendarCog size={16} />{' '}
          {t('account.editProfile.calendarAccounts.addNew')}
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid gap-2.5">
          {items.map((item, index) => {
            return renderItem(item, index);
          })}
        </div>
      </CardContent>
    </Card>
    </ComingSoonOverlay>
  );
};

export {
  CalendarAccounts,
  type ICalendarAccountsItem,
  type ICalendarAccountsItems,
};
