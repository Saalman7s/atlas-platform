// صفحه‌ی «اعلان‌ها» ی حساب کاربری.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/notifications/
// {page,content}.tsx` (`Channels` + `OtherNotifications` + `DoNotDistrub` +
// `NotificationFaq` + بنر پشتیبانی).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/notifications.html
//
// واقعی: شمار اعلان‌های من و خوانده‌نشده‌ها از مدل `Notification` + لینک به
// فهرست واقعی اعلان‌ها (زنگ سایدبار).
// «به‌زودی»: ترجیح کانال و دسته‌بندی (`Channels`/`OtherNotifications`) و
// «مزاحم نشوید» (`DoNotDistrub`) — `schema.prisma` هیچ مدل ترجیح اعلانی ندارد
// و کارت گفته migration نساز.
// TODO(smart-org account): مدل `NotificationPreference` (userId + category +
// channel + enabled) و مدل بازه‌ی سکوت؛ تا آن migration این بخش «به‌زودی» است.
// نیامد: `NotificationFaq` و بنر پشتیبانی شبک (متن محصول شبک) و کانال‌های
// ایتا/روبیکای شبک — پیوند پیام‌رسان این اپ کار بخش «امنیت» است (کارت ۱۵).
import Link from 'next/link'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ComingSoon,
  KeenIcon,
  StatTile,
} from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'

export const metadata = { title: 'اعلان‌ها' }
export const dynamic = 'force-dynamic'

export default async function AccountNotificationsPage() {
  const user = await requireAuth()

  const [total, unread] = await Promise.all([
    db.notification.count({ where: { userId: user.id } }),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
  ])

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 lg:gap-7.5">
      <div className="col-span-1 xl:col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <Card>
            <CardHeader>
              <CardTitle>اعلان‌های درون‌سامانه</CardTitle>
              <span className="text-xs text-secondary-foreground">فعال</span>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-5">
                <StatTile label="همه‌ی اعلان‌های من" value={total.toLocaleString('fa-IR')} />
                <StatTile
                  label="خوانده‌نشده"
                  value={unread.toLocaleString('fa-IR')}
                  tone={unread > 0 ? 'warning' : 'default'}
                />
              </div>
              <p className="text-sm text-secondary-foreground">
                اعلان‌ها از زنگ بالای ستون آیکون سایدبار باز می‌شوند. وظیفه‌ها، اسناد در انتظار
                نظر شما و پیام‌های سامانه از همین مسیر می‌آیند.
              </p>
            </CardContent>
          </Card>

          <ComingSoon
            variant="card"
            icon="notification-status"
            title="ترجیح کانال و دسته‌بندی"
            description="انتخاب این‌که هر دسته اعلان از کدام کانال به شما برسد."
            bullets={[
              'روشن و خاموش کردن هر دسته (وظیفه، سند، جلسه، سامانه)',
              'انتخاب کانال: درون‌سامانه، پیام‌رسان، پیامک',
              'خلاصه‌ی روزانه به‌جای اعلان لحظه‌ای',
            ]}
          />
        </div>
      </div>

      <div className="col-span-1">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <ComingSoon
            variant="card"
            icon="moon"
            title="مزاحم نشوید"
            description="بازه‌ی ساعتی که در آن هیچ اعلانی برای شما فرستاده نشود."
            bullets={['بازه‌ی شبانه', 'روزهای تعطیل', 'استثنای اعلان فوری']}
          />

          <Card>
            <CardHeader>
              <CardTitle>کانال ورود و پیام‌رسان</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-secondary-foreground">
                پیوند پیام‌رسان و کانال دریافت کد ورود، در بخش «امنیت» تنظیم می‌شود.
              </p>
              <Button variant="outline" size="sm" asChild className="self-start">
                <Link href="/dashboard/account/security">
                  <KeenIcon icon="shield-tick" className="me-1.5" />
                  رفتن به امنیت
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
