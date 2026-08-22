'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { Search, X } from 'lucide-react'
import {
  Card,
  CardHeader,
  CardHeading,
  CardToolbar,
  CardTable,
  CardFooter,
  Button,
  Input,
  Alert,
  AlertTitle,
  DataGrid,
  DataGridTable,
  DataGridPagination,
} from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import type { KalapixProduct, PaginatedResult } from '@/lib/types'

const PAGE_SIZE = 20

export default function ProductsPage() {
  const { search, debouncedSearch, setSearch, resetSearch } = useDebouncedSearch()
  const [page, setPage] = useState(1)

  const query = useQuery({
    queryKey: ['kalapix', 'products', page, debouncedSearch],
    queryFn: () =>
      kalapixRequest<PaginatedResult<KalapixProduct>>(
        `products?page=${page}&limit=${PAGE_SIZE}${debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''}`,
      ),
    placeholderData: keepPreviousData,
  })

  const data = query.data?.items ?? []
  const total = query.data?.total ?? 0

  const columns = useMemo<ColumnDef<KalapixProduct>[]>(
    () => [
      {
        accessorKey: 'barcode',
        header: 'بارکد',
        cell: ({ row }) => (
          <Link
            href={`/products/${row.original.barcode}`}
            className="font-mono text-xs text-primary hover:underline"
          >
            {row.original.barcode}
          </Link>
        ),
      },
      {
        accessorKey: 'name',
        header: 'نام محصول',
        cell: ({ row }) => <span className="text-mono">{row.original.name || '—'}</span>,
      },
      {
        accessorKey: 'rawCategory',
        header: 'دسته‌بندی',
        cell: ({ row }) => (
          <span className="text-muted-foreground text-sm">{row.original.rawCategory || '—'}</span>
        ),
      },
      {
        accessorKey: 'rawBrand',
        header: 'برند',
        cell: ({ row }) => (
          <span className="text-muted-foreground text-sm">{row.original.rawBrand || '—'}</span>
        ),
      },
    ],
    [],
  )

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    state: { pagination: { pageIndex: page - 1, pageSize: PAGE_SIZE } },
    onPaginationChange: (updater) => {
      const next = typeof updater === 'function' ? updater({ pageIndex: page - 1, pageSize: PAGE_SIZE }) : updater
      setPage(next.pageIndex + 1)
    },
  })

  return (
    <div className="container-fixed">
      <DataGrid table={table} recordCount={total} isLoading={query.isLoading}>
        <Card>
          <CardHeader>
            <CardHeading>لیست محصولات</CardHeading>
            <CardToolbar>
              <div className="relative">
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="جستجو بر اساس نام یا بارکد..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  className="ps-9 w-64"
                />
                {search.length > 0 && (
                  <Button
                    mode="icon"
                    variant="ghost"
                    className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
                    onClick={() => {
                      resetSearch()
                      setPage(1)
                    }}
                  >
                    <X />
                  </Button>
                )}
              </div>
            </CardToolbar>
          </CardHeader>

          {query.isError && (
            <div className="px-7.5 py-5">
              <Alert variant="destructive">
                <AlertTitle>دریافت لیست محصولات ناموفق بود.</AlertTitle>
              </Alert>
            </div>
          )}

          <CardTable>
            <DataGridTable />
          </CardTable>

          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        </Card>
      </DataGrid>
    </div>
  )
}
