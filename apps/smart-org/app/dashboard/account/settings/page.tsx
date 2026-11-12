// صفحه‌ی «تنظیمات» حساب — همان صفحه‌ای که `settingsHref` ی منوی کاربر به آن
// می‌رود.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/home/
// settings-sidebar/**` (ستون ناوبری چسبان + بخش‌های تنظیمات).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/settings-sidebar.html
//
// drift ها:
//  1) شبک فهرست کنار صفحه را با لنگر (`#advanced_settings_appearance`) به
//     بخش‌های همان صفحه وصل می‌کرد. این‌جا هر بخش صفحه‌ی مستقل Next دارد
//     (پروفایل، امنیت، اعلان‌ها، ظاهر)، پس ستون کنار صفحه فهرست همان
//     صفحه‌هاست — از `accountMenu` ی `config/menu.ts`، یک منبع واحد.
//  2) کارت «حالت نمایش» واقعی همان‌جایی که شبک داشت می‌ماند (در صفحه‌ی ظاهر
//     هم هست) چون پرکاربردترین تنظیم است و دو کلیک کمتر می‌شود.
//  3) نیامد: «غیرفعال‌سازی برند پیش‌فرض»، زبان (این اپ تک‌زبانه‌ی فارسی است) و
//     بخش‌های حساب شبکه‌ی اجتماعی شبک.
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, ComingSoon, KeenIcon } from '@atlas/ui'
import { accountMenu } from '@/config/menu'
import { ThemeMode } from '../appearance/_components/theme-mode'

export const metadata = { title: 'تنظیمات' }

const SETTINGS_HINTS: Record<string, string> = {
  '/dashboard/account/profile': 'نام، موبایل، ایمیل، واحدها و همکاران',
  '/dashboard/account/edit-profile': 'ویرایش نام و ایمیل',
  '/dashboard/account/organization': 'شناسنامه‌ی سازمان و واحدهای فعال',
  '/dashboard/account/security': 'رمز، دستگاه‌ها و کانال کد ورود',
  '/dashboard/account/notifications': 'اعلان‌های درون‌سامانه و ترجیح کانال',
  '/dashboard/account/appearance': 'حالت نمایش و دسترس‌پذیری',
}

export default function AccountSettingsPage() {
  const sections = accountMenu.filter((item) => item.path !== '/dashboard/account/settings')

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-4 lg:gap-7.5">
      {/* ستون ناوبری — در دسکتاپ چسبان، همان رفتار `settings-sidebar` ی مترونیک */}
      <div className="col-span-1">
        <Card className="xl:sticky xl:top-24">
          <CardHeader>
            <CardTitle>بخش‌های حساب</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 p-2">
            {sections.map((item) => (
              <Link
                key={item.path}
                href={item.path ?? '#'}
                className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-muted/60"
              >
                {item.icon && <KeenIcon icon={item.icon} className="mt-0.5 text-base text-muted-foreground" />}
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-mono">{item.title}</span>
                  <span className="text-xs text-secondary-foreground">
                    {SETTINGS_HINTS[item.path ?? ''] ?? ''}
                  </span>
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="col-span-1 xl:col-span-3">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <ThemeMode />
          <ComingSoon
            variant="card"
            icon="setting-2"
            title="تنظیم‌های کاری من"
            description="ترجیح‌هایی که روی کار روزانه‌ی شما اثر دارند و هنوز مدلی در پایگاه داده ندارند."
            bullets={[
              'صفحه‌ی پیش‌فرض پس از ورود',
              'ساعت‌های کاری من (برای زمان‌بندی جلسه)',
              'امضای من روی اسناد خروجی',
            ]}
          />
        </div>
      </div>
    </div>
  )
}
