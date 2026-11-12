// `/dashboard/account/security/log` — لاگ امنیت.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/security/
// security-log/{page,content}.tsx` + `components/security-log-columns.tsx`
// (ستون‌ها: زمان، نوع رویداد، اقدام، IP مبدأ، دستگاه، شدت).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/security/overview.html
//
// «به‌زودی»: این اپ جدول رویداد امنیتی ندارد. ستون‌ها و چیدمان شبک سر جای
// خودشان‌اند و جدول خالی است — داده‌ی جعلی نمی‌سازیم.
// TODO(smart-org account): مدل `SecurityAuditLog` (userId، eventType،
// severity، ip، userAgent، createdAt) در
// `packages/core/database/prisma/smart-org/schema.prisma`؛ کارت دیگری
// migration را deploy می‌کند، این صفحه فقط مصرف‌کننده است.
//
// drift از شبک: `DataGrid` + نوار فیلتر و «خروجی گزارش» ی شبک نیامد — روی
// جدول خالی، ابزار فیلتر و دکمه‌ی خروجی فقط کاربر را گمراه می‌کند. با آمدن
// مدل، جای آن‌ها همین `CardHeader` است.
import Link from 'next/link'
import { Button, Card, CardContent, CardHeader, CardTitle, ComingSoonBadge, KeenIcon } from '@atlas/ui'
import { SecurityEmptyTable } from '../_components/placeholders'

export const metadata = { title: 'لاگ امنیت' }

export default function AccountSecurityLogPage() {
  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Card className="min-w-full">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>لاگ امنیت</CardTitle>
            <ComingSoonBadge />
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/account/security">
              <KeenIcon icon="shield-tick" className="me-1.5" />
              بازگشت به امنیت
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <SecurityEmptyTable
            columns={['زمان', 'رویداد', 'اقدام', 'IP مبدأ', 'دستگاه', 'شدت']}
            message="رویداد امنیتی‌ای ثبت نشده است."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>چه چیزی این‌جا ثبت خواهد شد</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm text-secondary-foreground">
          <span className="flex items-start gap-2">
            <KeenIcon icon="check-circle" className="mt-0.5 text-sm text-primary/70" />
            ورود موفق و ناموفق، با دستگاه و IP
          </span>
          <span className="flex items-start gap-2">
            <KeenIcon icon="check-circle" className="mt-0.5 text-sm text-primary/70" />
            تغییر رمز عبور و کانال دریافت کد ورود
          </span>
          <span className="flex items-start gap-2">
            <KeenIcon icon="check-circle" className="mt-0.5 text-sm text-primary/70" />
            پیوند و قطع پیوند دستیار سازمان در پیام‌رسان‌ها
          </span>
        </CardContent>
      </Card>
    </div>
  )
}
