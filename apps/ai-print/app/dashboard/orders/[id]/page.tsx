'use client';

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx (pattern)

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toJalaliDateTime } from '@atlas/persian-date';
import { useOrderContext } from './components/order-context';
import { getOrderStatusLabel, getOrderStatusVariant } from './constants/status';

const SERVICE_LABELS: Record<string, string> = {
  portrait_retouch: 'روتوش پرتره',
  background_remove: 'حذف پس‌زمینه',
  artistic_style: 'استایل هنری',
  photo_restore: 'بازسازی عکس',
  clothing_change: 'تغییر لباس',
  poster_create: 'ساخت پوستر',
};

function formatPrice(value: number | null): string {
  if (value === null) {
    return '-';
  }
  return `${new Intl.NumberFormat('fa-IR').format(value)} تومان`;
}

export default function OrderOverviewPage() {
  const { order } = useOrderContext();

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>مشخصات سفارش</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">شناسه سفارش</dt>
              <dd className="font-mono text-sm text-foreground">{order.id}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">شناسه خارجی</dt>
              <dd className="text-sm text-foreground">{order.externalId ?? '-'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">وضعیت</dt>
              <dd>
                <Badge variant={getOrderStatusVariant(order.status)}>
                  {getOrderStatusLabel(order.status)}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">اولویت</dt>
              <dd className="text-sm text-foreground">{order.priority}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">سطح ویرایش</dt>
              <dd className="text-sm text-foreground">
                {order.modelTier === 'premium' ? 'حرفه‌ای' : 'ساده'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">تعداد خروجی</dt>
              <dd className="text-sm text-foreground">{order.outputCount}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">قیمت نهایی</dt>
              <dd className="text-sm font-medium text-foreground">
                {formatPrice(order.totalPrice)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">زمان ایجاد</dt>
              <dd className="text-sm text-foreground">{toJalaliDateTime(order.createdAt)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-muted-foreground">سرویس‌ها</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {order.services.map((service) => (
                  <Badge key={service} variant="outline">
                    {SERVICE_LABELS[service] ?? service}
                  </Badge>
                ))}
              </dd>
            </div>
            {order.customPrompt && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">توضیحات سفارشی</dt>
                <dd className="text-sm text-foreground">{order.customPrompt}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>خلاصه وضعیت</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between rounded-lg bg-muted p-3">
              <span className="text-xs text-muted-foreground">تعداد Job</span>
              <span className="text-sm font-medium text-foreground">{order.jobs.length}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted p-3">
              <span className="text-xs text-muted-foreground">تعداد فایل</span>
              <span className="text-sm font-medium text-foreground">{order.files.length}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-muted p-3">
              <span className="text-xs text-muted-foreground">آخرین به‌روزرسانی</span>
              <span className="text-sm font-medium text-foreground">
                {toJalaliDateTime(order.updatedAt)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
