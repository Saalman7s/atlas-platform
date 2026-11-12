// صفحه‌ی «امنیت» ی حساب کاربری — `/dashboard/account/security`.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/security/overview/
// {page,content}.tsx` — همان شبکه‌ی دو ستونه (۲/۱) و همان ترتیب کارت‌ها:
// تنظیمات عمومی ⇒ روش‌های ورود ⇒ تنظیمات سریع ⇒ نشست‌ها ⇒ دستگاه‌ها، با ستون
// کنار صفحه برای آمار و پیوندها.
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/security/overview.html
//
// واقعی: کارت «روش‌های ورود و پیام‌رسان‌ها» و «کانال دریافت کد ورود»
// (API های کارت ۱۴) — همه‌چیز دیگر «به‌زودی» با داده‌ی خالی.
//
// drift ها از شبک، همه آگاهانه:
//  1) `FeaturesHighlight` با تصویر `illustrations/5.svg` نیامد: متن تبلیغی
//     محصول شبک بود. جایش یک کارت راهنمای کوتاه با پیوند به زیرصفحه‌ها.
//  2) `ProductInsight` ی iOS/Android ی شبک نیامد: شمارش از جدول نشست‌ها
//     می‌آمد که این اپ ندارد — عدد صفر در کارت بزرگ، داده‌ی جعلیِ ضعیف است.
//  3) ترتیب کارت‌ها: «روش‌های ورود» از جای سوم شبک به بالای ستون آمد، چون
//     تنها کارت واقعی و تنها کاری است که کاربر این‌جا می‌تواند انجام دهد.
//  4) سربرگ و زبانه‌ها در `../layout.tsx` (کارت ۱۷) است؛ این صفحه فقط محتوا.
import Link from 'next/link'
import { Button, Card, CardContent, CardHeader, CardTitle, ComingSoonBadge, KeenIcon } from '@atlas/ui'
import { AccountMessengers } from './_components/messengers'
import {
  GeneralSettingsCard,
  LoginSessionsCard,
  QuickSettingsCard,
  TrustedDevicesCard,
} from './_components/placeholders'

export const metadata = { title: 'امنیت' }

const SUB_PAGES: { href: string; icon: string; title: string; description: string }[] = [
  {
    href: '/dashboard/account/security/devices',
    icon: 'devices',
    title: 'مدیریت دستگاه‌ها',
    description: 'دستگاه‌هایی که با حساب شما وارد شده‌اند.',
  },
  {
    href: '/dashboard/account/security/log',
    icon: 'document',
    title: 'لاگ امنیت',
    description: 'رویدادهای ورود، تغییر رمز و پیوند پیام‌رسان.',
  },
]

export default function AccountSecurityPage() {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 lg:gap-7.5">
      <div className="col-span-1 xl:col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          {/* تنها بخش واقعی این صفحه */}
          <AccountMessengers />
          <GeneralSettingsCard />
          <QuickSettingsCard />
          <LoginSessionsCard />
        </div>
      </div>

      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <Card>
            <CardHeader>
              <CardTitle>بخش‌های امنیت</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1 p-2">
              {SUB_PAGES.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-muted/60"
                >
                  <KeenIcon icon={item.icon} className="mt-0.5 text-base text-muted-foreground" />
                  <span className="flex flex-col gap-0.5">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-mono">
                      {item.title}
                      <ComingSoonBadge />
                    </span>
                    <span className="text-xs text-secondary-foreground">{item.description}</span>
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>رمز عبور</CardTitle>
              <ComingSoonBadge />
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-secondary-foreground">
                تغییر رمز عبور از همین صفحه، پس از آمدن API ی آن ممکن می‌شود. تا آن زمان از پشتیبانی
                بخواهید رمز شما را بازنشانی کند.
              </p>
              {/* TODO(smart-org account): API ی تغییر رمز (`PATCH /api/account/password`)
                  ⇒ همین کارت دیالوگ «رمز کنونی / رمز تازه / تکرار» ی شبک را بگیرد. */}
              <Button variant="outline" size="sm" disabled className="self-start">
                تغییر رمز عبور
              </Button>
            </CardContent>
          </Card>

          <TrustedDevicesCard />
        </div>
      </div>
    </div>
  )
}
