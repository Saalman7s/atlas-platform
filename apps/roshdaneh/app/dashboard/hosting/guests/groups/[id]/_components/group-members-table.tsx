// Source: vendor/metronic/.../account/members/team-info/components/members.tsx (الگوی DataGrid برای اعضای تیم)
'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalaliDateTime } from '@atlas/persian-date'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { UserAvatar } from '@/bonyad/components/ui/user-avatar'
import { Card, CardContent, CardHeader, CardHeading, CardTable, CardTitle } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { genderLabels, ageGroupLabels } from '@/bonyad/lib/hosting/constants/person'
import { PersonStatusBadge } from '@/bonyad/components/common/person-status-badge'
import { GuestEditSheet, type GuestEditData } from '@/bonyad/components/common/guest-edit-sheet'
import { ExitPersonDialog } from '@/bonyad/components/common/exit-person-dialog'
import { CancelPersonDialog } from '@/bonyad/components/common/cancel-person-dialog'
import { DeletePersonDialog } from '@/bonyad/components/common/delete-person-dialog'
import { MemberForm } from '@/bonyad/components/common/member-form'

type CardInfo = { number: number } | null

export interface GroupMemberRow {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  gender: string
  ageGroup: string
  status: string
  relationToSupervisor: string | null
  province?: string | null
  city?: string | null
  address?: string | null
  idDocType?: string | null
  photoUrl?: string | null
  createdAt: string | Date
  card?: CardInfo
  mobile: string | null
}

function CardBadge({ card }: { card: CardInfo }) {
  return card ? <Badge variant="primary">کارت #{card.number}</Badge> : <Badge variant="outline">بدون کارت</Badge>
}

export function GroupMembersTable({ groupId, members }: { groupId: string; members: GroupMemberRow[] }) {
  const router = useRouter()
  const [editingGuest, setEditingGuest] = useState<GuestEditData | null>(null)
  const [exitingId, setExitingId] = useState<string | null>(null)
  const [cancelingId, setCancelingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)

  const columns = useMemo<ColumnDef<GroupMemberRow>[]>(() => [
    {
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={`${row.original.firstName} ${row.original.lastName}`}
            image={row.original.photoUrl ? `/api/hosting/reception/persons/${row.original.id}/photo` : undefined}
            size="sm"
          />
          <span className="font-medium text-sm">{row.original.firstName} {row.original.lastName}</span>
        </div>
      ),
      size: 220,
      enableSorting: false,
    },
    {
      id: 'gender',
      header: ({ column }) => <DataGridColumnHeader title="جنسیت" column={column} />,
      cell: ({ row }) => <Badge variant="secondary">{genderLabels[row.original.gender]}</Badge>,
      size: 90,
      enableSorting: false,
    },
    {
      id: 'ageGroup',
      header: ({ column }) => <DataGridColumnHeader title="رده‌ی سنی" column={column} />,
      cell: ({ row }) => <Badge variant="outline">{ageGroupLabels[row.original.ageGroup]}</Badge>,
      size: 110,
      enableSorting: false,
    },
    {
      id: 'relation',
      header: ({ column }) => <DataGridColumnHeader title="نسبت" column={column} />,
      cell: ({ row }) => <span className="text-secondary-foreground">{row.original.relationToSupervisor ?? '—'}</span>,
      size: 120,
      enableSorting: false,
    },
    {
      id: 'nationalCode',
      header: ({ column }) => <DataGridColumnHeader title="کد ملی" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs text-secondary-foreground">{row.original.nationalCode ?? '—'}</span>,
      size: 120,
      enableSorting: false,
    },
    {
      id: 'mobilePhone',
      header: ({ column }) => <DataGridColumnHeader title="موبایل" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs text-secondary-foreground">{row.original.mobile ?? '—'}</span>,
      size: 120,
      enableSorting: false,
    },
    {
      id: 'card',
      header: ({ column }) => <DataGridColumnHeader title="کارت" column={column} />,
      cell: ({ row }) => (row.original.ageGroup === 'OVER_10' ? <CardBadge card={row.original.card ?? null} /> : <span>—</span>),
      size: 110,
      enableSorting: false,
    },
    {
      id: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان پذیرش" column={column} />,
      cell: ({ row }) => <span className="text-xs text-secondary-foreground">{toJalaliDateTime(row.original.createdAt)}</span>,
      size: 150,
      enableSorting: false,
    },
    {
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
      cell: ({ row }) => <PersonStatusBadge status={row.original.status} />,
      size: 120,
      enableSorting: false,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setEditingGuest({
                id: row.original.id,
                firstName: row.original.firstName,
                lastName: row.original.lastName,
                gender: row.original.gender,
                ageGroup: row.original.ageGroup,
                relationToSupervisor: row.original.relationToSupervisor,
                nationalCode: row.original.nationalCode,
                mobile: row.original.mobile,
                province: row.original.province,
                city: row.original.city,
                address: row.original.address,
                idDocType: row.original.idDocType,
                isSupervisor: false,
                photoUrl: row.original.photoUrl,
              })
            }
          >
            ویرایش
          </Button>
          {row.original.status === 'ADMITTED' && (
            <Button variant="destructive" size="sm" onClick={() => setExitingId(row.original.id)}>خروج</Button>
          )}
          {row.original.status !== 'CANCELLED' && (
            <Button variant="outline" size="sm" onClick={() => setCancelingId(row.original.id)}>لغو ثبت</Button>
          )}
          {row.original.status !== 'CANCELLED' && (
            <Button variant="ghost" size="sm" onClick={() => setDeletingId(row.original.id)}>حذف کامل</Button>
          )}
        </div>
      ),
      size: 220,
      enableSorting: false,
    },
  ], [])

  const table = useReactTable({
    columns,
    data: members,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <>
      <DataGrid table={table} recordCount={members.length}>
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>اعضای گروه ({members.length} نفر)</CardTitle>
            </CardHeading>
            {!showAddForm && (
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddForm(true)}>
                <KeenIcon icon="plus" className="me-1 text-xs" />
                افزودن عضو
              </Button>
            )}
          </CardHeader>
          {members.length > 0 && (
            <CardTable>
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>
          )}
          {showAddForm && (
            <CardContent>
              <MemberForm
                groupId={groupId}
                onCancel={() => setShowAddForm(false)}
                onAdded={() => {
                  setShowAddForm(false)
                  router.refresh()
                }}
              />
            </CardContent>
          )}
        </Card>
      </DataGrid>

      <GuestEditSheet
        guest={editingGuest}
        onOpenChange={(o) => !o && setEditingGuest(null)}
        onSaved={() => router.refresh()}
      />
      <ExitPersonDialog
        personId={exitingId}
        open={exitingId !== null}
        onOpenChange={(o) => !o && setExitingId(null)}
        onExited={() => router.refresh()}
      />
      <CancelPersonDialog
        personId={cancelingId}
        open={cancelingId !== null}
        onOpenChange={(o) => !o && setCancelingId(null)}
        onCancelled={() => router.refresh()}
      />
      <DeletePersonDialog
        personId={deletingId}
        open={deletingId !== null}
        onOpenChange={(o) => !o && setDeletingId(null)}
        onDeleted={() => router.refresh()}
      />
    </>
  )
}
