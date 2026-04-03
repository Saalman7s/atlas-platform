'use client';

import { useQuery } from '@tanstack/react-query';
import { aippRequest } from '@/lib/aipp-client';
import type { AippJobRow, ApiEnvelope } from '@/lib/aipp-types';

function formatDate(value: string): string {
  return new Date(value).toLocaleString('fa-IR');
}

export default function JobsPage() {
  const jobs = useQuery({
    queryKey: ['aipp', 'jobs'],
    queryFn: () => aippRequest<ApiEnvelope<AippJobRow[]>>('dashboard/jobs?limit=50'),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">لیست Jobها</h1>

      {jobs.isError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          دریافت لیست Jobها ناموفق بود.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="min-w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-right">شناسه Job</th>
              <th className="px-4 py-3 text-right">Provider</th>
              <th className="px-4 py-3 text-right">وضعیت Job</th>
              <th className="px-4 py-3 text-right">وضعیت Order</th>
              <th className="px-4 py-3 text-right">Attempts</th>
              <th className="px-4 py-3 text-right">ایجاد</th>
            </tr>
          </thead>
          <tbody>
            {(jobs.data?.data ?? []).map((job) => (
              <tr key={job.id} className="border-t border-border">
                <td className="px-4 py-3 font-mono text-xs">{job.id}</td>
                <td className="px-4 py-3">{job.provider ?? 'unknown'}</td>
                <td className="px-4 py-3">{job.status}</td>
                <td className="px-4 py-3">{job.order.status}</td>
                <td className="px-4 py-3">{job.attempts}</td>
                <td className="px-4 py-3">{formatDate(job.createdAt)}</td>
              </tr>
            ))}
            {jobs.isLoading && (
              <tr>
                <td className="px-4 py-6 text-center text-muted-foreground" colSpan={6}>
                  در حال بارگذاری...
                </td>
              </tr>
            )}
            {!jobs.isLoading && (jobs.data?.data ?? []).length === 0 && (
              <tr>
                <td className="px-4 py-6 text-center text-muted-foreground" colSpan={6}>
                  هنوز Jobی ثبت نشده است.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
