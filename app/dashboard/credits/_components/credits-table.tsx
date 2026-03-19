'use client'

import { useMemo, useState } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
} from '@tanstack/react-table'
import Link from 'next/link'
import { useCreditList, useDeleteCredit } from '@/hooks/use-credits'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { CreditStatusBadge } from './credit-status-badge'
import { creditTypeLabels } from '@/lib/constants/credit'
import { formatNumber } from '@/lib/utils/format'

interface CreditRow {
  id: string
  creditNumber: string
  creditType: string
  status: string
  totalAmount: string
  remainingAmount: string
  installmentCount: number
  startDate: string
  endDate: string | null
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string } | null
  supplier: { name: string } | null
}

function DeleteDialog({ id, creditNumber, onClose }: { id: string; creditNumber: string; onClose: () => void }) {
  const deleteCredit = useDeleteCredit()
  async function handleDelete() {
    await deleteCredit.mutateAsync(id)
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <KeenIcon icon="trash" className="text-lg" />
          </div>
          <div>
            <h3 className="font-semibold">حذف اعتبار</h3>
            <p className="text-muted-foreground text-sm">{creditNumber}</p>
          </div>
        </div>
        <p className="text-sm mb-5">آیا مطمئن هستید؟ این عمل غیرقابل بازگشت است.</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={deleteCredit.isPending}>انصراف</Button>
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleteCredit.isPending}>
            {deleteCredit.isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function CreditsTable() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; creditNumber: string } | null>(null)

  const page = Number(searchParams.get('page') ?? '1')
  const limit = Number(searchParams.get('limit') ?? '20')
  const queryParams = {
    page,
    limit,
    search: searchParams.get('search') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    creditType: searchParams.get('creditType') ?? undefined,
    sortBy: searchParams.get('sortBy') ?? undefined,
    sortOrder: searchParams.get('sortOrder') ?? undefined,
  }

  const { data, isLoading, isError } = useCreditList(queryParams)
  const items: CreditRow[] = data?.data?.items ?? []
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

  const columns = useMemo<ColumnDef<CreditRow>[]>(() => [
    {
      id: 'index',
      header: 'ردیف',
      size: 55,
      cell: ({ row }) => (pag.page - 1) * pag.limit + row.index + 1,
    },
    {
      accessorKey: 'creditNumber',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('creditNumber')}>
          شماره اعتبار <SortIcon field="creditNumber" />
        </button>
      ),
      size: 160,
      cell: ({ getValue }) => (
        <span className="font-mono text-xs" dir="ltr">{getValue() as string}</span>
      ),
    },
    {
      id: 'personnel',
      header: 'پرسنل',
      cell: ({ row }) => {
        const p = row.original.personnel
        if (!p) return <span className="text-muted-foreground text-xs">—</span>
        return (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
              {p.firstName[0]}{p.lastName[0]}
            </div>
            <div>
              <p className="text-sm font-medium">{p.firstName} {p.lastName}</p>
              <p className="text-xs text-muted-foreground">{p.personnelCode}</p>
            </div>
          </div>
        )
      },
    },
    {
      accessorKey: 'creditType',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('creditType')}>
          نوع <SortIcon field="creditType" />
        </button>
      ),
      size: 110,
      cell: ({ getValue }) => creditTypeLabels[getValue() as string] ?? (getValue() as string),
    },
    {
      accessorKey: 'totalAmount',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('totalAmount')}>
          مبلغ کل <SortIcon field="totalAmount" />
        </button>
      ),
      size: 140,
      cell: ({ getValue }) => (
        <span dir="ltr" className="font-mono text-xs">{formatNumber(getValue() as string)} ریال</span>
      ),
    },
    {
      accessorKey: 'installmentCount',
      header: 'اقساط',
      size: 70,
      cell: ({ row }) => `${row.original.installmentCount} قسط`,
    },
    {
      accessorKey: 'startDate',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('startDate')}>
          شروع <SortIcon field="startDate" />
        </button>
      ),
      size: 110,
      cell: ({ getValue }) => (
        <span className="font-mono text-xs" dir="ltr">{getValue() as string}</span>
      ),
    },
    {
      accessorKey: 'status',
      header: () => (
        <button type="button" className="flex items-center" onClick={() => toggleSort('status')}>
          وضعیت <SortIcon field="status" />
        </button>
      ),
      size: 130,
      cell: ({ getValue }) => <CreditStatusBadge status={getValue() as string} />,
    },
    {
      id: 'actions',
      header: 'عملیات',
      size: 120,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Link href={`/dashboard/credits/${row.original.id}`}>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" aria-label="مشاهده">
              <KeenIcon icon="eye" className="text-xs" />
            </Button>
          </Link>
          {row.original.status === 'PENDING' && (
            <Link href={`/dashboard/credits/${row.original.id}/edit`}>
              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" aria-label="ویرایش">
                <KeenIcon icon="pencil" className="text-xs" />
              </Button>
            </Link>
          )}
          {['PENDING', 'REJECTED', 'CANCELLED'].includes(row.original.status) && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 hover:text-destructive"
              aria-label="حذف"
              onClick={() => setDeleteTarget({ id: row.original.id, creditNumber: row.original.creditNumber })}
            >
              <KeenIcon icon="trash" className="text-xs" />
            </Button>
          )}
        </div>
      ),
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [pag.page, pag.limit, searchParams.toString()])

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
    <>
      {deleteTarget && (
        <DeleteDialog
          id={deleteTarget.id}
          creditNumber={deleteTarget.creditNumber}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      <div className="space-y-3">
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-border">
              {table.getHeaderGroups().map(hg => (
                <tr key={hg.id}>
                  {hg.headers.map(header => (
                    <th key={header.id} className="px-4 py-3 text-right font-medium text-muted-foreground whitespace-nowrap">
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
                      <td key={j} className="px-4 py-3"><Skeleton className="h-5 w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-16 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <KeenIcon icon="wallet" className="text-3xl opacity-30" />
                      <span>هیچ اعتباری یافت نشد</span>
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
    </>
  )
}
