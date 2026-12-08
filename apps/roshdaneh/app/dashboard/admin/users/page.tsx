'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import { Users, ChevronLeft, Search, CheckCircle, XCircle, Ban, Trash2, Eye, Loader2, Shield } from 'lucide-react'

interface AdminUser {
  id: string
  username: string
  email: string
  displayName: string | null
  phone: string | null
  role: string
  requestedRole: string
  approvalStatus: string
  accountStatus: string
  isSuperuser: boolean
  profileData: any
  reviewIssues: any
  createdAt: string
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  const load = async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (statusFilter) params.set('status', statusFilter)
    if (search) params.set('search', search)
    const res = await fetch(`/api/admin/users?${params}`)
    const d = await res.json()
    setUsers(d.users ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [statusFilter])

  const updateStatus = async (id: string, approvalStatus: string) => {
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, approvalStatus }),
    })
    load()
  }

  const toggleBlock = async (u: AdminUser) => {
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id, accountStatus: u.accountStatus === 'blocked' ? 'active' : 'blocked' }),
    })
    load()
  }

  const deleteUser = async (id: string) => {
    if (!confirm('حذف شود؟')) return
    await fetch(`/api/admin/users?id=${id}`, { method: 'DELETE' })
    load()
  }

  const filtered = users.filter((u) =>
    !search || u.username.includes(search) || (u.displayName ?? '').includes(search) || u.email.includes(search),
  )

  const statusLabel = (s: string) => {
    if (s === 'approved') return 'تأیید شده'
    if (s === 'rejected') return 'رد شده'
    return 'در انتظار'
  }

  const statusColor = (s: string) => {
    if (s === 'approved') return 'bg-emerald-500/10 text-emerald-500'
    if (s === 'rejected') return 'bg-red-500/10 text-red-500'
    return 'bg-amber-500/10 text-amber-500'
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-xl font-black">مدیریت کاربران</h1>
        <Shield className="h-5 w-5 text-primary" />
      </div>

      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو..." className="pr-9" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
          <option value="">همه</option>
          <option value="pending">در انتظار</option>
          <option value="approved">تأیید شده</option>
          <option value="rejected">رد شده</option>
        </select>
        <Button size="sm" onClick={load}>جستجو</Button>
      </div>

      {loading && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}

      <div className="space-y-2">
        {filtered.map((u) => (
          <Card key={u.id} className={u.accountStatus === 'blocked' ? 'opacity-60' : ''}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold">{u.displayName ?? u.username}</h3>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(u.approvalStatus)}`}>{statusLabel(u.approvalStatus)}</span>
                    {u.accountStatus === 'blocked' && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-500">مسدود</span>}
                    {u.isSuperuser && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-500">سوپر ادمین</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{u.username} · {u.email} · {u.role}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => { setSelected(u); setDetailOpen(true) }}><Eye className="h-4 w-4" /></Button>
                  {u.approvalStatus !== 'approved' && (
                    <Button size="sm" variant="ghost" onClick={() => updateStatus(u.id, 'approved')}><CheckCircle className="h-4 w-4 text-emerald-500" /></Button>
                  )}
                  {u.approvalStatus !== 'rejected' && (
                    <Button size="sm" variant="ghost" onClick={() => updateStatus(u.id, 'rejected')}><XCircle className="h-4 w-4 text-red-500" /></Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => toggleBlock(u)}><Ban className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => deleteUser(u.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {detailOpen && selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setDetailOpen(false)}>
          <Card className="max-w-lg w-full max-h-[80vh] overflow-auto" onClick={(e: any) => e.stopPropagation()}>
            <CardContent className="p-6 space-y-3">
              <h2 className="text-lg font-bold">{selected.displayName ?? selected.username}</h2>
              <div className="text-sm space-y-1">
                <p><span className="font-bold">نام کاربری:</span> {selected.username}</p>
                <p><span className="font-bold">ایمیل:</span> {selected.email}</p>
                <p><span className="font-bold">موبایل:</span> {selected.phone ?? '-'}</p>
                <p><span className="font-bold">نقش:</span> {selected.role}</p>
                <p><span className="font-bold">نقش درخواستی:</span> {selected.requestedRole}</p>
                <p><span className="font-bold">وضعیت تأیید:</span> {statusLabel(selected.approvalStatus)}</p>
                <p><span className="font-bold">وضعیت حساب:</span> {selected.accountStatus}</p>
                <p><span className="font-bold">تاریخ ثبت:</span> {new Date(selected.createdAt).toLocaleDateString('fa-IR')}</p>
              </div>
              {selected.profileData && Object.keys(selected.profileData).length > 0 && (
                <div className="mt-3">
                  <h3 className="font-bold mb-2">اطلاعات ثبت‌نام (سطح ۲)</h3>
                  <pre className="text-xs bg-muted p-3 rounded-lg overflow-auto">{JSON.stringify(selected.profileData, null, 2)}</pre>
                </div>
              )}
              <div className="flex gap-2 pt-3">
                <Button size="sm" onClick={() => { updateStatus(selected.id, 'approved'); setDetailOpen(false) }}>تأیید</Button>
                <Button size="sm" variant="outline" onClick={() => { updateStatus(selected.id, 'rejected'); setDetailOpen(false) }}>رد</Button>
                <Button size="sm" variant="outline" onClick={() => setDetailOpen(false)}>بستن</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
