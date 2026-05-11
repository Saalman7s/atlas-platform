'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/logs/page.tsx

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { KeenIcon } from '@/components/ui/keenicons';
import { toJalaliDateTime } from '@atlas/persian-date';
import { usePersonnelContext } from '../components/personnel-context';

const actionLabels: Record<string, string> = {
  CREATE: 'ایجاد',
  UPDATE: 'ویرایش',
  DELETE: 'حذف',
  LOGIN: 'ورود',
  LOGOUT: 'خروج',
  CREDIT_REQUEST: 'درخواست اعتبار',
  CREDIT_APPROVE: 'تأیید اعتبار',
  CREDIT_REJECT: 'رد اعتبار',
  PURCHASE_REQUEST: 'درخواست خرید',
  INTRODUCTION_ISSUE: 'صدور معرفی‌نامه',
  INSTALLMENT_PAY: 'پرداخت قسط',
};

const actionIcons: Record<string, string> = {
  CREATE: 'plus-circle',
  UPDATE: 'notepad-edit',
  DELETE: 'trash',
  LOGIN: 'entrance-right',
  LOGOUT: 'exit-right',
  CREDIT_REQUEST: 'wallet',
  CREDIT_APPROVE: 'check-circle',
  CREDIT_REJECT: 'cross-circle',
  PURCHASE_REQUEST: 'shop',
  INTRODUCTION_ISSUE: 'document',
  INSTALLMENT_PAY: 'dollar',
};

const actionVariants: Record<string, 'success' | 'info' | 'warning' | 'destructive' | 'secondary'> = {
  CREATE: 'success',
  UPDATE: 'info',
  DELETE: 'destructive',
  LOGIN: 'success',
  LOGOUT: 'secondary',
  CREDIT_REQUEST: 'warning',
  CREDIT_APPROVE: 'success',
  CREDIT_REJECT: 'destructive',
  PURCHASE_REQUEST: 'info',
  INTRODUCTION_ISSUE: 'success',
  INSTALLMENT_PAY: 'success',
};

export default function PersonnelLogsPage() {
  const { personnel } = usePersonnelContext();

  const { data, isLoading } = useQuery({
    queryKey: ['personnel-logs', personnel.id],
    queryFn: async () => {
      const response = await fetch(`/api/personnel/${personnel.id}/logs?limit=50`);
      if (!response.ok) throw new Error('خطا در بارگذاری لاگ‌ها');
      return response.json();
    },
    enabled: !!personnel?.id,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>تاریخچه فعالیت</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const logs = data?.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>تاریخچه فعالیت</CardTitle>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            هیچ فعالیتی ثبت نشده است
          </p>
        ) : (
          <div className="space-y-4">
            {logs.map((log: any) => (
              <div
                key={log.id}
                className="flex items-start gap-4 border-b border-border pb-4 last:border-0 last:pb-0"
              >
                <div className="flex-shrink-0 mt-1">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-muted">
                    <KeenIcon
                      icon={actionIcons[log.action] ?? 'information-2'}
                      className="text-lg text-muted-foreground"
                    />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={actionVariants[log.action] ?? 'secondary'} className="text-xs">
                      {actionLabels[log.action] ?? log.action}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {toJalaliDateTime(log.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-foreground">{log.description}</p>
                  {log.metadata && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {JSON.stringify(log.metadata, null, 2)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
