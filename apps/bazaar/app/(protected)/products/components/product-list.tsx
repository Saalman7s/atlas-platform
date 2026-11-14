// Source: vendor/metronic/.../network/user-table/store-clients/components/store-clients.tsx (دسکتاپ)
//       + vendor/metronic/.../network/user-cards/mini-cards/content.tsx (موبایل)
// دو رندرر (جدول/کارت) از یک useReactTable مشترک تغذیه می‌شوند — نه دو state جدا
'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ColumnDef,
  PaginationState,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Tooltip, TooltipContent, TooltipTrigger } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { buildUnitMap, lookupUnitRow, type UnitMap } from '@/lib/units/types'
import { useDebouncedSearch } from '../hooks/use-debounced-search'
import { useDeleteProduct, useProductList } from '../hooks/use-products'
import { useUnitList } from '../../units/hooks/use-units'
import {
  ITEM_TYPE_LABEL,
  isBelowMinStock,
  showNearExpiryBadge,
  showUnknownBatchBadge,
} from '../lib/badges'
import { unknownBatchBadgeLabel } from '../lib/format'
import { useStoreSettings } from '@/providers/store-settings-provider'
import type { ProductRow } from '../types'
import { ProductFormSheet } from './product-form-sheet'

function ProductStatus({ product, unitMap }: { product: ProductRow; unitMap?: UnitMap }) {
  if (product.trackInventory) {
    return (
      <span className="text-sm text-foreground">
        {/* کارت ۰۸: `unitRef` هم `unitId` را می‌شناسد هم `unitCode` قدیمی را — واحد
            تازهٔ جدول سازمان مقدم است و برچسب آزاد فقط برای ردیف‌های Q39 می‌ماند.
            قالب‌بندی مقدار هیچ‌وقت دستی نیست. */}
        {formatItemQty(product.stockQty ?? 0, product.unitId ?? product.unitCode, product.unit, unitMap)}
      </span>
    )
  }
  return product.isAvailable ? (
    <Badge variant="success" appearance="light" size="sm">موجود</Badge>
  ) : (
    <Badge variant="destructive" appearance="light" size="sm">ناموجود</Badge>
  )
}

/**
 * برچسب واحد کالا. Q8=ب — منبع، جدول واحد سازمان است (`unitId`)؛ ردیف‌هایی که مهاجرت
 * کارت ۰۳ عمداً دست‌نخورده گذاشت (Q39، `unitId = null`) همان برچسب آزاد قدیمی‌شان را
 * نشان می‌دهند، چون تا وقتی فروشگاه خودش واحد را عوض نکند حقیقتِ آن ردیف همین است.
 */
function ProductUnitLabel({ product, unitMap }: { product: ProductRow; unitMap?: UnitMap }) {
  const row = unitMap ? lookupUnitRow(product.unitId ?? product.unitCode, unitMap) : undefined
  const label = row?.name ?? product.unit
  if (!label) return <span className="text-sm text-muted-foreground">—</span>
  return <span className="text-sm text-muted-foreground">{label}</span>
}

/** نشان با راهنمای فارسی — سه نشان Q15/Q31/Q34 همگی همین شکل‌اند */
function HintBadge({
  variant,
  label,
  tooltip,
}: {
  variant: 'destructive' | 'warning' | 'info'
  label: string
  tooltip: string
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant={variant} appearance="light" size="sm" className="cursor-default">
          {label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  )
}

/**
 * سه نشان فهرست کالا. شرط‌ها در `../lib/badges.ts` تست می‌شوند:
 * - Q15 «کمبود موجودی»: `stockQty < effectiveMinStockQty` (حداقل موجودیِ مؤثر، یعنی
 *   مقدار خود کالا یا ارثی از گروه — کارت ۱۲ حسابش می‌کند).
 * - Q31 «نزدیک انقضا» و Q34 «پارتی نامعلوم: N»: فقط با کلید ردیابی سازمان (Q35).
 */
function ProductBadges({
  product,
  featureTracing,
}: {
  product: ProductRow
  featureTracing: boolean
}) {
  const lowStock = isBelowMinStock({
    trackInventory: product.trackInventory,
    stockQty: product.stockQty,
    effectiveMinStockQty: product.effectiveMinStockQty,
  })
  const nearExpiry = showNearExpiryBadge(featureTracing, product.nearExpiryBatchCount)
  const unknownBatch = showUnknownBatchBadge(featureTracing, product.unknownBatchCount)

  if (!lowStock && !nearExpiry && !unknownBatch) return null

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {lowStock && (
        <HintBadge
          variant="destructive"
          label="کمبود موجودی"
          tooltip="موجودی این کالا از حداقل موجودی تعیین‌شده (روی کالا یا ارثی از گروه) کمتر است"
        />
      )}
      {nearExpiry && (
        <HintBadge
          variant="warning"
          label="نزدیک انقضا"
          tooltip="این کالا پارتی‌ای دارد که تا بازهٔ هشدار انقضای سازمان منقضی می‌شود"
        />
      )}
      {unknownBatch && (
        <HintBadge
          variant="info"
          label={unknownBatchBadgeLabel(product.unknownBatchCount ?? 0)}
          tooltip="موجودی این کالا هنگام روشن‌شدن ردیابی در پارتی «نامعلوم (اولیه)» نشست؛ با صفحهٔ شمارش می‌توان تقسیمش کرد"
        />
      )}
    </div>
  )
}

