// Source: apps/bazaar/app/(protected)/expenses/components/expense-list.tsx (همان الگو)
// فاز ۲۱ — جدول دفتر دارایی ثابت.
//
// ستون‌ها از نمونه‌ی demo موجود حفظ شده‌اند (کارت ۱۰):
//   نام دارایی / گروه / تاریخ خرید / بهای تمام‌شده / روش استهلاک / استهلاک ماهانه / ارزش دفتری فعلی
// + ستون‌های وضعیت و عملیات اضافه شده.
'use client'

import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardToolbar,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  EmptyState,
  KeenIcon,
  ListToolbar,
  ScrollArea,
  ScrollBar,
  Skeleton,
} from '@atlas/ui'
import { ColumnDef, PaginationState, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import Link from 'next/link'
import { formatToman } from '../../products/lib/format'
import { useDeleteAsset, useAssets } from '../hooks/use-assets'
import { useAssetGroups } from '../hooks/use-asset-groups'
import { ASSET_STATUS_LABEL, DEPRECIATION_METHOD_LABEL, NOT_IN_SERVICE_LABEL, type AssetRow, type DepreciationMethod } from '../types'
import { AssetFormSheet } from './asset-form-sheet'

/** استهلاک ماهانهٔ نشانگر — برای خط مستقیم ثابت است، برای نزولی بر اساس ارزش دفتری فعلی */
function indicativeMonthlyDepreciation(asset: AssetRow): number {
  const depreciable = Math.max(0, asset.cost - asset.salvageValue)
  if (asset.method === 'STRAIGHT_LINE') {
    if (!asset.usefulLifeYears || asset.usefulLifeYears <= 0) return 0
    return Math.round(depreciable / (asset.usefulLifeYears * 12))
  }
  // DECLINING_BALANCE: بر اساس ارزش دفتری فعلی
  if (!asset.annualRatePercent || asset.annualRatePercent <= 0) return 0
  return Math.round((asset.bookValue * asset.annualRatePercent) / 1200)
}

export function AssetList() {
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  })
  const [search, setSearch] = useState('')
  const [assetGroupId, setAssetGroupId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AssetRow | null>(null)
  const [editTarget, setEditTarget] = useState<AssetRow | null>(null)

  const deleteAsset = useDeleteAsset()
  const query = useAssets({
    page: pageIndex + 1,
    limit: pageSize,
    q: search,
    assetGroupId,
  })
  const groupsQuery = useAssetGroups()
  const groups = groupsQuery.data?.data.items ?? []

  const items = query.data?.data?.items ?? []
  const total = query.data?.data?.pagination?.total ?? 0
  const pageCount = query.data?.data?.pagination?.totalPages ?? 1

  const columns: ColumnDef<AssetRow>[] = [
    {
      accessorKey: 'name',
      size: 200,
      header: ({ column }) => <DataGridColumnHeader column={column} title="نام دارایی" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 min-w-0">
          <Link
            href={`/assets/${row.original.id}`}
            className="truncate text-sm font-medium text-primary hover:underline"
          >
            {row.original.name}
          </Link>
          {row.original.code && (
            <span className="text-xs text-muted-foreground font-mono">{row.original.code}</span>
          )}
        </div>
      ),
    },
    {
      id: 'group',
      size: 120,
      header: ({ column }) => <DataGridColumnHeader column={column} title="گروه" />,
      cell: ({ row }) =>
        row.original.assetGroup ? (
          <Badge variant="secondary" appearance="light" size="sm">
            {row.original.assetGroup.name}
          </Badge>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      accessorKey: 'acquiredAt',
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="تاریخ خرید" />,
      cell: ({ row }) => (
        <span className="text-xs">{toJalali(row.original.acquiredAt)}</span>
      ),
    },
    {
      accessorKey: 'cost',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="بهای تمام‌شده" />,
      cell: ({ row }) => (
        <span className="font-mono text-sm">{formatToman(row.original.cost)}</span>
      ),
    },
    {
      id: 'method',
      size: 100,
      header: ({ column }) => <DataGridColumnHeader column={column} title="روش استهلاک" />,
      cell: ({ row }) => (
        <span className="text-xs">
          {DEPRECIATION_METHOD_LABEL[row.original.method as DepreciationMethod]}
        </span>
      ),
    },
    {
      id: 'monthlyDepreciation',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="استهلاک ماهانه" />,
      cell: ({ row }) => {
        if (row.original.status === 'DISPOSED') {
          return <span className="text-muted-foreground text-xs">واگذارشده</span>
        }
        const monthly = indicativeMonthlyDepreciation(row.original)
        if (monthly === 0) return <span className="text-muted-foreground text-xs">—</span>
        return <span className="font-mono text-sm">{formatToman(monthly)}</span>
      },
    },
    {
      id: 'bookValue',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="ارزش دفتری فعلی" />,
      cell: ({ row }) => (
        <span className="font-mono text-sm font-medium">{formatToman(row.original.bookValue)}</span>
      ),
    },
    {
      id: 'status',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          <Badge
            variant={row.original.status === 'ACTIVE' ? 'success' : 'secondary'}
            appearance="light"
            size="sm"
          >
            {ASSET_STATUS_LABEL[row.original.status]}
          </Badge>
          {/* ق۱۳ (کارت ۳۸): دارایی فعال بدون تاریخ آمادهٔ بهره‌برداری */}
          {row.original.status === 'ACTIVE' && row.original.depreciationStartJalaliYear == null && (
            <Badge variant="warning" appearance="light" size="sm">
              {NOT_IN_SERVICE_LABEL}
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: 'actions',
      size: 100,
      header: () => null,
      cell: ({ row }) => {
        const asset = row.original
        const canDelete =
          asset._count.depreciationEntries === 0 && asset.status !== 'DISPOSED'
        return (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="outline"
              mode="icon"
              size="sm"
              aria-label="ویرایش"
              title="ویرایش"
              onClick={() => setEditTarget(asset)}
            >
              <KeenIcon icon="pencil" className="size-3.5" />
            </Button>
            {canDelete && (
              <Button
                type="button"
                variant="outline"
                mode="icon"
                size="sm"
                aria-label="حذف"
                title="حذف"
                onClick={() => setDeleteTarget(asset)}
              >
                <KeenIcon icon="trash" className="size-3.5" />
              </Button>
            )}
          </div>
        )
      },
    },
  ]

  const table = useReactTable({
    data: items,
    columns,
    pageCount,
    state: { pagination: { pageIndex, pageSize } },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  })

  const rows = table.getRowModel().rows

  return (
    <>
      {/* فرم ویرایش */}
      <AssetFormSheet
        open={Boolean(editTarget)}
        onOpenChange={(o) => !o && setEditTarget(null)}
        asset={editTarget}
      />

      {/* دیالوگ تأیید حذف */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف دارایی</AlertDialogTitle>
            <AlertDialogDescription>
              دارایی «{deleteTarget?.name}» حذف می‌شود. این عمل بازگشت‌پذیر نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) await deleteAsset.mutateAsync(deleteTarget.id)
                setDeleteTarget(null)
              }}
            >
              حذف دارایی
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={query.isFetching}
        tableLayout={{ cellBorder: true }}
      >
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            {/* فیلتر گروه */}
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <Button
                variant={assetGroupId === null ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setAssetGroupId(null)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
              >
                همه
              </Button>
              {groups.filter((g) => g.isActive).map((g) => (
                <Button
                  key={g.id}
                  variant={assetGroupId === g.id ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setAssetGroupId(g.id)
                    setPagination((p) => ({ ...p, pageIndex: 0 }))
                  }}
                >
                  {g.name}
                </Button>
              ))}
            </div>

            <CardToolbar>
              <ListToolbar
                search={search}
                onSearch={(value) => {
                  setSearch(value)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
                searchPlaceholder="نام یا کد دارایی"
              />
            </CardToolbar>
          </CardHeader>

          {query.isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="دارایی ثابتی ثبت نشده"
                description="دارایی‌های ثابت سازمان — ماشین‌آلات، تجهیزات، وسایط نقلیه — را اینجا ثبت کنید."
                illustration="1"
              />
            </div>
          ) : (
            <>
              <CardTable className="hidden lg:grid">
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>

              {/* موبایل — کارت‌های مختصر */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {rows.map((row) => {
                  const asset = row.original
                  return (
                    <Card key={asset.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-1 min-w-0">
                          <Link
                            href={`/assets/${asset.id}`}
                            className="font-medium text-sm text-primary hover:underline truncate"
                          >
                            {asset.name}
                          </Link>
                          <span className="text-xs text-muted-foreground">
                            {toJalali(asset.acquiredAt)}
                            {asset.assetGroup && ` · ${asset.assetGroup.name}`}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <Badge
                            variant={asset.status === 'ACTIVE' ? 'success' : 'secondary'}
                            appearance="light"
                            size="sm"
                          >
                            {ASSET_STATUS_LABEL[asset.status]}
                          </Badge>
                          {/* ق۱۳ (کارت ۳۸): دارایی فعال بدون تاریخ آمادهٔ بهره‌برداری */}
                          {asset.status === 'ACTIVE' && asset.depreciationStartJalaliYear == null && (
                            <Badge variant="warning" appearance="light" size="sm">
                              {NOT_IN_SERVICE_LABEL}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-border">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs text-muted-foreground">بهای تمام‌شده</span>
                          <span className="text-sm font-mono">{formatToman(asset.cost)}</span>
                        </div>
                        <div className="flex flex-col gap-0.5 text-end">
                          <span className="text-xs text-muted-foreground">ارزش دفتری</span>
                          <span className="text-sm font-mono font-medium">
                            {formatToman(asset.bookValue)}
                          </span>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>

              <CardFooter>
                <DataGridPagination />
              </CardFooter>
            </>
          )}
        </Card>
      </DataGrid>
    </>
  )
}
