'use client'

// Source: apps/etebar/app/dashboard/credits/_components/credits-table.tsx (همان الگوی DataGrid)
import { useMemo, useState, useEffect, useRef } from 'react'
import { ImageDown, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { useShareList } from '@/hooks/use-shares'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { formatNumber } from '@/lib/utils/format'
import { UserAvatar } from '@/components/ui/user-avatar'
import { EmptyState } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { usePersistedTableState } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { EditShareDialog } from './edit-share-dialog'
import { ShareholderProfileDialog } from './shareholder-profile-dialog'
import { ProfileStatusBadges } from './profile-status-badges'
import { IRAN_PROVINCES, citiesOfProvince } from '@/lib/constants/iran-geo'
import { useTranslation } from '@/hooks/useTranslation'
import { IdentityBadge } from '@/app/dashboard/personnel/_components/identity-badge'
import { IDENTITY_FILTER_VALUES } from '@/lib/personnel/identity-display'
import type { IdentityStatus } from '@/lib/identity/status'

export interface ShareRow {
  id: string
  personnelId: string
  personnel: { firstName: string; lastName: string; personnelCode: string | null } | null
  quantity: number
  totalValue: string
  createdAt: string
  identityStatus: IdentityStatus
  membershipNumber: number | null
  workPlace: string | null
  initialQuantity: string | null
  /** card 10: آخرین خرید PAID/زیبال برای این سهم — null یعنی دکمهٔ فیش نمایش داده نمی‌شود */
  latestPaidReceiptPurchaseId: string | null
  /** dashboard-polish D: فیلدهای پروفایل (null اگر پروندهٔ پرسنلی پیدا نشد) */
  profile: {
    nationalCode: string | null
    mobile: string | null
    phone: string | null
    email: string | null
    fatherName: string | null
    birthDate: string | null
    idBookletNumber: string | null
    idIssuePlace: string | null
    workPlace: string | null
    province: string | null
    city: string | null
    address: string | null
    postalCode: string | null
    emergencyPhone: string | null
    idBookletImageUrl: string | null
    nationalCardImageUrl: string | null
    missingFields: string[]
    profileComplete: boolean
    profileConfirmed: boolean
  } | null
}

/** دکمهٔ دانلود فیش پرداخت — فقط برای ردیف‌های PAID/زیبال (card 10) */
function ReceiptDownloadButton({ purchaseId }: { purchaseId: string }) {
  const [loading, setLoading] = useState(false)

  async function download(e: React.MouseEvent) {
    e.stopPropagation()
    if (loading) return
    setLoading(true)
    try {
      const res = await fetch(`/api/shares/purchases/${purchaseId}/receipt`)
      if (!res.ok) {
        toast.error('فیش این تراکنش در دسترس نیست')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `فیش-پرداختی-${purchaseId}.png`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('فیش این تراکنش در دسترس نیست')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      variant="ghost"
      mode="icon"
      size="sm"
      disabled={loading}
      onClick={download}
      aria-label="دانلود فیش پرداخت"
      title="دانلود فیش پرداخت"
      data-testid="download-receipt-button"
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : <ImageDown className="size-4" />}
    </Button>
  )
}

/** منوی سه‌نقطه — همان الگوی `credits-table.tsx` */
function ShareActions({
  item,
  onEdit,
  onProfile,
}: {
  item: ShareRow
  onEdit: (item: ShareRow) => void
  onProfile: (item: ShareRow) => void
}) {
  const router = useRouter()
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" size="sm" onClick={(e) => e.stopPropagation()} aria-label={t('shares.holders.menu.actions')}>
          <KeenIcon icon="dots-vertical" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onProfile(item) }}>
          <KeenIcon icon="eye" className="me-2 size-4" />
          {t('shares.holders.menu.viewProfile')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(item) }} data-testid="share-edit-quantity">
          <KeenIcon icon="notepad-edit" className="me-2 size-4" />
          {t('shares.holders.menu.editShares')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/personnel/${item.personnelId}`) }}>
          <KeenIcon icon="user" className="me-2 size-4" />
          {t('shares.holders.menu.openPersonnel')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** ستون متنی ساده از فیلد پروفایل — برای ستون‌های تکمیلی */
function textCol(
  id: string,
  title: string,
  pick: (r: ShareRow) => string | null | undefined,
  opts: { ltr?: boolean; size?: number } = {},
): ColumnDef<ShareRow> {
  return {
    id,
    accessorFn: (r) => pick(r) ?? '',
    header: ({ column }) => <DataGridColumnHeader title={title} visibility={true} column={column} />,
    cell: ({ row }) => {
      const v = pick(row.original)
      return <span className="text-sm" dir={opts.ltr ? 'ltr' : undefined}>{v ? v : <span className="text-muted-foreground">—</span>}</span>
    },
    size: opts.size ?? 140,
    meta: { headerTitle: title, skeleton: <Skeleton className="h-5 w-20" /> },
    enableSorting: false,
    enableHiding: true,
  }
}

/** ستون‌های تکمیلی که پیش‌فرض پنهان‌اند (از منوی ستون‌ها نمایش داده می‌شوند) */
const DEFAULT_HIDDEN_COLUMNS = ['address', 'postalCode', 'fatherName', 'birthDate', 'idIssuePlace', 'idBookletNumber', 'emergencyPhone']

export function SharesTable() {
  const { t } = useTranslation()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  // §۶: تب «سهامداران» مرتب با شمارهٔ عضویت
  const [sorting, setSorting] = usePersistedTableState<SortingState>('etebar:shares-table:sorting', [{ id: 'membershipNumber', desc: false }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [editTarget, setEditTarget] = useState<ShareRow | null>(null)
  const [profileTarget, setProfileTarget] = useState<ShareRow | null>(null)
  // فیلترها مثل صفحهٔ کارکنان (ListToolbar تک‌انتخابی)؛ اینجا state محلی چون جدول داخل تب است
  const [filters, setFilters] = useState<Record<string, string>>({})
  const setFilter = (key: string, value: string) =>
    setFilters((f) => {
      const next = { ...f, [key]: value }
      if (key === 'province') delete next.city // شهر وابسته به استان است
      return next
    })

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, filters])

  const { data, isLoading } = useShareList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
    sortBy: sorting[0]?.id ?? 'membershipNumber',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
    identity: filters.identity || undefined,
    profileComplete: filters.profileComplete || undefined,
    profileConfirmed: filters.profileConfirmed || undefined,
    province: filters.province || undefined,
    city: filters.city || undefined,
    workPlace: filters.workPlace || undefined,
  })

  const items: ShareRow[] = data?.data?.items ?? []
  const total = data?.data?.pagination?.total ?? 0
  // گزینه‌های «محل خدمت» از دادهٔ خود سهامداران می‌آید؛ هنگام لود صفحهٔ بعد/فیلتر، آخرین فهرست معتبر می‌ماند
  const workPlacesRef = useRef<string[]>([])
  if (data?.data?.facets?.workPlaces) workPlacesRef.current = data.data.facets.workPlaces

  const columns = useMemo<ColumnDef<ShareRow>[]>(
    () => [
      {
        accessorKey: 'personnel',
        id: 'personnel',
        header: ({ column }) => (
          <DataGridColumnHeader title="نام و نام خانوادگی" visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const p = row.original.personnel
          if (!p) return <span className="text-muted-foreground">—</span>
          return (
            <div className="flex items-center gap-3">
              <UserAvatar name={`${p.firstName} ${p.lastName}`} size="sm" />
              <div className="space-y-px">
                <span className="block text-sm font-medium hover:text-primary cursor-pointer" data-testid="share-name-link">{p.firstName} {p.lastName}</span>
                <div className="text-xs text-muted-foreground">{p.personnelCode ?? '—'}</div>
              </div>
            </div>
          )
        },
        size: 240,
        meta: {
          headerTitle: 'نام و نام خانوادگی',
          skeleton: (
            <div className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ),
        },
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: 'membershipNumber',
        id: 'membershipNumber',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('shares.table.membershipNumber')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const n = row.original.membershipNumber
          return (
            <span className="font-mono text-sm" dir="ltr">
              {n != null ? String(n).padStart(5, '0') : <span className="text-muted-foreground">—</span>}
            </span>
          )
        },
        size: 110,
        meta: { headerTitle: t('shares.table.membershipNumber'), skeleton: <Skeleton className="h-5 w-16" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'quantity',
        id: 'quantity',
        header: ({ column }) => (
          <DataGridColumnHeader title="تعداد سهام" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{row.original.quantity}</span>
        ),
        size: 130,
        meta: { headerTitle: 'تعداد سهام', skeleton: <Skeleton className="h-5 w-12" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'totalValue',
        id: 'totalValue',
        header: ({ column }) => (
          <DataGridColumnHeader title="ارزش تقریبی (ریال)" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{formatNumber(row.original.totalValue)}</span>
        ),
        size: 165,
        meta: { headerTitle: 'ارزش تقریبی', skeleton: <Skeleton className="h-5 w-24" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'createdAt',
        id: 'createdAt',
        header: ({ column }) => (
          <DataGridColumnHeader title="تاریخ عضویت" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.createdAt)}</span>
        ),
        size: 120,
        meta: { headerTitle: 'تاریخ عضویت', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'identityStatus',
        id: 'identityStatus',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('personnel.identity.label')} visibility={true} column={column} />
        ),
        cell: ({ row }) => <IdentityBadge status={row.original.identityStatus} />,
        size: 130,
        meta: { headerTitle: t('personnel.identity.label'), skeleton: <Skeleton className="h-5 w-16" /> },
        // سورت سمت سرور (Share رابطه با Personnel ندارد؛ در حافظه رتبه‌بندی می‌شود)
        enableSorting: true,
        enableHiding: true,
      },
      textCol('nationalCode', t('shares.holders.columns.nationalCode'), (r) => r.profile?.nationalCode, { ltr: true, size: 130 }),
      textCol('mobile', t('shares.holders.columns.mobile'), (r) => r.profile?.mobile, { ltr: true, size: 130 }),
      textCol('workPlace', t('shares.holders.columns.workPlace'), (r) => r.workPlace ?? r.profile?.workPlace, { size: 150 }),
      textCol('province', t('shares.holders.columns.province'), (r) => r.profile?.province),
      textCol('city', t('shares.holders.columns.city'), (r) => r.profile?.city),
      {
        id: 'profileComplete',
        header: ({ column }) => <DataGridColumnHeader title={t('shares.holders.columns.profileComplete')} visibility={true} column={column} />,
        cell: ({ row }) =>
          row.original.profile ? <ProfileStatusBadges complete={row.original.profile.profileComplete} confirmed={row.original.profile.profileConfirmed} /> : <span className="text-muted-foreground">—</span>,
        size: 190,
        meta: { headerTitle: `${t('shares.holders.columns.profileComplete')} / ${t('shares.holders.columns.profileConfirmed')}`, skeleton: <Skeleton className="h-5 w-24" /> },
        enableSorting: false,
        enableHiding: true,
      },
      textCol('address', t('shares.holders.columns.address'), (r) => r.profile?.address, { size: 220 }),
      textCol('postalCode', t('shares.holders.columns.postalCode'), (r) => r.profile?.postalCode, { ltr: true }),
      textCol('fatherName', t('shares.holders.columns.fatherName'), (r) => r.profile?.fatherName),
      textCol('birthDate', t('shares.holders.columns.birthDate'), (r) => (r.profile?.birthDate ? toJalali(r.profile.birthDate) : null)),
      textCol('idIssuePlace', t('shares.holders.columns.idIssuePlace'), (r) => r.profile?.idIssuePlace),
      textCol('idBookletNumber', t('shares.holders.columns.idBookletNumber'), (r) => r.profile?.idBookletNumber, { ltr: true }),
      textCol('emergencyPhone', t('shares.holders.columns.emergencyPhone'), (r) => r.profile?.emergencyPhone, { ltr: true }),
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const purchaseId = row.original.latestPaidReceiptPurchaseId
          return (
            <div className="flex items-center gap-0.5">
              {purchaseId && <ReceiptDownloadButton purchaseId={purchaseId} />}
              <ShareActions item={row.original} onEdit={setEditTarget} onProfile={setProfileTarget} />
            </div>
          )
        },
        size: 96,
        meta: { skeleton: <Skeleton className="h-8 w-16 rounded" /> },
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
      },
    ],
    [t],
  )

  const filterDefs = [
    {
      key: 'identity',
      label: t('personnel.identity.label'),
      options: IDENTITY_FILTER_VALUES.map((v) => ({ value: v, label: t(`identity.status.${v}`) })),
    },
    {
      key: 'profileComplete',
      label: t('shares.holders.filters.profileComplete'),
      options: [
        { value: 'yes', label: t('shares.holders.filters.yesComplete') },
        { value: 'no', label: t('shares.holders.filters.noComplete') },
      ],
    },
    {
      key: 'profileConfirmed',
      label: t('shares.holders.filters.profileConfirmed'),
      options: [
        { value: 'yes', label: t('shares.holders.filters.yesConfirmed') },
        { value: 'no', label: t('shares.holders.filters.noConfirmed') },
      ],
    },
    { key: 'province', label: t('shares.holders.filters.province'), options: IRAN_PROVINCES.map((v) => ({ value: v, label: v })) },
    // شهر فقط بعد از انتخاب استان معنی دارد
    ...(filters.province
      ? [{ key: 'city', label: t('shares.holders.filters.city'), options: citiesOfProvince(filters.province).map((v) => ({ value: v, label: v })) }]
      : []),
    ...(workPlacesRef.current.length > 0
      ? [{ key: 'workPlace', label: t('shares.holders.filters.workPlace'), options: workPlacesRef.current.map((v) => ({ value: v, label: v })) }]
      : []),
  ]

  const [columnOrder, setColumnOrder] = useState<string[]>(
    columns.map((col) => col.id as string),
  )

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row: ShareRow) => row.id,
    initialState: { columnVisibility: Object.fromEntries(DEFAULT_HIDDEN_COLUMNS.map((c) => [c, false])) },
    state: { pagination, sorting, columnOrder },
    columnResizeMode: 'onChange',
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  })

  return (
    <>
      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={(row) => setProfileTarget(row)}
        tableLayout={{
          columnsResizable: true,
          columnsPinnable: true,
          columnsMovable: true,
          columnsVisibility: true,
        }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder={t('shares.holders.searchPlaceholder')}
              searchClassName="ps-9 w-full sm:w-72"
              filters={filterDefs}
              activeFilters={Object.fromEntries(Object.entries(filters).filter(([, v]) => v).map(([k, v]) => [k, [v]]))}
              onFilterChange={(key, values) => setFilter(key, values[0] ?? '')}
            />
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState
                  title="هیچ سهامداری یافت نشد"
                  description="از دکمه «افزودن سهامدار جدید» در بالای صفحه استفاده کنید"
                  illustration="1"
                />
              ) : (
                <DataGridTable />
              )}
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>
          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        </Card>
      </DataGrid>

      {editTarget && <EditShareDialog row={editTarget} onClose={() => setEditTarget(null)} />}
      {profileTarget && <ShareholderProfileDialog row={profileTarget} onClose={() => setProfileTarget(null)} />}
    </>
  )
}
