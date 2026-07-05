// Source: vendor/metronic/.../account/members/team-info/components/members.tsx (الگوی DataGrid برای اعضای تیم)
'use client'

import { useMemo } from 'react'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalaliDateTime } from '@atlas/persian-date'
import { Badge } from '@/components/ui/badge'
import { UserAvatar } from '@/components/ui/user-avatar'
import { Card, CardHeader, CardHeading, CardTable, CardTitle } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { genderLabels, ageGroupLabels } from '@/lib/constants/person'

type CardInfo = { number: number } | null

export interface GroupMemberRow {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  gender: string
  ageGroup: string
  relationToSupervisor: string | null
  photoUrl?: string | null
  createdAt: string | Date
  card?: CardInfo
  mobile: string | null
}

function CardBadge({ card }: { card: CardInfo }) {
  return card ? <Badge variant="primary">کارت #{card.number}</Badge> : <Badge variant="outline">بدون کارت</Badge>
}

export function GroupMembersTable({ members }: { members: GroupMemberRow[] }) {
  const columns = useMemo<ColumnDef<GroupMemberRow>[]>(() => [
    {
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <UserAvatar
            name={`${row.original.firstName} ${row.original.lastName}`}
            image={row.original.photoUrl ? `/api/reception/persons/${row.original.id}/photo` : undefined}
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
  ], [])

  const table = useReactTable({
    columns,
    data: members,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <DataGrid table={table} recordCount={members.length}>
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>اعضای گروه ({members.length} نفر)</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
      </Card>
    </DataGrid>
  )
}
