// صفحه‌ی «پروفایل» حساب کاربری.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/home/profile/
// {page,content}.tsx` (شبکه‌ی دوستونه‌ی ۱/۳ + ۲/۳).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/user-profile.html
//
// از ده کارت ستون‌های شبک، اینها **نیامدند** (دامنه‌ی شبکه‌ی اجتماعی، نه سازمان):
//   `ConnectedPlatforms` و `Channels` (کانال ایتا/بله/روبیکا و وضعیت اتصالشان)،
//   `RecentUploads` و `MediaUploads` (فایل و نمودار پست در ماه)،
//   `Contributions` (شمار پست به ازای هر پلتفرم).
// `Contributors` ⇒ «همکاران» و `Teams` ⇒ «واحدهای سازمانی» بازنویسی شدند
// (کامنت بالای هر فایل). `Tags` با «به‌زودی» ماند.
//
// همه‌ی داده‌ی این صفحه واقعی است: `User`، `Membership`، `MembershipUnit`.
import { Card, CardContent, KeenIcon } from '@atlas/ui'
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'
import { requireAuth } from '@/lib/current-user'
import { db, type OrgUnit } from '@/lib/db'
import { ORG_UNIT_LABELS, WORKSPACE_ROLE_LABELS } from '../../org-chart/_strings'
import { loadAccount } from '../_components/load-account'
import { About, ActiveBadge } from './_components/about'
import { Colleagues, type ColleagueRow } from './_components/colleagues'
import { MyUnits, type MyUnitRow } from './_components/my-units'
import { Skills } from './_components/skills'

export const metadata = { title: 'پروفایل' }
export const dynamic = 'force-dynamic'

/** شمار همکارانی که در فهرست کارت «همکاران» نشان داده می‌شوند */
const COLLEAGUE_LIMIT = 8

export default async function AccountProfilePage() {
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

  const aboutRows = [
    { label: 'نام و نام خانوادگی', value: user.fullName },
    { label: 'موبایل', value: <span dir="ltr">{user.mobile}</span> },
    { label: 'ایمیل', value: user.email ?? '—' },
    ...(membership?.jobTitle ? [{ label: 'عنوان شغلی', value: membership.jobTitle }] : []),
    ...(membership
      ? [{ label: 'نقش در محیط کاری', value: WORKSPACE_ROLE_LABELS[membership.role] ?? membership.role }]
      : []),
    ...(membership?.staffCode ? [{ label: 'کد پرسنلی', value: membership.staffCode }] : []),
    { label: 'وضعیت حساب', value: <ActiveBadge isActive={user.isActive} /> },
    {
      label: 'آخرین ورود',
      value: user.lastLoginAt ? toJalaliDateTime(user.lastLoginAt) : '—',
    },
    { label: 'تاریخ عضویت', value: toJalali(membership?.joinedAt ?? user.createdAt) },
  ]

  // ── واحدها و همکاران: فقط وقتی عضویتی هست ──────────────────────────────────
  let unitRows: MyUnitRow[] = []
  let colleagues: ColleagueRow[] = []
  let colleagueTotal = 0

  if (membership) {
    const workspaceId = membership.workspace.id
    const myUnits = membership.units.map((u) => u.unit)

    const [unitCounts, colleagueRows, total] = await Promise.all([
      myUnits.length > 0
        ? db.membershipUnit.groupBy({
            by: ['unit'],
            where: {
              unit: { in: myUnits as OrgUnit[] },
              membership: { workspaceId, isActive: true },
            },
            _count: { _all: true },
          })
        : Promise.resolve([] as { unit: string; _count: { _all: number } }[]),
      db.membership.findMany({
        where: { workspaceId, isActive: true, NOT: { id: membership.id } },
        select: {
          id: true,
          role: true,
          jobTitle: true,
          user: { select: { fullName: true } },
          units: { select: { unit: true } },
        },
        orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
        take: COLLEAGUE_LIMIT,
      }),
      db.membership.count({ where: { workspaceId, isActive: true, NOT: { id: membership.id } } }),
    ])

    const countByUnit = new Map(unitCounts.map((c) => [String(c.unit), c._count._all]))
    unitRows = membership.units.map((u) => ({
      unit: u.unit,
      isLead: u.isLead,
      memberCount: countByUnit.get(u.unit) ?? 0,
    }))

    colleagues = colleagueRows.map((m) => ({
      id: m.id,
      fullName: m.user.fullName,
      role: m.role,
      jobTitle: m.jobTitle,
      units: m.units.map((u) => String(u.unit)),
    }))
    colleagueTotal = total
  }

  const canManageUsers =
    membership?.role === 'OWNER' || membership?.role === 'ADMIN' || sessionUser.isPlatformAdmin

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3 lg:gap-7.5">
      <div className="col-span-1">
        <div className="grid gap-5 lg:gap-7.5">
          <About rows={aboutRows} />
          <Skills />
        </div>
      </div>
      <div className="col-span-1 xl:col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          {membership ? (
            <>
              <MyUnits rows={unitRows} />
              <Colleagues rows={colleagues} total={colleagueTotal} canManageUsers={canManageUsers} />
            </>
          ) : (
            // حساب مدیریت پلتفرم عضو هیچ محیط کاری نیست (lib/auth.ts) — برایش
            // واحد و همکار معنا ندارد، پس جدول خالی نمی‌گیرد.
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                <KeenIcon icon="information-2" className="text-3xl text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  حساب شما عضو هیچ محیط کاری نیست.
                </p>
                <p className="max-w-md text-xs text-secondary-foreground">
                  واحدهای سازمانی ({Object.keys(ORG_UNIT_LABELS).length.toLocaleString('fa-IR')} واحد) و
                  همکاران، به عضویت در یک محیط کاری وابسته‌اند.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
