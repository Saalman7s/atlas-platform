'use client'

import { EmptyState } from '@/components/common/empty-state'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, X, Trash2, UserCog } from 'lucide-react'
import { Card, CardHeader, CardTable, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد', ADMIN: 'مدیر', OPERATOR: 'اپراتور', SUPPLIER: 'فروشگاه',
}

function getInitials(name: string) {
  return name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'
}

export function UsersTable() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'OPERATOR' })

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search, role],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), limit: '10', ...(search ? { query: search } : {}), ...(role !== 'all' ? { role } : {}) })
      const res = await fetch(`/api/users?${p}`)
      return res.json()
    },
  })

  const createMutation = useMutation({
    mutationFn: (body: typeof form) => fetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setOpen(false); setForm({ name: '', email: '', password: '', role: 'OPERATOR' }); toast.success('کاربر ایجاد شد') },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/users/${id}`, { method: 'DELETE' }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('کاربر حذف شد') },
  })

  const users = data?.data || []
  const total = data?.pagination?.total || 0
  const totalPages = Math.ceil(total / 10)

  return (
    <>
      <Card>
        <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center gap-3 py-5">
          <div className="flex flex-col sm:flex-row gap-2 grow">
            <div className="relative">
              <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
              <Input placeholder="جستجوی کاربر..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="ps-9 w-full sm:w-56" />
              {search && <Button mode="icon" variant="dim" className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6" onClick={() => setSearch('')}><X /></Button>}
            </div>
            <Select value={role} onValueChange={v => { setRole(v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="نقش" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه نقش‌ها</SelectItem>
                {Object.entries(ROLE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => setOpen(true)}><Plus className="size-4 me-1" />کاربر جدید</Button>
        </CardHeader>
        <CardTable>
          <div className="divide-y divide-border">
            {isLoading ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-3 animate-pulse">
                <div className="size-9 rounded-full bg-muted" />
                <div className="flex-1 space-y-1"><div className="h-4 bg-muted rounded w-32" /><div className="h-3 bg-muted rounded w-48" /></div>
              </div>
            )) : users.map((u: { id: string; name: string; email: string; role: string; isActive: boolean }) => (
              <div key={u.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors">
                <Avatar className="size-9"><AvatarFallback className="text-xs">{getInitials(u.name)}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{u.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                </div>
                <Badge variant={u.role === 'SUPER_ADMIN' ? 'primary' : 'secondary'} className="hidden sm:flex text-xs">{ROLE_LABELS[u.role] || u.role}</Badge>
                <Badge variant={u.isActive ? 'outline' : 'destructive'} className="text-xs">{u.isActive ? 'فعال' : 'غیرفعال'}</Badge>
                <Button variant="ghost" size="sm" mode="icon" className="text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(u.id)}><Trash2 className="size-4" /></Button>
              </div>
            ))}
            {!isLoading && users.length === 0 && (
              <div className="p-2 mt-2">
                <EmptyState
                  title="کاربری یافت نشد"
                  description="هنوز کاربری در سیستم ثبت نشده یا فیلتر اعمال شده نتیجه‌ای ندارد"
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><UserCog className="size-5" />کاربر جدید</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label>نام</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>ایمیل</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>رمز عبور</Label><Input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>نقش</Label>
              <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(ROLE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending}>ایجاد کاربر</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
