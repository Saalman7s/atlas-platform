// Source: apps/etebar/app/dashboard/users/_components/users-table.tsx
'use client'

import { EmptyState } from '@atlas/ui'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { KeenIcon } from '@atlas/ui'
import { Card, CardHeader, CardTable, CardFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Avatar, AvatarFallback } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { toast } from 'sonner'

// kalapix دو نقش دارد — SUPER_ADMIN/SUPPLIER در اینجا وجود ندارند
const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'مدیر',
  OPERATOR: 'اپراتور',
}

function getInitials(name: string) {
  return name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'
}

type UserRow = {
  id: string
  name: string
  email: string
  phone: string | null
  role: string
  isActive: boolean
}

export function UsersTable() {
  const qc = useQueryClient()
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [role, setRole] = useState('all')
  const [page, setPage] = useState(1)

  // دیالوگ ایجاد کاربر جدید
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({ name: '', email: '', phone: '', password: '', role: 'OPERATOR' })

  // دیالوگ ویرایش / بازنشانی رمز
  const [editOpen, setEditOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<UserRow | null>(null)
  const [editForm, setEditForm] = useState({ name: '', role: 'OPERATOR', isActive: true, password: '' })

  const [prevDebouncedSearch, setPrevDebouncedSearch] = useState(debouncedSearch)
  if (debouncedSearch !== prevDebouncedSearch) {
    setPrevDebouncedSearch(debouncedSearch)
    setPage(1)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, debouncedSearch, role],
    queryFn: async () => {
      const p = new URLSearchParams({
        page: String(page),
        limit: '10',
        ...(debouncedSearch ? { query: debouncedSearch } : {}),
        ...(role !== 'all' ? { role } : {}),
      })
      const res = await fetch(`/api/users?${p}`)
      return res.json()
    },
  })

  const createMutation = useMutation({
    mutationFn: (body: typeof createForm) =>
      fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).then(r => r.json()),
    onSuccess: (res) => {
      if (res.error) { toast.error(res.error); return }
      qc.invalidateQueries({ queryKey: ['users'] })
      setCreateOpen(false)
      setCreateForm({ name: '', email: '', phone: '', password: '', role: 'OPERATOR' })
      toast.success('کاربر ایجاد شد')
    },
  })

  const editMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: typeof editForm }) =>
      fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).then(r => r.json()),
    onSuccess: (res) => {
      if (res.error) { toast.error(res.error); return }
      qc.invalidateQueries({ queryKey: ['users'] })
      setEditOpen(false)
      setEditTarget(null)
      toast.success('اطلاعات کاربر ذخیره شد')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      fetch(`/api/users/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: (res) => {
      if (res.error) { toast.error(res.error); return }
      qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('کاربر حذف شد')
    },
  })

  function openEdit(u: UserRow) {
    setEditTarget(u)
    setEditForm({ name: u.name, role: u.role, isActive: u.isActive, password: '' })
    setEditOpen(true)
  }

  const users: UserRow[] = data?.data || []
  const total: number = data?.pagination?.total || 0
  const totalPages = Math.ceil(total / 10)

  return (
    <>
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
              activeFilters={{ role: role !== 'all' ? [role] : [] }}
              onFilterChange={(key, values) => {
                if (key === 'role') setRole(values[0] ?? 'all')
                setPage(1)
              }}
            />
          </div>
          <Button onClick={() => setCreateOpen(true)}><KeenIcon icon="plus" className="me-1" />کاربر جدید</Button>
        </CardHeader>
        <CardTable>
          <div className="divide-y divide-border">
            {isLoading ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-3 animate-pulse">
                <div className="size-9 rounded-full bg-muted" />
                <div className="flex-1 space-y-1"><div className="h-4 bg-muted rounded w-32" /><div className="h-3 bg-muted rounded w-48" /></div>
              </div>
            )) : users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors">
                <Avatar className="size-9"><AvatarFallback className="text-xs">{getInitials(u.name)}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{u.name}</div>
                  <div className="text-xs text-muted-foreground truncate" dir="ltr">{u.phone ?? u.email}</div>
                </div>
                <Badge variant={u.role === 'ADMIN' ? 'primary' : 'secondary'} className="hidden sm:flex text-xs">{ROLE_LABELS[u.role] || u.role}</Badge>
                <Badge variant={u.isActive ? 'outline' : 'destructive'} className="text-xs">{u.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                <Button variant="ghost" size="sm" mode="icon" onClick={() => openEdit(u)}><KeenIcon icon="pencil" className="text-base" /></Button>
                <Button variant="ghost" size="sm" mode="icon" className="text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(u.id)}><KeenIcon icon="trash" className="text-base" /></Button>
              </div>
            ))}
            {!isLoading && users.length === 0 && (
              <div className="p-2 mt-2">
                <EmptyState
                  title="کاربری یافت نشد"
                  description="هنوز کاربری در سامانه ثبت نشده یا فیلتر اعمال شده نتیجه‌ای ندارد"
                  illustration="18"
                />
              </div>
            )}
          </div>
        </CardTable>
        {totalPages > 1 && (
          <CardFooter className="flex items-center justify-between py-4 px-5">
            <span className="text-sm text-muted-foreground">مجموع: {total} کاربر</span>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>قبلی</Button>
              <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>بعدی</Button>
            </div>
          </CardFooter>
        )}
      </Card>

      {/* دیالوگ ایجاد کاربر جدید */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><KeenIcon icon="setting-2" className="text-lg" />کاربر جدید</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label>نام</Label><Input value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1.5">
              <Label>شماره موبایل</Label>
              <Input dir="ltr" className="text-left" placeholder="09xxxxxxxxx" maxLength={11} value={createForm.phone} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="space-y-1.5"><Label>ایمیل</Label><Input type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="space-y-1.5">
              <Label>رمز عبور <span className="text-muted-foreground text-xs">(حداقل ۱۲ کاراکتر)</span></Label>
              <Input type="password" value={createForm.password} onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))} />
            </div>
            <div className="space-y-1.5"><Label>نقش</Label>
              <Select value={createForm.role} onValueChange={v => setCreateForm(f => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(ROLE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={() => createMutation.mutate(createForm)} disabled={createMutation.isPending}>ایجاد کاربر</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* دیالوگ ویرایش کاربر و بازنشانی رمز */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><KeenIcon icon="pencil" className="text-lg" />ویرایش کاربر</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label>نام</Label><Input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>نقش</Label>
              <Select value={editForm.role} onValueChange={v => setEditForm(f => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(ROLE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>وضعیت</Label>
              <Select value={editForm.isActive ? 'true' : 'false'} onValueChange={v => setEditForm(f => ({ ...f, isActive: v === 'true' }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">فعال</SelectItem>
                  <SelectItem value="false">غیرفعال</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>رمز عبور جدید <span className="text-muted-foreground text-xs">(اختیاری — اگر خالی باشد تغییر نمی‌کند)</span></Label>
              <Input type="password" placeholder="حداقل ۱۲ کاراکتر" value={editForm.password} onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))} />
            </div>
            <Button
              className="w-full"
              onClick={() => editTarget && editMutation.mutate({ id: editTarget.id, body: editForm })}
              disabled={editMutation.isPending}
            >
              ذخیره تغییرات
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
