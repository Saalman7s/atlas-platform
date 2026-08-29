// Source: apps/bazaar/app/(protected)/products/components/product-list.tsx (الگوی جدول + کارت موبایل)
'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { MoreVertical } from 'lucide-react'
import { Card, CardHeader, CardTable, CardFooter } from '@atlas/ui'
import { Button, Badge, Input, EmptyState } from '@atlas/ui'
import { Avatar, AvatarFallback } from '@atlas/ui'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useDebouncedSearch } from '../../products/hooks/use-debounced-search'
import { useUsers, usePatchUser } from '../hooks/use-users'
import { ROLE_LABELS, type UserRow } from '../types'
import { UserFormDialog } from './user-form-dialog'
import { EditUserDialog } from './edit-user-dialog'
import { ChangePasswordDialog } from './change-password-dialog'

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?'
}

export function UserList() {
  const { data: session } = useSession()
  const currentUserId = (session?.user as { id?: string } | undefined)?.id ?? ''

  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [page, setPage] = useState(1)
  const [roleFilter, setRoleFilter] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [editUser, setEditUser] = useState<UserRow | null>(null)
  const [pwUser, setPwUser] = useState<UserRow | null>(null)

  const { data, isLoading } = useUsers({ page, search: debouncedSearch, role: roleFilter })
  const patchMutation = usePatchUser()

  const items = data?.data?.items ?? []
  const total = data?.data?.total ?? 0
  const totalPages = Math.ceil(total / 20)

  return (
    <>
      <Card>
        <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
          <div className="flex-1">
            <ListToolbar
              search={search}
              onSearch={(v) => { setSearch(v); setPage(1) }}
              searchPlaceholder="جستجوی نام، ایمیل، موبایل..."
              searchClassName="ps-9 w-full sm:w-64"
              filters={[
                {
                  key: 'role',
                  label: 'نقش',
                  options: Object.entries(ROLE_LABELS).map(([k, v]) => ({ value: k, label: v })),
                },
              ]}
              activeFilters={{ role: roleFilter !== 'all' ? [roleFilter] : [] }}
              onFilterChange={(key, values) => {
                if (key === 'role') { setRoleFilter(values[0] ?? 'all'); setPage(1) }
              }}
            />
          </div>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            کاربر جدید
          </Button>
        </CardHeader>

        {/* دسکتاپ: جدول */}
        <CardTable className="hidden lg:block">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">کاربر</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">نقش</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">وضعیت</th>
                <th className="px-5 py-3 text-right font-medium text-muted-foreground">موبایل</th>
                <th className="w-14" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-5 py-3"><div className="flex items-center gap-3"><div className="size-8 rounded-full bg-muted animate-pulse" /><div className="h-4 w-32 rounded bg-muted animate-pulse" /></div></td>
                      <td className="px-5 py-3"><div className="h-5 w-16 rounded bg-muted animate-pulse" /></td>
                      <td className="px-5 py-3"><div className="h-5 w-12 rounded bg-muted animate-pulse" /></td>
                      <td className="px-5 py-3"><div className="h-4 w-24 rounded bg-muted animate-pulse" /></td>
                      <td />
                    </tr>
                  ))
                : items.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-8"><AvatarFallback className="text-xs">{initials(u.name)}</AvatarFallback></Avatar>
                          <div>
                            <div className="font-medium">{u.name}</div>
                            <div className="text-xs text-muted-foreground" dir="ltr">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={u.role === 'SUPER_ADMIN' ? 'primary' : 'secondary'}>{ROLE_LABELS[u.role]}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={u.isActive ? 'success' : 'destructive'}>{u.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground" dir="ltr">{u.phone ?? '—'}</td>
                      <td className="px-5 py-3">
                        <UserActions u={u} currentUserId={currentUserId} onEdit={() => setEditUser(u)} onPassword={() => setPwUser(u)} patchMutation={patchMutation} />
                      </td>
                    </tr>
                  ))}
              {!isLoading && items.length === 0 && (
                <tr><td colSpan={5} className="py-8"><EmptyState title="کاربری یافت نشد" description="هنوز کاربری ثبت نشده یا فیلتر نتیجه‌ای ندارد" illustration="18" /></td></tr>
              )}
            </tbody>
          </table>
        </CardTable>

        {/* موبایل: کارت */}
        <div className="lg:hidden divide-y divide-border">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3 animate-pulse">
                  <div className="size-9 rounded-full bg-muted" />
                  <div className="flex-1 space-y-1"><div className="h-4 bg-muted rounded w-28" /><div className="h-3 bg-muted rounded w-40" /></div>
                </div>
              ))
            : items.map((u) => (
                <div key={u.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar className="size-9"><AvatarFallback className="text-xs">{initials(u.name)}</AvatarFallback></Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{u.name}</div>
                    <div className="text-xs text-muted-foreground truncate" dir="ltr">{u.phone ?? u.email}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={u.role === 'SUPER_ADMIN' ? 'primary' : 'secondary'} className="text-xs">{ROLE_LABELS[u.role]}</Badge>
                    <Badge variant={u.isActive ? 'success' : 'destructive'} className="text-xs">{u.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                    <UserActions u={u} currentUserId={currentUserId} onEdit={() => setEditUser(u)} onPassword={() => setPwUser(u)} patchMutation={patchMutation} />
                  </div>
                </div>
              ))}
          {!isLoading && items.length === 0 && (
            <div className="p-4"><EmptyState title="کاربری یافت نشد" description="هنوز کاربری ثبت نشده یا فیلتر نتیجه‌ای ندارد" illustration="18" /></div>
          )}
        </div>

        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between py-4 px-5">
            <span className="text-sm text-muted-foreground">مجموع: {total} کاربر</span>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>قبلی</Button>
              <span className="flex items-center px-2 text-sm text-muted-foreground">{page} / {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>بعدی</Button>
            </div>
          </CardFooter>
        )}
      </Card>

      <UserFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      <EditUserDialog open={!!editUser} onOpenChange={(v) => { if (!v) setEditUser(null) }} user={editUser} />
      <ChangePasswordDialog open={!!pwUser} onOpenChange={(v) => { if (!v) setPwUser(null) }} user={pwUser} />
    </>
  )
}

function UserActions({
  u,
  currentUserId,
  onEdit,
  onPassword,
  patchMutation,
}: {
  u: UserRow
  currentUserId: string
  onEdit: () => void
  onPassword: () => void
  patchMutation: ReturnType<typeof usePatchUser>
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" size="sm"><MoreVertical className="size-4" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onEdit}>ویرایش اطلاعات</DropdownMenuItem>
        <DropdownMenuItem onClick={onPassword}>بازنشانی رمز</DropdownMenuItem>
        <DropdownMenuItem
          disabled={patchMutation.isPending}
          onClick={() => patchMutation.mutate({ id: u.id, isActive: !u.isActive })}
        >
          {u.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
