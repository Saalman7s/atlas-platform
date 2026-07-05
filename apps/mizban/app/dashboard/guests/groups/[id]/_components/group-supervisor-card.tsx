// Source: vendor/metronic/.../account/members/team-info/components/team-info.tsx (الگوی کارت اطلاعات با Table)
import { Badge } from '@/components/ui/badge'
import { UserAvatar } from '@/components/ui/user-avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { genderLabels } from '@/lib/constants/person'

export interface SupervisorInfo {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  mobile: string | null
  gender: string
  photoUrl?: string | null
  card?: { number: number } | null
  province: string | null
  city: string | null
  address: string | null
}

export function GroupSupervisorCard({ supervisor }: { supervisor: SupervisorInfo }) {
  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>سرپرست گروه</CardTitle>
      </CardHeader>
      <CardContent className="card-table kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm">
          <TableBody>
            <TableRow>
              <TableCell className="py-3 min-w-32 text-secondary-foreground font-normal">نام و نام‌خانوادگی</TableCell>
              <TableCell className="py-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <UserAvatar
                    name={`${supervisor.firstName} ${supervisor.lastName}`}
                    image={supervisor.photoUrl ? `/api/reception/persons/${supervisor.id}/photo` : undefined}
                    size="sm"
                  />
                  <span className="font-medium text-mono">{supervisor.firstName} {supervisor.lastName}</span>
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">جنسیت</TableCell>
              <TableCell className="py-3">
                <Badge variant="secondary">{genderLabels[supervisor.gender]}</Badge>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">کد ملی</TableCell>
              <TableCell className="py-3 font-mono text-secondary-foreground">{supervisor.nationalCode}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">موبایل</TableCell>
              <TableCell className="py-3 font-mono text-secondary-foreground">{supervisor.mobile}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">آدرس</TableCell>
              <TableCell className="py-3 font-normal text-secondary-foreground">
                {[supervisor.province, supervisor.city, supervisor.address].filter(Boolean).join('، ') || '—'}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">کارت تردد</TableCell>
              <TableCell className="py-3">
                {supervisor.card ? (
                  <Badge variant="primary">کارت #{supervisor.card.number}</Badge>
                ) : (
                  <Badge variant="outline">بدون کارت</Badge>
                )}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
