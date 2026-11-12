// کارت «درباره» — Source: `~/projects/shaback/frontend/app/(protected)/account/
// home/profile/components/about.tsx` (Card + Table ی دوستونه).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/user-profile.html
// (بلوک `#about`).
//
// drift ها: ردیف‌های شبک سه تا بودند (موبایل، ایمیل، نام). این‌جا هر چه در
// `User`/`Membership` ی این اپ واقعاً هست آمده — کد پرسنلی، عنوان شغلی، وضعیت،
// آخرین ورود، تاریخ عضویت. هیچ ردیفی بدون داده‌ی واقعی اضافه نشده.
import { Badge, Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import type { ReactNode } from 'react'

export interface AboutRow {
  label: string
  value: ReactNode
}

export function About({ rows }: { rows: AboutRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>درباره</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.label} className="border-0">
                <TableCell className="py-2 text-sm text-secondary-foreground">{row.label}</TableCell>
                <TableCell className="py-2 text-sm text-mono break-all">{row.value}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

/** وضعیت فعال/غیرفعال — همان Badge ی شبک در `personal-info.tsx` */
export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge variant={isActive ? 'success' : 'destructive'} appearance="light" size="sm">
      {isActive ? 'فعال' : 'غیرفعال'}
    </Badge>
  )
}
