import { Badge } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { formatDateTime } from '@/lib/utils/format'

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد',
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
  SUPPLIER: 'فروشگاه',
  ORGANIZATION_ADMIN: 'مدیر سازمان',
  PERSONNEL: 'پرسنل',
}

// سبک کارت‌ها از dashboard/personnel/[id]/components/about-card.tsx
export function ProfileInfo({
  profile,
}: {
  profile: {
    name: string
    phone?: string | null
    role: string
    isActive: boolean
    createdAt: string | null
    lastLoginAt: string | null
  }
}) {
  const rows = [
    { label: 'نام و نام خانوادگی', value: profile.name },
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
      <CardContent>
        <Table>
          <TableBody>
            <TableRow>
              <TableCell className="text-muted-foreground">وضعیت</TableCell>
              <TableCell className="text-end">
                <Badge variant={profile.isActive ? 'success' : 'secondary'}>
                  {profile.isActive ? 'فعال' : 'غیرفعال'}
                </Badge>
              </TableCell>
            </TableRow>
            {rows.map((row) => (
              <TableRow key={row.label}>
                <TableCell className="text-muted-foreground">{row.label}</TableCell>
                <TableCell className="text-end font-medium">{row.value || '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

/** بی داده ⇒ کل بخش رندر نمی‌شود (به‌جای پیام خالی). */
export function ProfileActivity({
  recentLogins,
}: {
  recentLogins: Array<{ date: string; ip?: string | null; userAgent?: string | null }>
}) {
  if (recentLogins.length === 0) return null

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>فعالیت‌های اخیر</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            {recentLogins.map((login, index) => (
              <TableRow key={`${login.date}-${index}`}>
                <TableCell className="text-muted-foreground">
                  {index === 0 ? 'آخرین ورود' : `ورود ${index + 1}`}
                </TableCell>
                <TableCell className="text-end font-medium">{formatDateTime(login.date)}</TableCell>
                {(login.ip || login.userAgent) && (
                  <TableCell className="text-end text-xs text-muted-foreground">{login.ip || login.userAgent}</TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
