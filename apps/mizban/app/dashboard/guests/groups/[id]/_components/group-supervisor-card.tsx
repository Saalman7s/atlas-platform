// Source: vendor/metronic/.../account/members/team-info/components/team-info.tsx (الگوی کارت اطلاعات با Table)
'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/ui/user-avatar'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { genderLabels } from '@/lib/constants/person'
import { PersonStatusBadge } from '@/components/common/person-status-badge'
import { GuestEditSheet, type GuestEditData } from '@/components/common/guest-edit-sheet'
import { ExitPersonDialog } from '@/components/common/exit-person-dialog'
import { CancelPersonDialog } from '@/components/common/cancel-person-dialog'
import { DeletePersonDialog } from '@/components/common/delete-person-dialog'

export interface SupervisorInfo {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  mobile: string | null
  gender: string
  ageGroup: string
  status: string
  photoUrl?: string | null
  card?: { number: number } | null
  province: string | null
  city: string | null
  address: string | null
  idDocType?: string | null
}

export function GroupSupervisorCard({ supervisor }: { supervisor: SupervisorInfo }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const [deleting, setDeleting] = useState(false)

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardHeading>
          <CardTitle>سرپرست گروه</CardTitle>
        </CardHeading>
        <div className="flex items-center gap-2">
          <PersonStatusBadge status={supervisor.status} />
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>ویرایش</Button>
          {supervisor.status === 'ADMITTED' && (
            <Button variant="destructive" size="sm" onClick={() => setExiting(true)}>خروج</Button>
          )}
          {supervisor.status !== 'CANCELLED' && (
            <Button variant="outline" size="sm" onClick={() => setCanceling(true)}>لغو ثبت</Button>
          )}
          {supervisor.status !== 'CANCELLED' && (
            <Button variant="ghost" size="sm" onClick={() => setDeleting(true)}>حذف کامل</Button>
          )}
        </div>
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

      <GuestEditSheet
        guest={
          editing
            ? ({
                id: supervisor.id,
                firstName: supervisor.firstName,
                lastName: supervisor.lastName,
                gender: supervisor.gender,
                ageGroup: supervisor.ageGroup,
                nationalCode: supervisor.nationalCode,
                mobile: supervisor.mobile,
                province: supervisor.province,
                city: supervisor.city,
                address: supervisor.address,
                idDocType: supervisor.idDocType,
                isSupervisor: true,
                photoUrl: supervisor.photoUrl,
              } satisfies GuestEditData)
            : null
        }
        onOpenChange={(o) => !o && setEditing(false)}
        onSaved={() => router.refresh()}
      />
      <ExitPersonDialog
        personId={exiting ? supervisor.id : null}
        open={exiting}
        onOpenChange={(o) => !o && setExiting(false)}
        onExited={() => router.refresh()}
      />
      <CancelPersonDialog
        personId={canceling ? supervisor.id : null}
        open={canceling}
        onOpenChange={(o) => !o && setCanceling(false)}
        onCancelled={() => router.refresh()}
      />
      <DeletePersonDialog
        personId={deleting ? supervisor.id : null}
        open={deleting}
        onOpenChange={(o) => !o && setDeleting(false)}
        onDeleted={() => router.push('/dashboard/guests/groups')}
      />
    </Card>
  )
}
