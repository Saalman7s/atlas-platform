// صفحه‌ی «ویرایش پروفایل».
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/home/edit-profile/
// {page,content}.tsx` (شبکه‌ی دوستونه).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/settings-sidebar.html
//
// از هفت کارت شبک: `PersonalInfo` (واقعی، با API ی این اپ) و `Work` (واقعی،
// فقط‌خواندنی از `Membership`) آمدند. **نیامدند**:
//   `BasicSettings` — سه سوییچ «نمایش ایمیل/موبایل/وضعیت رمز» که در شبک فقط در
//     `localStorage` ذخیره می‌شدند؛ ذخیره‌ی نمایشی بی مدل = داده‌ی جعلی. جایش
//     کارت «به‌زودی» ی حریم خصوصی.
//   `CommunityBadges` — نشان‌های گیمیفیکیشن انجمن شبک.
//   `CalendarAccounts` — اتصال تقویم گوگل/اپل؛ این اپ چنین یکپارچه‌سازی ندارد.
//   `Connections` — دنبال‌کننده و دنبال‌شده (شبکه‌ی اجتماعی).
//   `StartNow` — بنر راهنمای شروع شبک.
//   `RecentUploads` (با نام «فایل‌های من») — فایل کاربر، دامنه‌ی شبک.
import { Card, CardContent, ComingSoon, KeenIcon } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { requireAuth } from '@/lib/current-user'
import { loadAccount } from '../_components/load-account'
import { PersonalInfo } from './_components/personal-info'
import { WorkInfo } from './_components/work-info'

export const metadata = { title: 'ویرایش پروفایل' }
export const dynamic = 'force-dynamic'

export default async function AccountEditProfilePage() {
  const sessionUser = await requireAuth()
  const account = await loadAccount(sessionUser.id, sessionUser.membershipId)

  if (!account) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <KeenIcon icon="information-2" className="text-3xl text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">حساب شما یافت نشد.</p>
        </CardContent>
      </Card>
    )
  }

  const { user, membership } = account

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 lg:gap-7.5">
      <div className="col-span-1">
        <div className="grid gap-5 lg:gap-7.5">
          <PersonalInfo
            fullName={user.fullName}
            mobile={user.mobile}
            email={user.email}
            nationalCode={user.nationalCode}
            isActive={user.isActive}
            joinedAtLabel={toJalali(membership?.joinedAt ?? user.createdAt)}
          />
        </div>
      </div>
      <div className="col-span-1">
        <div className="grid gap-5 lg:gap-7.5">
          <WorkInfo membership={membership} />
          {/* جانشین `BasicSettings` ی شبک — بی مدل، بی سوییچِ دروغین */}
          <ComingSoon
            variant="card"
            icon="eye"
            title="حریم خصوصی نمایه"
            description="انتخاب این‌که موبایل و ایمیل شما برای چه کسانی در سازمان دیده شود."
            bullets={[
              'نمایش ایمیل به همکاران واحد یا همه‌ی اعضا',
              'نمایش موبایل فقط به مدیر واحد',
              'نمایه‌ی عمومی برای طرف‌حساب‌های بیرونی',
            ]}
          />
        </div>
      </div>
    </div>
  )
}
