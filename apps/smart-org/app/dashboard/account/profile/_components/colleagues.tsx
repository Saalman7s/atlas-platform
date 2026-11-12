// «همکاران» — Source: `~/projects/shaback/frontend/app/(protected)/account/
// home/profile/components/contributors.tsx` (Card + فهرست کاربر با آواتار و
// برچسب). upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/
// account/home/user-profile.html (بلوک `#contributors`).
//
// drift ها:
//  1) «contributor» (مفهوم شبکه‌ی اجتماعی: چه کسی پست گذاشته) ⇒ «همکار»:
//     اعضای فعال همان محیط کاری. داده واقعی است (`Membership` + `User`).
//  2) شمار پست/دنبال‌کننده‌ی شبک حذف شد — در این دامنه معنا ندارد.
//  3) آواتار تصویری ⇒ `UserAvatar` ی `@atlas/ui` (حروف اول نام)، چون این اپ
//     `avatarUrl` ندارد.
//  4) لینک هر نفر به `/dashboard/users` می‌رود (صفحه‌ی واقعی اعضا) و فقط برای
//     مالک/ادمین که آن صفحه را می‌بینند رندر می‌شود — لینکی که قطعاً پیام
//     «دسترسی ندارید» می‌دهد را از اول نشان نمی‌دهیم.
import Link from 'next/link'
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, UserAvatar } from '@atlas/ui'
import { ORG_UNIT_LABELS } from '../../../org-chart/_strings'
import { WORKSPACE_ROLE_LABELS } from '../../../org-chart/_strings'

export interface ColleagueRow {
  id: string
  fullName: string
  role: string
  jobTitle: string | null
  units: string[]
}

export function Colleagues({
  rows,
  total,
  canManageUsers,
}: {
  rows: ColleagueRow[]
  total: number
  canManageUsers: boolean
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>همکاران</CardTitle>
        <span className="text-xs text-secondary-foreground">
          {total > 0 ? `${total.toLocaleString('fa-IR')} عضو فعال` : 'بدون عضو فعال دیگر'}
        </span>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-secondary-foreground">
            در این محیط کاری هنوز همکار فعال دیگری ثبت نشده است.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {rows.map((row) => (
              <div key={row.id} className="flex items-center gap-2.5">
                <UserAvatar name={row.fullName} size="sm" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-mono">{row.fullName}</span>
                  <span className="text-xs text-secondary-foreground">
                    {[
                      row.jobTitle,
                      WORKSPACE_ROLE_LABELS[row.role] ?? row.role,
                      ...row.units.map((u) => ORG_UNIT_LABELS[u] ?? u),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      {canManageUsers && (
        <CardFooter className="justify-center">
          <Button mode="link" underlined="dashed" asChild>
            <Link href="/dashboard/users">همه‌ی اعضا</Link>
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}
