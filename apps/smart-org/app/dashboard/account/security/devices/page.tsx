// `/dashboard/account/security/devices` — مدیریت دستگاه‌ها.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/security/
// device-management/{page,content}.tsx` + `components/device-columns.tsx`
// (ستون‌ها: دستگاه، IP، موقعیت، افزوده‌شده، آخرین نشست + کنش‌های ویرایش و حذف).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/security/overview.html
//
// «به‌زودی»: نشست در این اپ JWT ی NextAuth است و جدول نشست/دستگاه وجود ندارد،
// پس نه فهرستی برای نشان دادن هست و نه «لغو دسترسی»ی که کاری بکند.
// TODO(smart-org account): مدل `UserSession` (userId، jti، userAgent، ip،
// lastSeenAt، expiresAt، revokedAt) + ثبت jti در callback ی NextAuth؛ تا آن
// migration، «خروج از همه‌ی دستگاه‌ها» و این صفحه هر دو غیرفعال می‌مانند.
//
// drift از شبک: `DeviceToolbar`/`DeviceEditDialog`/`DeviceRevokeAllDialog` ی
// شبک نیامدند — دیالوگ لغو دسترسی روی فهرست خالی بی‌معناست. نام‌گذاری مسیر هم
// از `device-management` ی شبک به `devices/` کوتاه شد (قاعده‌ی مسیرهای این اپ).
import Link from 'next/link'
import { Button, Card, CardContent, CardHeader, CardTitle, ComingSoonBadge, KeenIcon } from '@atlas/ui'
import { SecurityEmptyTable } from '../_components/placeholders'

export const metadata = { title: 'مدیریت دستگاه‌ها' }

export default function AccountSecurityDevicesPage() {
  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Card className="min-w-full">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>دستگاه‌های من</CardTitle>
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
            columns={['دستگاه', 'IP', 'موقعیت', 'افزوده‌شده', 'آخرین نشست']}
            message="دستگاهی ثبت نشده است."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>تا آن زمان چه کنم؟</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm text-secondary-foreground">
          <p>
            اگر گمان می‌کنید کسی به حساب شما دسترسی دارد، کانال دریافت کد ورود را به «دستیار سازمان»
            تغییر دهید و از پشتیبانی بازنشانی رمز بخواهید.
          </p>
          <Button variant="outline" size="sm" asChild className="self-start">
            <Link href="/dashboard/account/security">
              <KeenIcon icon="message-programming" className="me-1.5" />
              تنظیم کانال کد ورود
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
