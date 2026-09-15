'use client'

import { useMemo } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
} from '@tanstack/react-table'
import { usePersonnelList } from '@/hooks/use-personnel'
import { Skeleton } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { PersonnelActions } from './personnel-actions'
import { employmentTypeLabels } from '@/lib/constants/personnel'
import { UserAvatar } from '@/components/ui/user-avatar'
import { useTranslation } from '@/hooks/useTranslation'
import { AttendanceBadge, RosterBadge } from './roster-badges'
import { IdentityBadge } from './identity-badge'
import type { AttendanceStatus, RosterListType, RosterStatus } from '@/lib/personnel/roster-import/types'
import type { IdentityStatus } from '@/lib/identity/status'

interface PersonnelRow {
  id: string
  personnelCode: string
  nationalCode: string
  firstName: string
  lastName: string
  mobile: string
  department: string | null
  employmentType: string
  status: string
  creditStatus: string | null
  monthlyLimit: string | null
  rosterStatus: RosterStatus
  rosterListType: RosterListType | null
  attendanceStatus: AttendanceStatus
  identityStatus: IdentityStatus
}

export function PersonnelTable() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const { t } = useTranslation()

  const page = Number(searchParams.get('page') ?? '1')
  const limit = Number(searchParams.get('limit') ?? '20')
  const queryParams = {
    page,
    limit,
    search: searchParams.get('search') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    department: searchParams.get('department') ?? undefined,
    employmentType: searchParams.get('employmentType') ?? undefined,
    roster: searchParams.get('roster') ?? undefined,
    attendance: searchParams.get('attendance') ?? undefined,
    identity: searchParams.get('identity') ?? undefined,
    sortBy: searchParams.get('sortBy') ?? undefined,
    sortOrder: searchParams.get('sortOrder') ?? undefined,
  }

  const { data, isLoading, isError } = usePersonnelList(queryParams)
  const items: PersonnelRow[] = data?.data?.items ?? []
  const pag = data?.data?.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 1 }

  function setPage(p: number) {
    const sp = new URLSearchParams(searchParams.toString())
    sp.set('page', String(p))
    router.push(`${pathname}?${sp}`)
  }

  function toggleSort(field: string) {
    const sp = new URLSearchParams(searchParams.toString())
    const curField = sp.get('sortBy')
    const curOrder = sp.get('sortOrder') ?? 'asc'
    if (curField === field) {
      sp.set('sortOrder', curOrder === 'asc' ? 'desc' : 'asc')
    } else {
      sp.set('sortBy', field)
      sp.set('sortOrder', 'asc')
    }
    sp.set('page', '1')
    router.push(`${pathname}?${sp}`)
  }

  function SortIcon({ field }: { field: string }) {
    const curField = searchParams.get('sortBy')
    const curOrder = searchParams.get('sortOrder') ?? 'asc'
    if (curField !== field) return <KeenIcon icon="arrows-circle" className="text-xs opacity-30 ms-1" />
    return curOrder === 'asc'
      ? <KeenIcon icon="arrow-up" className="text-xs ms-1" />
      : <KeenIcon icon="arrow-down" className="text-xs ms-1" />
  }

  const columns = useMemo<ColumnDef<PersonnelRow>[]>(() => [
    {
      id: 'index',
      header: 'ردیف',
      size: 60,
      cell: ({ row }) => (pag.page - 1) * pag.limit + row.index + 1,
    },
    {
      accessorKey: 'personnelCode',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('personnelCode')}>
          کد پرسنلی <SortIcon field="personnelCode" />
        </button>
      ),
      size: 120,
    },
    {
      id: 'fullName',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('lastName')}>
          نام و نام‌خانوادگی <SortIcon field="lastName" />
        </button>
      ),
      cell: ({ row }) => {
        const p = row.original
        return (
          <div className="flex items-center gap-2">
            <UserAvatar name={`${p.firstName} ${p.lastName}`} size="sm" />
            <span>{p.firstName} {p.lastName}</span>
          </div>
        )
      },
    },
    {
      accessorKey: 'nationalCode',
      header: 'کد ملی',
      size: 120,
    },
    {
      accessorKey: 'mobile',
      header: 'موبایل',
      size: 130,
      cell: ({ getValue }) => (
        <span dir="ltr" className="font-mono text-sm">{getValue() as string}</span>
      ),
    },
    {
      accessorKey: 'department',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('department')}>
          واحد <SortIcon field="department" />
        </button>
      ),
      size: 120,
      cell: ({ getValue }) => {
        const val = getValue() as string | null
        return val ? <span>{val}</span> : <span className="text-muted-foreground text-xs">—</span>
      },
    },
    {
      accessorKey: 'employmentType',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('employmentType')}>
          نوع استخدام <SortIcon field="employmentType" />
        </button>
      ),
      size: 120,
      cell: ({ getValue }) => employmentTypeLabels[getValue() as string] ?? (getValue() as string),
    },
    {
      id: 'roster',
      header: t('personnel.roster.label'),
      size: 120,
      cell: ({ row }) => <RosterBadge rosterStatus={row.original.rosterStatus} rosterListType={row.original.rosterListType} />,
    },
    {
      accessorKey: 'attendanceStatus',
      header: t('personnel.attendance.label'),
      size: 90,
      cell: ({ row }) => <AttendanceBadge attendanceStatus={row.original.attendanceStatus} />,
    },
    {
      id: 'identity',
      header: t('personnel.identity.label'),
      size: 110,
      cell: ({ row }) => <IdentityBadge status={row.original.identityStatus} />,
    },
    {
      accessorKey: 'creditStatus',
      header: 'وضعیت اعتبار',
      size: 110,
      cell: ({ getValue }) => {
        const s = getValue() as string | null
        if (!s) return <Badge variant="secondary" appearance="light" size="sm">بدون پرونده</Badge>
        const map: Record<string, { label: string; variant: 'success' | 'warning' | 'info' | 'destructive' | 'secondary' }> = {
          APPROVED:         { label: 'فعال',          variant: 'success' },
          PENDING:          { label: 'در انتظار',      variant: 'warning' },
          FINANCIAL_REVIEW: { label: 'بررسی مالی',    variant: 'info' },
          REJECTED:         { label: 'رد شده',         variant: 'destructive' },
          CANCELLED:        { label: 'لغو شده',        variant: 'secondary' },
        }
        const { label, variant } = map[s] ?? { label: s, variant: 'secondary' as const }
        return <Badge variant={variant} appearance="light" size="sm">{label}</Badge>
      },
    },
    {
      accessorKey: 'monthlyLimit',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('monthlyLimit')}>
          سقف اعتبار <SortIcon field="maxCredit" />
        </button>
      ),
      size: 150,
      cell: ({ getValue }) => {
        const val = getValue() as string | null
        if (!val || val === '0') return <span className="text-muted-foreground text-xs">—</span>
        return (
          <span dir="ltr" className="font-mono text-sm">
            {Number(val).toLocaleString('fa-IR')} ریال
          </span>
        )
      },
    },
    {
      id: 'actions',
      header: 'عملیات',
      size: 110,
      cell: ({ row }) => (
        <PersonnelActions
          id={row.original.id}
          name={`${row.original.firstName} ${row.original.lastName}`}
        />
      ),
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [pag.page, pag.limit, searchParams.toString(), t])

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: pag.totalPages,
  })

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
        <KeenIcon icon="information-2" className="text-3xl text-destructive" />
        <p>خطا در دریافت اطلاعات. لطفاً دوباره تلاش کنید.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            {table.getHeaderGroups().map(hg => (
              <tr key={hg.id}>
                {hg.headers.map(header => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-start font-medium text-muted-foreground whitespace-nowrap"
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  {columns.map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <Skeleton className="h-5 w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-16 text-center text-muted-foreground">
                  <div className="flex flex-col items-center gap-2">
                    <KeenIcon icon="people" className="text-3xl opacity-30" />
                    <span>هیچ پرسنلی یافت نشد</span>
                  </div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map(row => (
                <tr key={row.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  {row.getVisibleCells().map(cell => (
                    <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          نمایش {items.length === 0 ? 0 : (pag.page - 1) * pag.limit + 1} تا{' '}
          {Math.min(pag.page * pag.limit, pag.total)} از {pag.total.toLocaleString('fa-IR')} رکورد
        </span>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => setPage(1)} disabled={pag.page <= 1} aria-label="صفحه اول">
            <KeenIcon icon="double-arrow-right" className="text-xs" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPage(pag.page - 1)} disabled={pag.page <= 1} aria-label="صفحه قبل">
            <KeenIcon icon="arrow-right" className="text-xs" />
          </Button>
          <span className="px-3 py-1 border border-border rounded-md bg-background font-medium">
            {pag.page} / {pag.totalPages}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage(pag.page + 1)} disabled={pag.page >= pag.totalPages} aria-label="صفحه بعد">
            <KeenIcon icon="arrow-left" className="text-xs" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPage(pag.totalPages)} disabled={pag.page >= pag.totalPages} aria-label="صفحه آخر">
            <KeenIcon icon="double-arrow-left" className="text-xs" />
          </Button>
        </div>
      </div>
    </div>
  )
}
