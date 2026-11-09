'use client'
// Source: apps/etebar/app/dashboard/users/_components/users-table.tsx — adapted for barname User
// (role enum, isLocked toggle instead of isActive, phone-only identity, branchId scope)

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { useUrlDebouncedSearch, useUrlFilterUpdater } from '@atlas/ui'
import { Card, CardHeader, CardTable, CardFooter, Button, KeenIcon, Badge, EmptyState, ListToolbar, Switch } from '@atlas/ui'
import { ROLE_LABELS } from './user-schema'

type User = { id: string; name: string; phone: string; role: string; isLocked: boolean; branchId: string | null; carrierId: string; createdAt: string; branch: { id: string; name: string } | null }

export function UsersTable() {
  const qc = useQueryClient()
  const searchParams = useSearchParams()
  const page = parseInt(searchParams.get('page') || '1')
  const roleFilter = searchParams.get('role') || ''
  const { search, setSearch, debouncedSearch } = useUrlDebouncedSearch('search')
  const updateFilter = useUrlFilterUpdater()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, debouncedSearch, roleFilter],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), limit: '20', ...(debouncedSearch ? { query: debouncedSearch } : {}), ...(roleFilter ? { role: roleFilter } : {}) })
      const res = await fetch(`/api/admin/users?${p}`)
      return res.json()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/admin/users/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: (json) => {
      if (json.error) { toast.error(json.error); return }
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      toast.success('کاربر حذف شد')
    },
  })

  const lockMutation = useMutation({
    mutationFn: ({ id, isLocked }: { id: string; isLocked: boolean }) =>
      fetch(`/api/admin/users/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isLocked }) }).then(r => r.json()),
    onSuccess: (json) => {
      if (json.error) { toast.error(json.error); return }
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      toast.success(json.isLocked ? 'کاربر قفل شد' : 'قفل کاربر برداشته شد')
    },
  })

  const users: User[] = data?.data ?? []
  const total: number = data?.pagination?.total ?? 0
  const totalPages = Math.ceil(total / 20)

  return (
    <Card>
      <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
        <div className="flex-1">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجوی کاربر..."
            searchClassName="ps-9 w-full sm:w-56"
            filters={[
              { key: 'role', label: 'نقش', options: Object.entries(ROLE_LABELS).map(([k, v]) => ({ value: k, label: v })) },
            ]}
            activeFilters={{ role: roleFilter ? [roleFilter] : [] }}
            onFilterChange={(key, values) => updateFilter(key, values[0] ?? '')}
          />
        </div>
      </CardHeader>
      <CardTable>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground text-xs">
              <th className="px-5 py-3 text-start font-medium">نام کاربر</th>
              <th className="px-5 py-3 text-start font-medium hidden sm:table-cell">نقش</th>
              <th className="px-5 py-3 text-start font-medium hidden md:table-cell">شعبه</th>
              <th className="px-5 py-3 text-center font-medium">قفل</th>
              <th className="px-5 py-3 text-end font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}><td colSpan={5} className="px-5 py-3"><div className="h-4 bg-muted rounded animate-pulse" /></td></tr>
            )) : users.map((u) => (
              <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-5 py-3">
                  <div className="font-medium">{u.name}</div>
                  <div className="text-xs text-muted-foreground" dir="ltr">{u.phone}</div>
                </td>
                <td className="px-5 py-3 hidden sm:table-cell">
                  <Badge variant={u.role === 'SYSTEM_ADMIN' ? 'primary' : 'secondary'} className="text-xs">
                    {ROLE_LABELS[u.role] || u.role}
                  </Badge>
                </td>
                <td className="px-5 py-3 hidden md:table-cell text-muted-foreground text-xs">
                  {u.branch?.name ?? '—'}
                </td>
                <td className="px-5 py-3 text-center">
                  <Switch
                    checked={u.isLocked}
                    onCheckedChange={(checked) => lockMutation.mutate({ id: u.id, isLocked: checked })}
                    disabled={lockMutation.isPending}
                    aria-label={u.isLocked ? 'باز کردن قفل' : 'قفل کردن'}
                  />
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/admin/users/${u.id}/edit`}>
                      <Button variant="ghost" size="sm" mode="icon"><KeenIcon icon="pencil" className="text-base" /></Button>
                    </Link>
                    <Button
                      variant="ghost" size="sm" mode="icon"
                      className="text-destructive hover:text-destructive"
                      disabled={deleteMutation.isPending}
                      onClick={() => { if (confirm(`کاربر «${u.name}» حذف شود؟`)) deleteMutation.mutate(u.id) }}
                    >
                      <KeenIcon icon="trash" className="text-base" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && users.length === 0 && (
              <tr><td colSpan={5} className="p-4 mt-2">
                <EmptyState title="کاربری یافت نشد" description="هنوز کاربری ثبت نشده یا فیلتر نتیجه‌ای ندارد" illustration="18" />
              </td></tr>
            )}
          </tbody>
        </table>
      </CardTable>
      {totalPages > 1 && (
        <CardFooter className="flex items-center justify-between py-4 px-5">
          <span className="text-sm text-muted-foreground">مجموع: {total} کاربر</span>
          <div className="flex gap-1">
            <Link href={`?page=${page - 1}`}><Button variant="outline" size="sm" disabled={page <= 1}>قبلی</Button></Link>
            <Link href={`?page=${page + 1}`}><Button variant="outline" size="sm" disabled={page >= totalPages}>بعدی</Button></Link>
          </div>
        </CardFooter>
      )}
    </Card>
  )
}
