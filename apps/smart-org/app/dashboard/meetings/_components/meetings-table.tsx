'use client'

// Source: vendor/metronic/metronic-tailwind-react-concepts/app/crm/notes/
// notes-list.tsx (DataGrid + Card + جستجو + فیلتر چندانتخابی وضعیت + صفحه‌بندی
// سمت مرورگر) — با شکل درون‌مخزنی ی `app/dashboard/projects/_components/
// projects-table.tsx` که خودش از همان خانواده‌ی DataGrid ی مترونیک آمده.
//
// drift های عمدی:
//  • `mockNotes` ⇒ ردیف‌های واقعی از `page.tsx` (server component) به‌صورت
//    prop. صفحه‌بندی و جستجو سمت مرورگر می‌ماند، چون `GET /api/meetings` و
//    `listVisibleMeetings` کل فهرست قابل‌دیدن را یک‌جا می‌دهند (بی صفحه‌بندی
//    سمت سرور) — همان کاری که خود notes-list با mock می‌کرد.
//  • Popover/Command ی فیلتر مترونیک ⇒ `ListToolbar` ی `@atlas/ui`
//    (قاعده‌ی ۰: کامپوننت مشترک، نه کپی لوکال).
//  • ستون‌های `priority`/`category`/`assignees`/ستون انتخاب و
//    `DataGridColumnVisibility` حذف نشده‌اند بلکه TODO شده‌اند (قاعده‌ی ۲):
//    داده‌شان در `Meeting` وجود ندارد.
//  • تاریخ: `Intl.DateTimeFormat('en-US')` ⇒ جلالی با `@atlas/persian-date`.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Lock, Radio } from 'lucide-react'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import {
  Badge,
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  ListToolbar,
  ScrollArea,
  ScrollBar,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@atlas/ui'
import {
  AUDIO_SOURCE_LABELS,
  MEETING_KIND_LABELS,
  MEETING_KIND_OPTIONS,
  MEETING_KIND_SHORT_LABELS,
  MEETING_STATUS_LABELS,
  MEETING_STATUS_OPTIONS,
  formatDurationSec,
  formatJalaliDateTime,
} from '../_strings'
import type { MeetingRow } from '../_types'

interface Props {
  rows: MeetingRow[]
}

function KindBadge({ kind }: { kind: MeetingRow['kind'] }) {
  const variant = kind === 'MEETING' ? 'secondary' : kind === 'CLASS_TEACH' ? 'info' : 'primary'
  return (
    <Badge variant={variant} appearance="light" title={MEETING_KIND_LABELS[kind]}>
      {MEETING_KIND_SHORT_LABELS[kind]}
    </Badge>
  )
}

/** همان `getStatusBadge` ی notes-list، با وضعیت‌های `MeetingStatus`. */
function StatusBadge({ status }: { status: MeetingRow['status'] }) {
  const label = MEETING_STATUS_LABELS[status]
  if (status === 'LIVE') {
    return (
      <Badge variant="destructive" appearance="light" className="gap-1.5">
        <Radio className="size-3 animate-pulse" />
        {label}
      </Badge>
    )
  }
  if (status === 'APPROVED') {
    return (
      <Badge variant="success" appearance="light">
        {label}
      </Badge>
    )
  }
  if (status === 'FAILED') {
    return <Badge variant="destructive">{label}</Badge>
  }
  if (status === 'REVIEW') {
    return (
      <Badge variant="warning" appearance="light">
        {label}
      </Badge>
    )
  }
  return <Badge variant="secondary">{label}</Badge>
}

const FILTER_GROUPS = [
  {
    key: 'kind',
    label: 'نوع',
    options: MEETING_KIND_OPTIONS.map((value) => ({ value, label: MEETING_KIND_LABELS[value] })),
  },
  {
    key: 'status',
    label: 'وضعیت',
    options: MEETING_STATUS_OPTIONS.map((value) => ({ value, label: MEETING_STATUS_LABELS[value] })),
  },
]

