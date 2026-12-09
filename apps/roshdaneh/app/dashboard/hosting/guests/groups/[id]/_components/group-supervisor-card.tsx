// Source: vendor/metronic/.../account/members/team-info/components/team-info.tsx (الگوی کارت اطلاعات با Table)
'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@atlas/ui'
import { UserAvatar } from '@/bonyad/components/ui/user-avatar'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { genderLabels, registrationStatusLabels } from '@/bonyad/lib/hosting/constants/person'
import { PersonStatusBadge } from '@/bonyad/components/common/person-status-badge'
import { GuestEditSheet, type GuestEditData } from '@/bonyad/components/common/guest-edit-sheet'
import { ExitPersonDialog } from '@/bonyad/components/common/exit-person-dialog'
import { CancelPersonDialog } from '@/bonyad/components/common/cancel-person-dialog'
import { DeletePersonDialog } from '@/bonyad/components/common/delete-person-dialog'
import { useUpdateGroupRegistrationStatus } from '@/bonyad/hooks/use-reception'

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

export function GroupSupervisorCard({ groupId, supervisor }: { groupId: string; supervisor: SupervisorInfo }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmingNoShow, setConfirmingNoShow] = useState(false)
  const updateGroupRegistrationStatus = useUpdateGroupRegistrationStatus()

  const canChangeRegistrationStatus = supervisor.status === 'REGISTERED' || supervisor.status === 'TENTATIVE'

  function handleRegistrationStatusChange(v: string) {
    if (v === 'NO_SHOW') {
      setConfirmingNoShow(true)
      return
    }
    updateGroupRegistrationStatus.mutate(
      { groupId, status: v as 'REGISTERED' | 'TENTATIVE' },
      { onSuccess: () => router.refresh() }
    )
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardHeading>
          <CardTitle>سرپرست گروه</CardTitle>
        </CardHeading>
        <div className="flex items-center gap-2 flex-wrap">
          {canChangeRegistrationStatus ? (
            <Select value={supervisor.status} onValueChange={handleRegistrationStatusChange}>
              <SelectTrigger className="w-28 h-8"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(registrationStatusLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <PersonStatusBadge status={supervisor.status} />
          )}
          {canChangeRegistrationStatus && supervisor.nationalCode && (
            <Button variant="primary" size="sm" asChild>
              <Link href={`/dashboard/hosting/reception?nationalCode=${supervisor.nationalCode}`}>
                <KeenIcon icon="user-tick" className="me-1 text-xs" />
                پذیرش
              </Link>
            </Button>
          )}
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
                    image={supervisor.photoUrl ? `/api/hosting/reception/persons/${supervisor.id}/photo` : undefined}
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
        onDeleted={() => router.push('/dashboard/hosting/guests')}
      />
      <AlertDialog open={confirmingNoShow} onOpenChange={setConfirmingNoShow}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>انصراف از حضور کل گروه</AlertDialogTitle>
            <AlertDialogDescription>
              سرپرست و همه‌ی اعضای این گروه که هنوز پذیرش نشده‌اند (قطعی/مردد) به «انصراف از حضور» تغییر می‌کنند و از ظرفیت مکان و لیست ثبت‌نامی‌ها خارج می‌شوند. آیا مطمئنید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmingNoShow(false)
                updateGroupRegistrationStatus.mutate({ groupId, status: 'NO_SHOW' }, { onSuccess: () => router.refresh() })
              }}
            >
              تایید و انصراف از حضور کل گروه
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
