'use client'

import { tabs } from '@/lib/governance/tabs'
import { useGovernanceNavigation } from '@/components/roshdaneh/governance-navigation'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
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
  deniedTabs: string[]
  createdAt: string
}

export default function AdminUsersPage() {
  const access = useGovernanceNavigation()
  const { update } = useSession()
  const scope = useQuery<{ current?: string; organizations: { id: string; name: string; slug: string }[] }>({
    queryKey: ['admin-organizations'], retry: false,
    queryFn: async () => {
      const result = await fetch('/api/admin/organizations', { cache: 'no-store' })
      if (result.status === 403) return { organizations: [] }
      if (!result.ok) throw new Error('Scope unavailable')
      return result.json()
    },
  })
  const [page, setPage] = useState(0)
  const [denied, setDenied] = useState<string[]>([])
  const [saved, setSaved] = useState(false)
  const privilegedRequest = useReauthRequest()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const searchTerm = useDebounce(search.trim(), 250)
  const query = useQuery<{ users: AdminUser[]; viewerCanAssignAdmin: boolean; hasMore: boolean; viewerId: string }>({
    queryKey: ['admin-users', statusFilter, searchTerm, page],
    gcTime: 0,
    queryFn: async ({ signal }): Promise<{ users: AdminUser[]; viewerCanAssignAdmin: boolean; hasMore: boolean; viewerId: string }> => {
      const params = new URLSearchParams({ page: String(page), ...(statusFilter ? { status: statusFilter } : {}), ...(searchTerm ? { search: searchTerm } : {}) })
      const response = await fetch(`/api/admin/users?${params}`, { signal })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'دریافت کاربران انجام نشد.')
      return data
    },
    retry: false,
  })
  const users = query.data?.users
  const selected = users?.find(({ id }) => id === selectedId)
  const roleOptions = query.data?.viewerCanAssignAdmin ? ['personal', 'guide', 'coach', 'admin'] : ['personal', 'guide', 'coach']
  const roleNames: Record<string, string> = { personal: 'کاربر', guide: 'راهنما', coach: 'مربی', admin: 'مدیر' }

  const change = async (id: string, data?: Record<string, string | string[]>) => {
    if (busy) return
    setSaved(false)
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
      setSaved(true)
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
        <h1 className="text-xl font-black">مدیریت اپ</h1>
        <Shield className="h-5 w-5 text-primary" />
      </div>

      {scope.isError && <p role="alert">فهرست مجموعه‌ها دریافت نشد.</p>}
      {!!scope.data?.organizations.length && <label className="block space-y-2">
        مجموعهٔ فعال برای احراز هویت، باشگاه و حضور و غیاب
        <select className="block w-full rounded-lg border bg-background p-3" disabled={busy}
          value={scope.data.current ?? ''} onChange={async event => {
            const organizationId = event.target.value
            setBusy(true)
            try {
              if (!await update({ organizationId })) throw new Error()
              window.location.reload()
            } catch {
              setError('تغییر مجموعه انجام نشد.')
              setBusy(false)
            }
          }}>
          <option value="" disabled>انتخاب مجموعه</option>
          {scope.data.organizations.map(org => <option key={org.id} value={org.id}>{org.name} ({org.slug})</option>)}
        </select>
      </label>}
      <nav aria-label="مدیریت مجموعه" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[
          { show: access?.registrationReview, href: '/dashboard/registration/review', title: 'درخواست‌های احراز هویت', text: 'بررسی مدرک، تأیید یا درخواست اصلاح' },
          { show: access?.organizationManagement, href: '/dashboard/roshdaneh/clubs/organization', title: 'باشگاه‌ها و اعضا', text: 'تعیین عضویت، مدیر و نقش اعضای باشگاه' },
          { show: access?.lists, href: '/dashboard/roshdaneh/attendance/lists', title: 'افراد و مجوزهای حضور و غیاب', text: 'در تنظیمات هر فهرست، افراد، ثبت‌کننده و بینندگان نتایج را انتخاب کنید.' },
          { show: access?.attendance, href: '/dashboard/roshdaneh/attendance', title: 'حضور و غیاب باشگاه', text: 'جلسات و ثبت وضعیت اعضا' },
          { show: access?.scopedRoles, href: '/dashboard/roshdaneh/governance', title: 'نقش‌ها و گزارش‌ها', text: 'مجوز مشاهده و خروجی برای هر باشگاه و بخش' },
          { show: access?.guardianManagement, href: '/dashboard/roshdaneh/attendance/children/manage', title: 'سرپرست‌ها', text: 'تعیین دسترسی به نتایج فرزندان' },
        ].filter(item => item.show).map(item =>
          <Link key={item.href} href={item.href} className="rounded-2xl border bg-card p-4 hover:border-primary">
            <strong className="block text-sm">{item.title}</strong>
            <span className="mt-1 block text-xs leading-6 text-muted-foreground">{item.text}</span>
          </Link>)}
      </nav>
      <h2 className="text-lg font-bold">کاربران ثبت‌نام‌شده</h2>
      <p className="text-sm text-muted-foreground">فهرست کاربران و محدودیت تب‌ها سراسری است. برای تغییر نقش و دسترسی تب‌ها، جزئیات کاربر را باز کنید. تأیید حساب با تأیید مدارک هویتی جداست.</p>
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} placeholder="نام، شماره همراه یا ایمیل" className="pr-9" />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0) }} className="rounded-lg border border-border bg-background px-3 py-2 text-sm">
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
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-auto break-words">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold">{u.displayName ?? u.username}</h3>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(u.approvalStatus)}`}>{statusLabel(u.approvalStatus)}</span>
                    {u.accountStatus === 'blocked' && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-500">مسدود</span>}
                    {u.isSuperuser && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-500">سوپر ادمین</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{u.phone || u.username} · {roleNames[u.role] ?? u.role}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" aria-label={`جزئیات ${u.displayName ?? u.username}`} onClick={() => { setSelectedId(u.id); setDenied(u.deniedTabs); setSaved(false); setError('') }}><Eye className="h-4 w-4" /></Button>
                  {u.approvalStatus !== 'approved' && (
                    <Button size="sm" variant="ghost" aria-label="تأیید حساب" onClick={() => updateStatus(u.id, 'approved')}><CheckCircle className="h-4 w-4 text-emerald-500" /></Button>
                  )}
                  {u.approvalStatus !== 'rejected' && (
                    <Button size="sm" variant="ghost" aria-label="رد حساب" onClick={() => updateStatus(u.id, 'rejected')}><XCircle className="h-4 w-4 text-red-500" /></Button>
                  )}
                  <Button size="sm" variant="ghost" aria-label={u.accountStatus === 'active' ? 'مسدود کردن' : 'رفع مسدودی'} onClick={() => toggleBlock(u)}><Ban className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" aria-label="حذف کاربر" onClick={() => deleteUser(u.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {users?.length === 0 && <p className="py-6 text-center">کاربری پیدا نشد.</p>}
      <div className="flex items-center justify-between">
        <Button variant="outline" disabled={!page || query.isFetching} onClick={() => setPage(page - 1)}>قبلی</Button>
        <span>صفحهٔ {(page + 1).toLocaleString('fa-IR')}</span>
        <Button variant="outline" disabled={!query.data?.hasMore || query.isFetching} onClick={() => setPage(page + 1)}>بعدی</Button>
      </div>
      {selected && (
        <div role="dialog" aria-modal="true" aria-label="جزئیات و دسترسی کاربر" className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedId(null)}>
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
              {selected.id !== query.data?.viewerId && !selected.isSuperuser && (selected.role !== 'admin' || query.data?.viewerCanAssignAdmin) && (
                <fieldset disabled={busy} className="space-y-3 rounded-xl border p-3">
                  <legend className="px-2 font-bold">دسترسی به تب‌ها</legend>
                  <p className="text-xs leading-6 text-muted-foreground">تیک هر بخش را بردارید تا برای این کاربر بسته شود. باز کردن تب، مجوز مدیریت یا مشاهدهٔ اطلاعات خصوصی نمی‌دهد. بستن رشدانه+ همهٔ زیرصفحه‌های آن را هم می‌بندد.</p>
                  <div className="grid grid-cols-2 gap-2">
                    {tabs.map(([key, label]) => <label key={key} className="flex min-h-11 items-center gap-2 rounded-lg bg-muted/50 px-2 text-sm">
                      <input type="checkbox" className="size-4 accent-primary" checked={!denied.includes(key)}
                        onChange={event => {
                          setSaved(false)
                          setDenied(event.target.checked ? denied.filter(value => value !== key) : [...denied, key])
                        }} />
                      {label}
                    </label>)}
                  </div>
                  <Button className="w-full" onClick={() => void change(selected.id, { deniedTabs: denied })}>ذخیرهٔ دسترسی تب‌ها</Button>
                </fieldset>
              )}
              {saved && <p role="status" className="text-sm text-emerald-700">تغییرات ثبت شد.</p>}
              {selected.id !== query.data?.viewerId && !selected.isSuperuser && (selected.role !== 'admin' || query.data?.viewerCanAssignAdmin) && <label className="block text-sm">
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
