'use client';

import { useQuery } from '@tanstack/react-query';
import { toJalali } from '@atlas/persian-date';
import { apiFetch } from '@/lib/api';
import { Badge } from '@atlas/ui';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardHeading,
  CardTitle,
} from '@atlas/ui';
import { ContentLoader } from '@atlas/ui';
import { PaymentHistory } from './components/payment-history';

const PLAN_LABELS: Record<string, string> = {
  BASIC: 'پایه',
  GROWTH: 'رشد',
  PRO: 'حرفه‌ای',
  ENTERPRISE: 'سازمانی',
};

interface Subscription {
  plan: string;
  diskQuota: number;
  diskUsed: number;
  bandwidth: number;
  bandwidthUsed: number;
  sitesLimit: number;
  sitesUsed: number;
  expiresAt: string;
  isActive: boolean;
  autoRenew: boolean;
}

interface AccountUser {
  subscription: Subscription | null;
}

function formatMB(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(1)} گیگابایت`;
  }
  return `${mb} مگابایت`;
}

function UsageRow({
  label,
  used,
  limit,
  format,
}: {
  label: string;
  used: number;
  limit: number;
  format: (value: number) => string;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-secondary-foreground">{label}</span>
      <span className="font-medium">
        {format(used)} از {format(limit)}
      </span>
    </div>
  );
}

export function AccountBasicContent() {
  const { data: user, isLoading } = useQuery<AccountUser>({
    queryKey: ['account-profile'],
    queryFn: async () => {
      const response = await apiFetch('/api/user-management/account');
      if (!response.ok) {
        const { message } = await response.json();
        throw new Error(message);
      }
      return response.json();
    },
  });

  if (isLoading || !user) {
    return <ContentLoader className="mt-[10%]" />;
  }

  const subscription = user.subscription;

  if (!subscription) {
    return (
      <div className="flex flex-col gap-5 lg:gap-7.5">
        <Card>
          <CardHeader className="py-4">
            <CardHeading>
              <CardTitle>صورت‌حساب</CardTitle>
              <CardDescription>وضعیت پلن و مصرف شما</CardDescription>
            </CardHeading>
          </CardHeader>
          <CardContent className="py-6 text-sm text-secondary-foreground">
            هیچ پلن فعالی برای حساب شما ثبت نشده است.
          </CardContent>
        </Card>

        <PaymentHistory />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <div className="flex flex-col gap-5 lg:gap-7.5 lg:w-[500px] mx-auto w-full">
      <Card>
        <CardHeader className="py-4">
          <CardHeading>
            <CardTitle>پلن فعلی</CardTitle>
            <CardDescription>وضعیت پلن و مصرف شما</CardDescription>
          </CardHeading>
        </CardHeader>
        <CardContent className="py-6 space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">پلن</span>
            <Badge variant="primary">
              {PLAN_LABELS[subscription.plan] ?? subscription.plan}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">وضعیت</span>
            <Badge variant={subscription.isActive ? 'success' : 'destructive'}>
              {subscription.isActive ? 'فعال' : 'غیرفعال'}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">تمدید خودکار</span>
            <Badge variant={subscription.autoRenew ? 'success' : 'secondary'}>
              {subscription.autoRenew ? 'فعال' : 'غیرفعال'}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-secondary-foreground">تاریخ انقضا</span>
            <span className="font-medium">
              {toJalali(new Date(subscription.expiresAt))}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="py-4">
          <CardHeading>
            <CardTitle>میزان مصرف</CardTitle>
            <CardDescription>سهمیه‌ی فعلی پلن شما</CardDescription>
          </CardHeading>
        </CardHeader>
        <CardContent className="py-6 space-y-4">
          <UsageRow
            label="فضای دیسک"
            used={subscription.diskUsed}
            limit={subscription.diskQuota}
            format={formatMB}
          />
          <UsageRow
            label="پهنای باند ماهانه"
            used={subscription.bandwidthUsed}
            limit={subscription.bandwidth}
            format={formatMB}
          />
          <UsageRow
            label="تعداد سایت‌ها"
            used={subscription.sitesUsed}
            limit={subscription.sitesLimit}
            format={(v) => `${v}`}
          />
        </CardContent>
      </Card>
      </div>

      <PaymentHistory />
    </div>
  );
}
