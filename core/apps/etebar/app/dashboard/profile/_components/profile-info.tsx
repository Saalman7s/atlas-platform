import { SquarePen } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/utils/format'

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

export function ProfileInfo({
  profile,
}: {
  profile: {
    name: string
    email: string
    phone?: string | null
    role: string
    isActive: boolean
    createdAt: string | null
    lastLoginAt: string | null
  }
}) {
  const rows = [
    { label: 'نام و نام خانوادگی', value: profile.name },
    { label: 'نام کاربری', value: profile.email },
    { label: 'ایمیل', value: profile.email },
    { label: 'شماره تماس', value: profile.phone || '—' },
    { label: 'نقش', value: roleLabels[profile.role] ?? profile.role },
    { label: 'تاریخ عضویت', value: formatDateTime(profile.createdAt) },
    { label: 'آخرین ورود', value: formatDateTime(profile.lastLoginAt) },
  ]

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات کاربر</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-2 min-w-28 text-secondary-foreground font-normal">آواتار</TableCell>
              <TableCell className="py-2 text-gray700 font-normal min-w-32 text-sm">حرف اول نام کاربر</TableCell>
              <TableCell className="py-2 text-center">
                <div className="flex justify-center items-center">
                  <div className="size-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-bold">
                    {profile.name.charAt(0)}
                  </div>
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">وضعیت</TableCell>
              <TableCell className="py-3 text-foreground font-normal">
                <Badge size="md" variant={profile.isActive ? 'success' : 'secondary'} appearance="light">
                  {profile.isActive ? 'فعال' : 'غیرفعال'}
                </Badge>
              </TableCell>
              <TableCell className="py-3 text-center">
                <Button variant="ghost" mode="icon">
                  <SquarePen size={16} className="text-blue-500" />
                </Button>
              </TableCell>
            </TableRow>
            {rows.map((row) => (
              <TableRow key={row.label}>
                <TableCell className="py-3 text-secondary-foreground font-normal">{row.label}</TableCell>
                <TableCell className="py-3 text-foreground font-normal text-sm">{row.value || '—'}</TableCell>
                <TableCell className="py-3 text-center">
                  <Button variant="ghost" mode="icon">
                    <SquarePen size={16} className="text-blue-500" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

export function ProfileActivity({
  recentLogins,
}: {
  recentLogins: Array<{ date: string; ip?: string | null; userAgent?: string | null }>
}) {
  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>فعالیت‌های اخیر</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            {recentLogins.length === 0 ? (
              <TableRow>
                <TableCell className="py-6 text-center text-muted-foreground" colSpan={3}>
                  سابقه ورود اخیر در دسترس نیست
                </TableCell>
              </TableRow>
            ) : (
              recentLogins.map((login, index) => (
                <TableRow key={`${login.date}-${index}`}>
                  <TableCell className="py-3 text-secondary-foreground font-normal">
                    {index === 0 ? 'آخرین ورود' : `ورود ${index + 1}`}
                  </TableCell>
                  <TableCell className="py-3 text-foreground font-normal text-sm">
                    {formatDateTime(login.date)}
                  </TableCell>
                  <TableCell className="py-3 text-end text-xs">
                    {login.ip || login.userAgent || 'اطلاعات بیشتر ثبت نشده'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
