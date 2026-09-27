// Source: apps/bazaar/app/(protected)/invoices/components/invoice-list.tsx (صفحه‌بندی سرور)
// بند «مهم» ۵ کارت: نمای جدولی باید صفحه‌بندی/جست‌وجوی سمت سرور داشته باشد، نه SampleDataTable
// بی‌صفحه‌بندی — سازمانی با کدینگ کامل (۳۶۴ ردیف) نباید همه را یک‌جا به مرورگر بفرستد.
'use client'

import { useState } from 'react'
import { ColumnDef, PaginationState, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import {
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
import { ACCOUNT_NATURE_LABELS } from '@/lib/accounting/nature'
import { toPersianDigits } from '../lib/display'
import { useAccountTable, useDeleteAccount } from '../hooks/use-accounts'
import type { AccountRow } from '../types'
import { AccountFormSheet } from './account-form-sheet'

const LEVEL_LABEL: Record<string, string> = { GROUP: 'گروه', KOL: 'کل', MOIN: 'معین', TAFSILI: 'تفصیلی' }
const LEVEL_VARIANT: Record<string, 'primary' | 'secondary' | 'info'> = {
  GROUP: 'primary',
  KOL: 'secondary',
  MOIN: 'info',
}

export function AccountTable({ allAccounts, chartVariant }: { allAccounts: AccountRow[]; chartVariant: string | null }) {
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [editingAccount, setEditingAccount] = useState<AccountRow | null>(null)

  const deleteAccount = useDeleteAccount()
  const query = useAccountTable({ page: pageIndex + 1, limit: pageSize, q: search })

  const items = query.data?.data?.items ?? []
  const total = query.data?.data?.pagination?.total ?? 0
  const pageCount = query.data?.data?.pagination?.totalPages ?? 1

  const columns: ColumnDef<AccountRow>[] = [
    {
      accessorKey: 'code',
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="کد" />,
      cell: ({ row }) => (
        <span className="font-mono text-sm" dir="ltr">
          {toPersianDigits(row.original.code)}
        </span>
      ),
    },
    {
      accessorKey: 'name',
      size: 260,
      header: ({ column }) => <DataGridColumnHeader column={column} title="نام حساب" />,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-medium">{row.original.name}</span>
          {!row.original.isActive && (
            <Badge variant="destructive" appearance="light" size="sm">غیرفعال</Badge>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'level',
      size: 90,
      header: ({ column }) => <DataGridColumnHeader column={column} title="سطح" />,
      cell: ({ row }) => (
        <Badge variant={LEVEL_VARIANT[row.original.level] ?? 'secondary'} appearance="light" size="sm">
          {LEVEL_LABEL[row.original.level] ?? row.original.level}
        </Badge>
      ),
    },
    {
      accessorKey: 'nature',
      size: 100,
      header: ({ column }) => <DataGridColumnHeader column={column} title="ماهیت" />,
      cell: ({ row }) => {
        const nature = row.original.nature
        const variant =
          nature === 'STRICT_DEBIT' || nature === 'STRICT_CREDIT'
            ? 'destructive'
            : nature === 'DEBIT' || nature === 'CREDIT'
              ? 'secondary'
              : 'outline'
        return (
          <Badge variant={variant} appearance="light" size="sm">
            {ACCOUNT_NATURE_LABELS[nature] ?? nature}
          </Badge>
        )
      },
    },
    {
      id: 'actions',
      header: '',
      size: 70,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Button variant="outline" mode="icon" size="icon" aria-label="ویرایش" onClick={() => setEditingAccount(row.original)}>
            <KeenIcon icon="pencil" className="size-3.5" />
          </Button>
          <Button
            variant="outline"
            mode="icon"
            size="icon"
            aria-label="حذف"
            onClick={() => deleteAccount.mutate(row.original.id)}
          >
            <KeenIcon icon="trash" className="size-3.5" />
          </Button>
        </div>
      ),
      enableHiding: false,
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

  return (
    <>
      <AccountFormSheet
        mode="edit"
        open={!!editingAccount}
        onOpenChange={(open) => { if (!open) setEditingAccount(null) }}
        account={editingAccount}
        allAccounts={allAccounts}
        chartVariant={chartVariant}
      />

      <DataGrid table={table} recordCount={total} isLoading={query.isFetching}>
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <CardToolbar>
              <ListToolbar
                search={search}
                onSearch={(value) => {
                  setSearch(value)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
                searchPlaceholder="جست‌وجو در کد یا نام حساب"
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
                title="حسابی یافت نشد"
                description={search.trim() ? 'با این جست‌وجو چیزی پیدا نشد.' : 'هنوز هیچ حسابی ثبت نشده.'}
                illustration="1"
              />
            </div>
          ) : (
            <>
              <CardTable>
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>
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
