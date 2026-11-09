'use client'
// Source: apps/etebar/app/dashboard/users/_components/users-table.tsx (DataGrid + row actions pattern)

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { useUrlDebouncedSearch } from '@atlas/ui'
import { Card, CardHeader, CardTable, CardFooter, Button, Input, KeenIcon, Badge, EmptyState, ListToolbar } from '@atlas/ui'

type City = { id: string; name: string; carrierId: string; createdAt: string; _count: { branches: number } }

export function CitiesTable() {
  const qc = useQueryClient()
  const searchParams = useSearchParams()
  const page = parseInt(searchParams.get('page') || '1')
  const { search, setSearch, debouncedSearch } = useUrlDebouncedSearch('search')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-cities', page, debouncedSearch],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), limit: '20', ...(debouncedSearch ? { query: debouncedSearch } : {}) })
      const res = await fetch(`/api/admin/cities?${p}`)
      return res.json()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/admin/cities/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: (json) => {
      if (json.error) { toast.error(json.error); return }
      qc.invalidateQueries({ queryKey: ['admin-cities'] })
      toast.success('شهر حذف شد')
    },
    onError: () => toast.error('خطا در حذف شهر'),
  })

  const cities: City[] = data?.data ?? []
  const total: number = data?.pagination?.total ?? 0
  const totalPages = Math.ceil(total / 20)

  return (
    <Card>
      <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
        <div className="flex-1">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجوی شهر..."
            searchClassName="ps-9 w-full sm:w-56"
          />
        </div>
      </CardHeader>
      <CardTable>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground text-xs">
              <th className="px-5 py-3 text-start font-medium">نام شهر</th>
              <th className="px-5 py-3 text-start font-medium hidden sm:table-cell">تعداد شعبه</th>
              <th className="px-5 py-3 text-end font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}><td colSpan={3} className="px-5 py-3"><div className="h-4 bg-muted rounded animate-pulse" /></td></tr>
            )) : cities.map((c) => (
              <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-5 py-3 font-medium">{c.name}</td>
                <td className="px-5 py-3 hidden sm:table-cell">
                  <Badge variant="secondary">{c._count.branches} شعبه</Badge>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/admin/cities/${c.id}/edit`}>
                      <Button variant="ghost" size="sm" mode="icon"><KeenIcon icon="pencil" className="text-base" /></Button>
                    </Link>
                    <Button
                      variant="ghost" size="sm" mode="icon"
                      className="text-destructive hover:text-destructive"
                      disabled={deleteMutation.isPending}
                      onClick={() => { if (confirm(`شهر «${c.name}» حذف شود؟`)) deleteMutation.mutate(c.id) }}
                    >
                      <KeenIcon icon="trash" className="text-base" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && cities.length === 0 && (
              <tr><td colSpan={3} className="p-4 mt-2">
                <EmptyState title="شهری یافت نشد" description="هنوز شهری ثبت نشده یا جستجو نتیجه‌ای ندارد" illustration="18" />
              </td></tr>
            )}
          </tbody>
        </table>
      </CardTable>
      {totalPages > 1 && (
        <CardFooter className="flex items-center justify-between py-4 px-5">
          <span className="text-sm text-muted-foreground">مجموع: {total} شهر</span>
          <div className="flex gap-1">
            <Link href={`?page=${page - 1}`}><Button variant="outline" size="sm" disabled={page <= 1}>قبلی</Button></Link>
            <Link href={`?page=${page + 1}`}><Button variant="outline" size="sm" disabled={page >= totalPages}>بعدی</Button></Link>
          </div>
        </CardFooter>
      )}
    </Card>
  )
}
