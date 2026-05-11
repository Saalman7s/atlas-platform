'use client';

import {
  ChannelStats,
  EarningsChart,
  EntryCallout,
  Highlights,
  TeamMeeting,
  Teams,
} from './components';
import { useDashboardOverview } from '@/hooks/useAPI';

export function Demo1LightSidebarContent() {
  const { data } = useDashboardOverview();

  const summary = data?.summary;
  const monthlyActivity = data?.monthlyActivity || [];
  const recentSites = data?.recentSites || [];
  const nextEvents = data?.nextEvents;

  return (
    <div className="grid gap-5 lg:gap-7.5">
      <div className="grid lg:grid-cols-3 gap-y-5 lg:gap-7.5 items-stretch">
        <div className="lg:col-span-1">
          <div className="grid grid-cols-2 gap-5 lg:gap-7.5 h-full items-stretch">
            <ChannelStats summary={summary} />
          </div>
        </div>
        <div className="lg:col-span-2">
          <EntryCallout className="h-full" summary={summary} />
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
        <div className="lg:col-span-1">
          <Highlights limit={3} summary={summary} />
        </div>
        <div className="lg:col-span-2">
          <EarningsChart monthlyActivity={monthlyActivity} />
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
        <div className="lg:col-span-1">
          <TeamMeeting nextEvents={nextEvents} />
        </div>
        <div className="lg:col-span-2">
          <Teams sites={recentSites} />
        </div>
      </div>
    </div>
  );
}
