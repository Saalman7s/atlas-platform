'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/logs/page.tsx (pattern)

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { KeenIcon } from '@/components/ui/keenicons';
import { toJalaliDateTime } from '@atlas/persian-date';
import { useOrderContext } from '../components/order-context';
import { getJobStatusLabel, getJobStatusVariant, getOrderStatusLabel } from '../constants/status';

type TimelineEvent = {
  key: string;
  icon: string;
  variant: NonNullable<BadgeProps['variant']>;
  title: string;
  at: string;
};

export default function OrderHistoryPage() {
  const { order } = useOrderContext();

  const unsortedEvents: TimelineEvent[] = [
    {
      key: 'created',
      icon: 'plus-circle',
      variant: 'info',
      title: 'سفارش ایجاد شد',
      at: order.createdAt,
    },
    ...order.jobs.flatMap((job): TimelineEvent[] => {
      const jobEvents: TimelineEvent[] = [];
      if (job.startedAt) {
        jobEvents.push({
          key: `${job.id}-started`,
          icon: 'setting-3',
          variant: 'info',
          title: `Job ${job.id.slice(0, 8)} شروع پردازش (${job.provider ?? 'unknown'})`,
          at: job.startedAt,
        });
      }
      if (job.completedAt) {
        jobEvents.push({
          key: `${job.id}-completed`,
          icon: job.status === 'FAILED' ? 'cross-circle' : 'check-circle',
          variant: getJobStatusVariant(job.status),
          title: `Job ${job.id.slice(0, 8)} ${getJobStatusLabel(job.status)}${job.error ? `: ${job.error}` : ''}`,
          at: job.completedAt,
        });
      }
      return jobEvents;
    }),
    {
      key: 'updated',
      icon: 'time',
      variant: 'secondary',
      title: `وضعیت فعلی: ${getOrderStatusLabel(order.status)}`,
      at: order.updatedAt,
    },
  ];

  const events = [...unsortedEvents].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>تاریخچه وضعیت سفارش</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {events.map((event) => (
            <div
              key={event.key}
              className="flex items-start gap-4 border-b border-border pb-4 last:border-0 last:pb-0"
            >
              <div className="mt-1 shrink-0">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                  <KeenIcon icon={event.icon} className="text-lg text-muted-foreground" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <Badge variant={event.variant} className="text-xs">
                    {toJalaliDateTime(event.at)}
                  </Badge>
                </div>
                <p className="text-sm text-foreground">{event.title}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
