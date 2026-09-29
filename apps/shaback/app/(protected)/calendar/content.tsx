'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { formatDateToYmd } from '@/lib/date-time';
import {
  getJalaliDayOfMonth,
  getJalaliMonthGrid,
  getJalaliMonthNumber,
  getJalaliWeekDays,
  getJalaliYear,
} from '@/lib/jalali-calendar-utils';
import { getOccasionsForJalaliMonth } from '@/lib/iranian-occasions-data';
import { EventCalendar } from '@/components/ui/calendar/event-calendar';
import type { CalendarEvent, CalendarView } from '@/components/ui/calendar/types';
import type { DayOccasion } from '@/components/ui/calendar/occasion-badge';
import { AgendaDaysToShow } from '@/components/ui/calendar/constants';
import { ContentLoader } from '@/components/common/content-loader';
import {
  postToCalendarEvent,
  useCalendarPosts,
  useReschedulePost,
} from './use-calendar-posts';
import { useWorkspaceOccasions } from './use-calendar-occasions';
import { ManageOccasionsPopover } from './manage-occasions-popover';
import { CalendarFilterBar, type CalendarFilters } from './calendar-filter-bar';

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function endOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function getVisibleRange(view: CalendarView, currentDate: Date): { from: Date; to: Date } {
  if (view === 'month') {
    const grid = getJalaliMonthGrid(currentDate);
    return { from: startOfDay(grid[0]), to: endOfDay(grid[grid.length - 1]) };
  }
  if (view === 'week') {
    const week = getJalaliWeekDays(currentDate);
    return { from: startOfDay(week[0]), to: endOfDay(week[week.length - 1]) };
  }
  if (view === 'day') {
    return { from: startOfDay(currentDate), to: endOfDay(currentDate) };
  }
  // agenda
  const end = new Date(currentDate);
  end.setDate(end.getDate() + AgendaDaysToShow - 1);
  return { from: startOfDay(currentDate), to: endOfDay(end) };
}

export function CalendarContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [view, setView] = useState<CalendarView>('month');
  const [filters, setFilters] = useState<CalendarFilters>({});

  const { from, to } = useMemo(() => getVisibleRange(view, currentDate), [view, currentDate]);

  const { data: posts, isLoading } = useCalendarPosts(
    activeWorkspaceId,
    from.toISOString(),
    to.toISOString(),
    filters,
  );

  const reschedulePost = useReschedulePost(activeWorkspaceId);
  const { data: customOccasions } = useWorkspaceOccasions(activeWorkspaceId);

  const events: CalendarEvent[] = useMemo(() => {
    if (!posts) return [];
    return posts
      .map((post) => postToCalendarEvent(post, t))
      .filter((event): event is NonNullable<typeof event> => event !== null);
  }, [posts, t]);

  const handleEventClick = (event: CalendarEvent) => {
    router.push(`/posts/${event.id}/edit`);
  };

  const handleSlotClick = (date: Date) => {
    router.push(`/posts/create?date=${formatDateToYmd(date)}`);
  };

  const getOccasionsForDay = (day: Date): DayOccasion[] => {
    const jalaliYear = getJalaliYear(day);
    const jalaliMonth = getJalaliMonthNumber(day);
    const jalaliDay = getJalaliDayOfMonth(day);

    const staticOccasions = getOccasionsForJalaliMonth(jalaliYear, jalaliMonth)
      .filter((o) => o.jalaliDay === jalaliDay)
      .map((o) => ({ title: o.title, category: o.category }));

    const custom = (customOccasions ?? [])
      .filter((o) => o.jalali_month === jalaliMonth && o.jalali_day === jalaliDay)
      .map((o) => ({ title: o.title, category: 'custom' as const }));

    return [...staticOccasions, ...custom];
  };

  const handleEventReschedule = (event: CalendarEvent, newStart: Date) => {
    if (newStart.getTime() <= Date.now()) {
      return;
    }
    reschedulePost.mutate({ postId: event.id, scheduledAtIso: newStart.toISOString() });
  };

  if (isLoading && !posts) {
    return <ContentLoader className="h-96" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CalendarFilterBar
          workspaceId={activeWorkspaceId}
          filters={filters}
          onFiltersChange={setFilters}
        />
        <ManageOccasionsPopover workspaceId={activeWorkspaceId} />
      </div>
      <EventCalendar
        events={events}
        view={view}
        onViewChange={setView}
        currentDate={currentDate}
        onCurrentDateChange={setCurrentDate}
        onEventClick={handleEventClick}
        onSlotClick={handleSlotClick}
        onEventReschedule={handleEventReschedule}
        getOccasionsForDay={getOccasionsForDay}
      />
    </div>
  );
}