export function MeetingsTable({ rows }: Props) {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [kinds, setKinds] = useState<string[]>([])
  const [statuses, setStatuses] = useState<string[]>([])

  // فیلتر سمت مرورگر (داده کامل در دست است) — عیناً الگوی `filteredData` ی
  // notes-list، با فیلدهای `Meeting`.
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return rows.filter((row) => {
      const matchesKind = kinds.length === 0 || kinds.includes(row.kind)
      const matchesStatus = statuses.length === 0 || statuses.includes(row.status)
      const matchesSearch = !needle || row.title.toLowerCase().includes(needle)
      return matchesKind && matchesStatus && matchesSearch
    })
  }, [rows, search, kinds, statuses])

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [search, kinds, statuses])

  const columns = useMemo<ColumnDef<MeetingRow>[]>(
    () => [
      {
        id: 'title',
        accessorKey: 'title',
        header: ({ column }) => <DataGridColumnHeader title="عنوان" column={column} className="-ms-px" />,
        cell: ({ row }) => (
          <Link href={`/dashboard/meetings/${row.original.id}`} className="group flex items-center gap-2">
            <span className="text-sm font-medium text-foreground group-hover:text-primary">
              {row.original.title}
            </span>
            {row.original.confidential && (
              // قفل «محرمانه» — §۵: رونویسی محلی و LLM فقط Ollama.
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="inline-flex text-muted-foreground">
                      <Lock className="size-3.5" aria-label="محرمانه" />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    محرمانه — رونویسی و خلاصه فقط روی سرور خود دفتر
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </Link>
        ),
        size: 260,
        enableSorting: false,
      },
      {
        id: 'kind',
        header: ({ column }) => <DataGridColumnHeader title="نوع" column={column} />,
        cell: ({ row }) => <KindBadge kind={row.original.kind} />,
        size: 140,
        enableSorting: false,
      },
      {
        id: 'startsAt',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{formatJalaliDateTime(row.original.startsAt)}</span>
        ),
        size: 170,
        enableSorting: false,
      },
      {
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        size: 130,
        enableSorting: false,
      },
      {
        id: 'audioSource',
        header: ({ column }) => <DataGridColumnHeader title="منبع صدا" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{AUDIO_SOURCE_LABELS[row.original.audioSource]}</span>
        ),
        size: 130,
        enableSorting: false,
      },
      {
        id: 'durationSec',
        header: ({ column }) => <DataGridColumnHeader title="مدت" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs tabular-nums text-muted-foreground" dir="ltr">
            {row.original.durationSec ? formatDurationSec(row.original.durationSec) : '—'}
          </span>
        ),
        size: 100,
        enableSorting: false,
      },
      /* TODO (مترونیک notes-list، داده‌اش را نداریم): ستون `priority`،
         ستون `category` (با `columnVisibility: { category: false }`)، ستون
         `assignees` با AvatarGroup و ستون انتخاب (checkbox) + منوی
         `DataGridColumnVisibility`. حاضران جلسه در کارت ۸ (تب‌های بازبینی)
         روی صفحه‌ی خود جلسه نشان داده می‌شوند، نه در این فهرست. */
    ],
    [],
  )

  const table = useReactTable({
    columns,
    data: filtered,
    pageCount: Math.max(1, Math.ceil(filtered.length / pagination.pageSize)),
    getRowId: (row) => row.id,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  return (
    <DataGrid table={table} recordCount={filtered.length} tableLayout={{ dense: true }}>
      <Card>
        <CardHeader className="flex-col items-stretch gap-2.5 py-5 sm:flex-row sm:items-center">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو با عنوان جلسه یا کلاس…"
            searchClassName="ps-9 w-full sm:w-72"
            filters={FILTER_GROUPS}
            activeFilters={{ kind: kinds, status: statuses }}
            onFilterChange={(key, values) => (key === 'kind' ? setKinds(values) : setStatuses(values))}
          />
          {/* TODO (مترونیک notes/page.tsx): تب‌های Today / Week / Archive و
              بلوک «Favorites». جلسه «علاقه‌مندی» ندارد و بازه‌ی زمانی هنوز
              خواسته نشده؛ فیلتر «وضعیت» بالا کار آرشیو را می‌کند. */}
        </CardHeader>
        <CardTable>
          {rows.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-muted-foreground">
              هنوز جلسه یا کلاسی ثبت نشده. با دکمه‌ی «جلسه‌ی تازه» شروع کنید.
            </div>
          ) : (
            <ScrollArea>
              <DataGridTable />
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          )}
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  )
}
