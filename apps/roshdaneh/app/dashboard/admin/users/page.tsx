'use client'

import { useDeferredValue, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useDebounce } from '@/hooks/use-debounce'
import { useReauthRequest } from '@/app/reauth-provider'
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
  const privilegedRequest = useReauthRequest()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const searchTerm = useDebounce(search.trim(), 250)
  const query = useQuery<{ users: AdminUser[]; viewerCanAssignAdmin: boolean }>({
    queryKey: ['admin-users', statusFilter, searchTerm],
    placeholderData: (data) => data,
    queryFn: async ({ signal }): Promise<{ users: AdminUser[]; viewerCanAssignAdmin: boolean }> => {
      const params = new URLSearchParams({ ...(statusFilter ? { status: statusFilter } : {}), ...(searchTerm ? { search: searchTerm } : {}) })
      const response = await fetch(`/api/admin/users?${params}`, { signal })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'دریافت کاربران انجام نشد.')
      return data
    },
    retry: false,
  })
  const users = useDeferredValue(query.data?.users)
  const selected = users?.find(({ id }) => id === selectedId)
  const roleOptions = query.data?.viewerCanAssignAdmin ? ['personal', 'guide', 'coach', 'admin'] : ['personal', 'guide', 'coach']
  const roleNames: Record<string, string> = { personal: 'کاربر', guide: 'راهنما', coach: 'مربی', admin: 'مدیر' }

  const change = async (id: string, data?: Record<string, string>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const response = await privilegedRequest(data ? '/api/admin/users' : `/api/admin/users?id=${encodeURIComponent(id)}`, {
        method: data ? 'PATCH' : 'DELETE', headers: { 'Content-Type': 'application/json' },
        ...(data ? { body: JSON.stringify({ id, ...data }) } : {}),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'ثبت تغییرات انجام نشد.')
      await query.refetch()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'ثبت تغییرات انجام نشد.')
    } finally { setBusy(false) }
  }
  const updateStatus = (id: string, approvalStatus: string) => change(id, { approvalStatus })
  const toggleBlock = (account: AdminUser) => change(account.id, { accountStatus: account.accountStatus === 'active' ? 'blocked' : 'active' })
  const deleteUser = (id: string) => { if (confirm('حذف شود؟')) void change(id) }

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
        <Button size="sm" onClick={() => void query.refetch()}>جستجو</Button>
      </div>

      {(error || query.error) && <p role="alert" className="text-sm text-destructive">{error || query.error?.message}</p>}
      {query.isPending && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}

      <div className="space-y-2">
        {(users ?? []).map((u) => (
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
                  <Button size="sm" variant="ghost" aria-label={`جزئیات ${u.displayName ?? u.username}`} onClick={() => setSelectedId(u.id)}><Eye className="h-4 w-4" /></Button>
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

      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedId(null)}>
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
              {!selected.isSuperuser && (selected.role !== 'admin' || query.data?.viewerCanAssignAdmin) && <label className="block text-sm">
                نقش کاربر
                <select aria-label="نقش کاربر" value={selected.role} disabled={busy} onChange={(event) => void change(selected.id, { role: event.target.value })} className="ms-2 rounded-md border bg-background p-2">
                  {roleOptions.map((role) => <option key={role} value={role}>{roleNames[role]}</option>)}
                </select>
              </label>}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <div className="flex gap-2 pt-3">
                <Button size="sm" disabled={busy} onClick={() => void updateStatus(selected.id, 'approved')}>تأیید</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void updateStatus(selected.id, 'rejected')}>رد</Button>
                <Button size="sm" variant="outline" onClick={() => setSelectedId(null)}>بستن</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
