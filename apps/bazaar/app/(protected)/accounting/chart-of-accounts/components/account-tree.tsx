// Source: apps/bazaar/app/(protected)/categories/components/category-list.tsx (جدول دسکتاپ + کارت موبایل)
'use client'

import { useMemo, useState } from 'react'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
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
  CardHeader,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridTable,
  EmptyState,
  KeenIcon,
  ListToolbar,
  ScrollArea,
  ScrollBar,
  Skeleton,
} from '@atlas/ui'
import { toLatinDigits } from '@atlas/persian-text'
import { buildAccountTree } from '@/lib/accounting/tree'
import { ACCOUNT_NATURE_LABELS } from '@/lib/accounting/nature'
import { toPersianDigits } from '../lib/display'
import { visibleIdsForSearch } from '../lib/search'
import { useAccountTree, useDeleteAccount } from '../hooks/use-accounts'
import type { AccountRow, AccountTreeRow } from '../types'
import { AccountFormSheet } from './account-form-sheet'

const LEVEL_LABEL: Record<string, string> = { GROUP: 'گروه', KOL: 'کل', MOIN: 'معین', TAFSILI: 'تفصیلی' }
const LEVEL_VARIANT: Record<string, 'primary' | 'secondary' | 'info'> = {
  GROUP: 'primary',
  KOL: 'secondary',
  MOIN: 'info',
}

function AccountNameCell({ row }: { row: AccountTreeRow }) {
  return (
    <div className="flex items-center gap-1.5" style={{ paddingInlineStart: `${row.depth * 1.25}rem` }}>
      {row.depth > 0 && <KeenIcon icon="arrow-left" className="size-3 text-muted-foreground rotate-180" />}
      <span className="font-medium text-sm text-foreground">{row.name}</span>
      {!row.isActive && (
        <Badge variant="destructive" appearance="light" size="sm">
          غیرفعال
        </Badge>
      )}
    </div>
  )
}

export function AccountTree({ chartVariant }: { chartVariant: string | null }) {
  const [search, setSearch] = useState('')
  const [editingAccount, setEditingAccount] = useState<AccountRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AccountRow | null>(null)

  const { data, isLoading } = useAccountTree()
  const deleteAccount = useDeleteAccount()

  const allItems = useMemo(() => data?.data?.items ?? [], [data])

  const treeItems = useMemo(() => {
    const tree = buildAccountTree(allItems)
    const q = search.trim()
    if (!q) return tree

    const qLatin = toLatinDigits(q).toLowerCase()
    const matchIds = allItems
      .filter((a) => a.name.toLowerCase().includes(q.toLowerCase()) || a.code.toLowerCase().includes(qLatin))
      .map((a) => a.id)
    const visible = visibleIdsForSearch(allItems, matchIds)
    if (!visible) return tree
    return tree.filter((row) => visible.has(row.id))
  }, [allItems, search])

  const columns = useMemo<ColumnDef<AccountTreeRow>[]>(
    () => [
      {
        accessorKey: 'name',
        id: 'name',
        header: ({ column }) => <DataGridColumnHeader title="نام حساب" visibility column={column} />,
        cell: ({ row }) => <AccountNameCell row={row.original} />,
        size: 320,
        meta: { headerTitle: 'نام حساب', skeleton: <Skeleton className="h-5 w-40" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'code',
        id: 'code',
        header: ({ column }) => <DataGridColumnHeader title="کد" visibility column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-sm text-muted-foreground" dir="ltr">
            {toPersianDigits(row.original.code)}
          </span>
        ),
        size: 110,
        meta: { headerTitle: 'کد', skeleton: <Skeleton className="h-4 w-16" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'level',
        id: 'level',
        header: ({ column }) => <DataGridColumnHeader title="سطح" visibility column={column} />,
        cell: ({ row }) => (
          <Badge variant={LEVEL_VARIANT[row.original.level] ?? 'secondary'} appearance="light" size="sm">
            {LEVEL_LABEL[row.original.level] ?? row.original.level}
          </Badge>
        ),
        size: 90,
        meta: { headerTitle: 'سطح', skeleton: <Skeleton className="h-4 w-12" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'nature',
        id: 'nature',
        header: ({ column }) => <DataGridColumnHeader title="ماهیت" visibility column={column} />,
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
        size: 100,
        meta: { headerTitle: 'ماهیت', skeleton: <Skeleton className="h-4 w-14" /> },
        enableSorting: false,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button variant="outline" mode="icon" size="icon" aria-label="ویرایش" onClick={() => setEditingAccount(row.original)}>
              <KeenIcon icon="pencil" className="size-3.5" />
            </Button>
            <Button variant="outline" mode="icon" size="icon" aria-label="حذف" onClick={() => setDeleteTarget(row.original)}>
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
    [],
  )

  const table = useReactTable({
    columns,
    data: treeItems,
    getRowId: (row: AccountTreeRow) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <>
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف حساب</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.name}» مطمئن هستید؟ اگر این حساب زیرحساب داشته باشد یا برای منطق سیستم رزرو باشد،
              به‌جای حذف غیرفعال می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await deleteAccount.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AccountFormSheet
        mode="edit"
        open={!!editingAccount}
        onOpenChange={(open) => { if (!open) setEditingAccount(null) }}
        account={editingAccount}
        allAccounts={allItems}
        chartVariant={chartVariant}
      />

      <DataGrid table={table} recordCount={treeItems.length} isLoading={isLoading} tableLayout={{ cellBorder: true }}>
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جست‌وجو در کد یا نام حساب"
              searchClassName="ps-9 w-full sm:w-80"
            />
          </CardHeader>

          {!isLoading && treeItems.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title={search.trim() ? 'حسابی یافت نشد' : 'هنوز هیچ حسابی ثبت نشده'}
                description={search.trim() ? 'با این جست‌وجو چیزی پیدا نشد.' : 'از «ایجاد کدینگ پیش‌فرض» یا «حساب جدید» شروع کنید.'}
                illustration="1"
              />
            </div>
          ) : (
            <CardTable className="grid">
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>
          )}
        </Card>
      </DataGrid>
    </>
  )
}
