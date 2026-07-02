'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/logs/page.tsx (pattern)

import { Card, CardHeader, CardHeading, CardTable } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toJalaliDateTime } from '@atlas/persian-date';
import { useOrderContext } from '../components/order-context';
import { getJobStatusLabel, getJobStatusVariant } from '../constants/status';

export default function OrderJobsPage() {
  const { order } = useOrderContext();

  return (
    <Card>
      <CardHeader>
        <CardHeading>Jobهای پردازش تصویر</CardHeading>
      </CardHeader>
      <CardTable>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-3 text-start font-medium text-muted-foreground">شناسه Job</th>
                <th className="px-4 py-3 text-start font-medium text-muted-foreground">Provider</th>
                <th className="px-4 py-3 text-start font-medium text-muted-foreground">وضعیت</th>
                <th className="px-4 py-3 text-start font-medium text-muted-foreground">تلاش‌ها</th>
                <th className="px-4 py-3 text-start font-medium text-muted-foreground">خطا</th>
                <th className="px-4 py-3 text-start font-medium text-muted-foreground">ایجاد</th>
              </tr>
            </thead>
            <tbody>
              {order.jobs.map((job) => (
                <tr key={job.id} className="border-b border-border hover:bg-muted/30">
                  <td className="px-4 py-3.5 font-mono text-xs">{job.id.slice(0, 8)}</td>
                  <td className="px-4 py-3.5 font-medium">{job.provider ?? 'unknown'}</td>
                  <td className="px-4 py-3.5">
                    <Badge variant={getJobStatusVariant(job.status)}>
                      {getJobStatusLabel(job.status)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">{job.attempts}</td>
                  <td className="px-4 py-3.5 max-w-64 truncate text-destructive">
                    {job.error ?? '-'}
                  </td>
                  <td className="px-4 py-3.5 text-muted-foreground">
                    {toJalaliDateTime(job.createdAt)}
                  </td>
                </tr>
              ))}
              {order.jobs.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-muted-foreground" colSpan={6}>
                    هنوز Jobی برای این سفارش ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardTable>
    </Card>
  );
}
