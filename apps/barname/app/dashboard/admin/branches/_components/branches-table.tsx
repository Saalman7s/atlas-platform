'use client'
// Source: apps/etebar/app/dashboard/users/_components/users-table.tsx (DataGrid + row actions pattern)

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { useUrlDebouncedSearch } from '@atlas/ui'
import { Card, CardHeader, CardTable, CardFooter, Button, KeenIcon, Badge, EmptyState, ListToolbar } from '@atlas/ui'

type Branch = { id: string; name: string; numberPrefix: string; cityId: string; carrierId: string; createdAt: string; city: { id: string; name: string } }

export function BranchesTable() {
  const qc = useQueryClient()
  const searchParams = useSearchParams()
  const page = parseInt(searchParams.get('page') || '1')
  const { search, setSearch, debouncedSearch } = useUrlDebouncedSearch('search')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-branches', page, debouncedSearch],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), limit: '20', ...(debouncedSearch ? { query: debouncedSearch } : {}) })
      const res = await fetch(`/api/admin/branches?${p}`)
      return res.json()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/admin/branches/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: (json) => {
      if (json.error) { toast.error(json.error); return }
      qc.invalidateQueries({ queryKey: ['admin-branches'] })
      toast.success('شعبه حذف شد')
    },
    onError: () => toast.error('خطا در حذف شعبه'),
  })

  const branches: Branch[] = data?.data ?? []
  const total: number = data?.pagination?.total ?? 0
  const totalPages = Math.ceil(total / 20)

  return (
    <Card>
      <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
        <div className="flex-1">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجوی شعبه..."
            searchClassName="ps-9 w-full sm:w-56"
          />
        </div>
      </CardHeader>
      <CardTable>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground text-xs">
              <th className="px-5 py-3 text-start font-medium">نام شعبه</th>
              <th className="px-5 py-3 text-start font-medium hidden sm:table-cell">شهر</th>
              <th className="px-5 py-3 text-start font-medium hidden md:table-cell">پیشوند</th>
              <th className="px-5 py-3 text-end font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}><td colSpan={4} className="px-5 py-3"><div className="h-4 bg-muted rounded animate-pulse" /></td></tr>
            )) : branches.map((b) => (
              <tr key={b.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-5 py-3 font-medium">{b.name}</td>
                <td className="px-5 py-3 hidden sm:table-cell text-muted-foreground">{b.city.name}</td>
                <td className="px-5 py-3 hidden md:table-cell">
                  <Badge variant="outline" className="font-mono text-xs" dir="ltr">{b.numberPrefix}</Badge>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/admin/branches/${b.id}/edit`}>
                      <Button variant="ghost" size="sm" mode="icon"><KeenIcon icon="pencil" className="text-base" /></Button>
                    </Link>
                    <Button
                      variant="ghost" size="sm" mode="icon"
                      className="text-destructive hover:text-destructive"
                      disabled={deleteMutation.isPending}
                      onClick={() => { if (confirm(`شعبه «${b.name}» حذف شود؟`)) deleteMutation.mutate(b.id) }}
                    >
                      <KeenIcon icon="trash" className="text-base" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && branches.length === 0 && (
              <tr><td colSpan={4} className="p-4 mt-2">
                <EmptyState title="شعبه‌ای یافت نشد" description="هنوز شعبه‌ای ثبت نشده یا جستجو نتیجه‌ای ندارد" illustration="18" />
              </td></tr>
            )}
          </tbody>
        </table>
      </CardTable>
      {totalPages > 1 && (
        <CardFooter className="flex items-center justify-between py-4 px-5">
          <span className="text-sm text-muted-foreground">مجموع: {total} شعبه</span>
          <div className="flex gap-1">
            <Link href={`?page=${page - 1}`}><Button variant="outline" size="sm" disabled={page <= 1}>قبلی</Button></Link>
            <Link href={`?page=${page + 1}`}><Button variant="outline" size="sm" disabled={page >= totalPages}>بعدی</Button></Link>
          </div>
        </CardFooter>
      )}
    </Card>
  )
}
