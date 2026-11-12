// «واحدهای من» — جانشین کارت `teams.tsx` ی شبک.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/home/profile/
// components/teams.tsx` (Card + Table + AvatarGroup + فوتر «همه‌ی تیم‌ها»).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/user-profile.html
// (بلوک `#teams`).
//
// drift ها، همه آگاهانه:
//  1) این اپ مدل `Team` ندارد؛ معادل واقعی‌اش `MembershipUnit`/`OrgUnit` است
//     (۱۳ واحد سازمانی). پس «تیم» ⇒ «واحد سازمانی»، با داده‌ی واقعی — به‌جای
//     ساختن schema ی تازه یا گذاشتن «به‌زودی» روی چیزی که داده دارد.
//  2) ستون `Progress` ی شبک حذف شد: مقدارش در شبک هم ساختگی بود
//     (`teamProgress()` = `(count * 17 + 30) % 101`). داده‌ی جعلی نه.
//  3) `AvatarGroup` با آواتار تصویری حذف شد: `User` ی این اپ `avatarUrl`
//     ندارد؛ شمار اعضا و نام‌ها در کارت «همکاران» می‌آیند.
//  4) منوی سه‌نقطه‌ی «ویرایش تیم»/«ساخت تیم» حذف شد: واحدها enum ی schema
//     هستند و از این صفحه ساخته یا ویرایش نمی‌شوند؛ لینک فوتر به چارت سازمانی
//     می‌رود که صفحه‌ی واقعی همین داده است.
import Link from 'next/link'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { ORG_UNIT_LABELS } from '../../../org-chart/_strings'

export interface MyUnitRow {
  unit: string
  isLead: boolean
  memberCount: number
}

export function MyUnits({ rows }: { rows: MyUnitRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>واحدهای سازمانی من</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="p-5 text-sm text-secondary-foreground">
            هنوز به هیچ واحد سازمانی منتسب نشده‌اید. انتساب واحد کار مالک یا مدیر محیط کاری است.
          </p>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead className="h-10 min-w-52 font-normal! text-secondary-foreground!">واحد</TableHead>
                <TableHead className="h-10 min-w-28 font-normal! text-secondary-foreground!">نقش من</TableHead>
                <TableHead className="h-10 min-w-24 text-end font-normal! text-secondary-foreground!">
                  شمار اعضا
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.unit}>
                  <TableCell className="py-2 text-sm font-medium text-mono">
                    {ORG_UNIT_LABELS[row.unit] ?? row.unit}
                  </TableCell>
                  <TableCell className="py-2">
                    {row.isLead ? (
                      <Badge variant="primary" appearance="light" size="sm">
                        مسئول واحد
                      </Badge>
                    ) : (
                      <span className="text-sm text-secondary-foreground">عضو</span>
                    )}
                  </TableCell>
                  <TableCell className="py-2 text-end text-sm text-secondary-foreground">
                    {row.memberCount.toLocaleString('fa-IR')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/dashboard/org-chart">چارت سازمانی</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