function barcodeSummary(product: ProductRow): string {
  // Q11=ب — خدمت هیچ‌وقت بارکد نمی‌گیرد، پس «در صف بارکدزنی» برایش بی‌معنی است
  if (product.type === 'SERVICE') return ITEM_TYPE_LABEL.SERVICE
  if (product.barcodes.length > 0) return `${product.barcodes.length} بارکد`
  if (product.noBarcode) return 'بدون بارکد (عمدی)'
  return 'در صف بارکدزنی'
}

function ProductCategoryBrand({ product }: { product: ProductRow }) {
  const parts = [product.category?.name, product.brandName].filter(Boolean)
  if (parts.length === 0) return <span className="text-muted-foreground">—</span>
  return <span className="text-sm text-muted-foreground">{parts.join(' · ')}</span>
}

export function ProductList() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 12 })
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [editingProduct, setEditingProduct] = useState<ProductRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null)

  const deleteProduct = useDeleteProduct()

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useProductList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
  })

  const items: ProductRow[] = data?.data?.items ?? []
  const total = data?.data?.pagination?.total ?? 0
  const { formatMoney: fmt } = useMoney()
  const { settings } = useStoreSettings()
  // Q35=الف — بی کلید سازمان، دو نشان ردیابی اصلاً رندر نمی‌شوند
  // کارت ۳۲: featureTracing مستقیم از StoreSettings خوانده می‌شود (org-flags.ts حذف شد)
  const featureTracing = settings.featureTracing
  // نقشهٔ واحد سازمان (کارت ۰۸) — یک درخواست کوچک و کش‌شده، تا نام واحد واقعی در ستون
  // موجودی دیده شود نه برچسب آزاد قدیمی. همان queryKey فرم کالا، پس هم‌زمان دوباره
  // گرفته نمی‌شود.
  const unitsQuery = useUnitList()
  const unitMap = useMemo<UnitMap | undefined>(() => {
    const rows = unitsQuery.data?.data.items
    return rows ? buildUnitMap(rows) : undefined
  }, [unitsQuery.data])

  const columns = useMemo<ColumnDef<ProductRow>[]>(
    () => [
      {
        accessorKey: 'name',
        id: 'name',
        header: ({ column }) => <DataGridColumnHeader title="نام کالا" visibility column={column} />,
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-sm text-foreground">{row.original.name}</span>
            <span className="text-xs text-muted-foreground">
              {/* SKU و کد دستی هر دو کد این کالا هستند و هر دو لاتین‌اند — Q6 */}
              <span className="font-mono" dir="ltr">{row.original.sku}</span>
              {row.original.itemCode && (
                <>
                  {' · کد '}
                  <span className="font-mono" dir="ltr">{row.original.itemCode}</span>
                </>
              )}
              {` · ${barcodeSummary(row.original)}`}
            </span>
            <ProductBadges product={row.original} featureTracing={featureTracing} />
          </div>
        ),
        size: 260,
        meta: { headerTitle: 'نام کالا', skeleton: <Skeleton className="h-5 w-40" /> },
        enableSorting: false,
      },
      {
        id: 'price',
        header: ({ column }) => <DataGridColumnHeader title="قیمت" visibility column={column} />,
        cell: ({ row }) => <span className="text-sm font-mono">{fmt(row.original.price)}</span>,
        size: 140,
        meta: { headerTitle: 'قیمت', skeleton: <Skeleton className="h-5 w-24" /> },
        enableSorting: false,
      },
      {
        id: 'unit',
        header: ({ column }) => <DataGridColumnHeader title="واحد" visibility column={column} />,
        cell: ({ row }) => <ProductUnitLabel product={row.original} unitMap={unitMap} />,
        size: 90,
        meta: { headerTitle: 'واحد', skeleton: <Skeleton className="h-4 w-12" /> },
        enableSorting: false,
      },
      {
        id: 'categoryBrand',
        header: ({ column }) => <DataGridColumnHeader title="دسته/برند" visibility column={column} />,
        cell: ({ row }) => <ProductCategoryBrand product={row.original} />,
        size: 180,
        meta: { headerTitle: 'دسته/برند', skeleton: <Skeleton className="h-4 w-28" /> },
        enableSorting: false,
      },
      {
        id: 'supplier',
        header: ({ column }) => <DataGridColumnHeader title="تأمین‌کننده" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{row.original.supplier?.name ?? '—'}</span>
        ),
        size: 150,
        meta: { headerTitle: 'تأمین‌کننده', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: false,
      },
      {
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
        cell: ({ row }) => <ProductStatus product={row.original} unitMap={unitMap} />,
        size: 120,
        meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-5 w-16" /> },
        enableSorting: false,
      },
      {
        id: 'createdAt',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ ثبت" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.createdAt)}</span>
        ),
        size: 120,
        meta: { headerTitle: 'تاریخ ثبت', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: false,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              mode="icon"
              size="icon"
              aria-label="ویرایش"
              onClick={() => setEditingProduct(row.original)}
            >
              <KeenIcon icon="pencil" className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              mode="icon"
              size="icon"
              aria-label="حذف"
              onClick={() => setDeleteTarget(row.original)}
            >
              <KeenIcon icon="trash" className="size-3.5" />
            </Button>
          </div>
        ),
        size: 90,
        meta: { skeleton: <Skeleton className="size-7 rounded" /> },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [fmt, unitMap, featureTracing],
  )

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row: ProductRow) => row.id,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualFiltering: true,
  })

  const rows = table.getRowModel().rows

  return (
    <>
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف کالا</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.name}» مطمئن هستید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await deleteProduct.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProductFormSheet
        mode="edit"
        open={!!editingProduct}
        onOpenChange={(open) => { if (!open) setEditingProduct(null) }}
        product={editingProduct}
      />

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        tableLayout={{ cellBorder: true }}
      >
        {/* Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/product-list.tsx
            ساختار Metronic یک کارت واحد است: CardHeader (نوار ابزار) + CardTable + CardFooter.
            پیش از این نوار جست‌وجو و جدول دو بلوک جدا بودند و کارت فقط دور جدول بود. */}
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو: نام کالا یا بارکد"
              searchClassName="ps-9 w-full sm:w-80"
            />
          </CardHeader>

          {!isLoading && items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="هیچ کالایی یافت نشد"
                description="اولین کالا را با نام، قیمت و بارکد ثبت کنید"
                illustration="1"
              />
            </div>
          ) : (
            <>
              {/* دسکتاپ — جدول */}
              <CardTable className="hidden lg:grid">
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>

              {/* موبایل — گرید کارت (افزودهٔ بازار؛ Metronic فقط جدول اسکرول‌شونده دارد) */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {rows.map((row) => {
                  const product = row.original
                  return (
                    <Card key={product.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-1">
                          <span className="font-medium text-sm text-foreground">{product.name}</span>
                          <span className="text-xs text-muted-foreground font-mono" dir="ltr">
                            {product.sku} · {barcodeSummary(product)}
                          </span>
                          <ProductBadges product={product} featureTracing={featureTracing} />
                        </div>
                        <Button
                          variant="outline"
                          mode="icon"
                          size="icon"
                          aria-label="ویرایش"
                          onClick={() => setEditingProduct(product)}
                        >
                          <KeenIcon icon="pencil" className="size-3.5" />
                        </Button>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                        <span className="text-sm font-mono">{fmt(product.price)}</span>
                        <ProductUnitLabel product={product} unitMap={unitMap} />
                        <ProductStatus product={product} unitMap={unitMap} />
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
