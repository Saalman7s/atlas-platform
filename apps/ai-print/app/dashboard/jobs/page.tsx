// Source: vendor/metronic/.../network/user-table/store-clients (pattern)
'use client';

import { useQuery } from '@tanstack/react-query';
import { Container } from '@/components/common/container';
import { Card, CardHeader, CardHeading, CardTable } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { aippRequest } from '@/lib/aipp-client';
import type { AippJobRow, ApiEnvelope } from '@/lib/aipp-types';

function formatDate(value: string): string {
  return new Date(value).toLocaleString('fa-IR');
}

function getJobStatusVariant(status: string): 'secondary' | 'success' | 'warning' | 'info' | 'destructive' {
  switch (status) {
    case 'completed':
      return 'success';
    case 'pending':
      return 'warning';
    case 'processing':
      return 'info';
    case 'failed':
      return 'destructive';
    default:
      return 'secondary';
  }
}

function getJobStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'در انتظار',
    processing: 'در حال پردازش',
    completed: 'تکمیل شده',
    failed: 'ناموفق',
  };
  return labels[status] || status;
}

export default function JobsPage() {
  const jobs = useQuery({
    queryKey: ['aipp', 'jobs'],
    queryFn: () => aippRequest<ApiEnvelope<AippJobRow[]>>('dashboard/jobs?limit=50'),
  });

  return (
    <Container>
      <Card>
        <CardHeader>
          <CardHeading>لیست Jobها</CardHeading>
        </CardHeader>

        {jobs.isError && (
          <div className="px-7.5 py-5">
            <Alert variant="destructive">
              <AlertTitle>دریافت لیست Jobها ناموفق بود.</AlertTitle>
            </Alert>
          </div>
        )}

        <CardTable>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">شناسه Job</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">Provider</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">وضعیت Job</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">وضعیت Order</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">Attempts</th>
                  <th className="px-4 py-3 text-start font-medium text-muted-foreground">ایجاد</th>
                </tr>
              </thead>
              <tbody>
                {(jobs.data?.data ?? []).map((job) => (
                  <tr key={job.id} className="border-b border-border hover:bg-muted/30">
                    <td className="px-4 py-3.5 font-mono text-xs">{job.id.slice(0, 8)}</td>
                    <td className="px-4 py-3.5 font-medium">{job.provider ?? 'unknown'}</td>
                    <td className="px-4 py-3.5">
                      <Badge variant={getJobStatusVariant(job.status)}>
                        {getJobStatusLabel(job.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{job.order.status}</td>
                    <td className="px-4 py-3.5">{job.attempts}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{formatDate(job.createdAt)}</td>
                  </tr>
                ))}
                {jobs.isLoading && (
                  <tr>
                    <td className="px-4 py-10 text-center text-muted-foreground" colSpan={6}>
                      در حال بارگذاری...
                    </td>
                  </tr>
                )}
                {!jobs.isLoading && (jobs.data?.data ?? []).length === 0 && (
                  <tr>
                    <td className="px-4 py-10 text-center text-muted-foreground" colSpan={6}>
                      هنوز Jobی ثبت نشده است.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardTable>
      </Card>
    </Container>
  );
}
