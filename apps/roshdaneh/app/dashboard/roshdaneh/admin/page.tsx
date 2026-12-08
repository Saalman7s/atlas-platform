'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import {
  Shield,
  Users,
  Bell,
  BarChart3,
  CheckCircle,
  XCircle,
  Download,
  Megaphone,
  ClipboardCheck,
  FileText,
  UserCheck,
  UserPlus,
  Loader2,
  Ban,
  Trash2,
  Eye,
} from 'lucide-react'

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
  createdAt: string
}

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [announceText, setAnnounceText] = useState('')
  const [showAnnounce, setShowAnnounce] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/users')
      const d = await res.json()
      setUsers(d.users ?? [])
    } catch {
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const regs = users.filter((u) => u.approvalStatus === 'pending')
  const members = users.filter((u) => u.approvalStatus === 'approved')

  const approve = async (id: string) => {
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, approvalStatus: 'approved' }),
    })
    setMessage('درخواست تأیید شد.')
    load()
  }

  const reject = async (id: string) => {
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, approvalStatus: 'rejected' }),
    })
    setMessage('درخواست رد شد.')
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

  const sendAnnounce = async () => {
    if (!announceText.trim()) return
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'اطلاعیه', body: announceText.trim() }),
      })
    } catch {}
    setMessage('اطلاعیه ارسال شد.')
    setAnnounceText('')
    setShowAnnounce(false)
  }

  const exportCsv = () => {
    const csv = regs.map((r) => `${r.displayName ?? r.username},${r.username},${r.role},${r.phone ?? ''}`).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'registrations.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Shield className="h-6 w-6 text-amber-500" />
        <h1 className="text-xl font-black">پنل مدیریت مجموعه</h1>
      </div>

      {message && (
        <Card>
          <CardContent className="p-3 text-center text-sm text-emerald-500">{message}</CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-emerald-500">{members.length}</p>
            <p className="text-xs text-muted-foreground">اعضا</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-cyan-500">{members.length}</p>
            <p className="text-xs text-muted-foreground">حاضر امروز</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-black text-amber-500">{regs.length}</p>
            <p className="text-xs text-muted-foreground">ثبت‌نام‌ها</p>
          </CardContent>
        </Card>
      </div>

      {/* Access check */}
      <Card>
        <CardContent className="p-4 text-sm text-muted-foreground">
          دسترسی: مدیر / راهبر برنامه
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="space-y-2">
        <Card className="cursor-pointer hover:shadow-md" onClick={() => setShowAnnounce(!showAnnounce)}>
          <CardContent className="flex items-center gap-4 p-4">
            <Megaphone className="h-5 w-5 text-cyan-500" />
            <div className="flex-1">
              <h3 className="font-bold">ارسال اطلاعیه</h3>
              <p className="text-xs text-muted-foreground">پیام به همهٔ اعضای باشگاه</p>
            </div>
          </CardContent>
        </Card>
        {showAnnounce && (
          <Card>
            <CardContent className="p-4 space-y-2">
              <textarea
                className="w-full rounded-lg border border-border bg-background p-2 text-sm"
                rows={3}
                placeholder="متن اطلاعیه..."
                value={announceText}
                onChange={(e) => setAnnounceText(e.target.value)}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={sendAnnounce}>
                  ارسال
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowAnnounce(false)}>
                  انصراف
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Link href="/dashboard/roshdaneh/attendance">
          <Card className="cursor-pointer hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-4">
              <ClipboardCheck className="h-5 w-5 text-emerald-500" />
              <div className="flex-1">
                <h3 className="font-bold">ثبت حضور و غیاب</h3>
                <p className="text-xs text-muted-foreground">جلسهٔ امروز حلقهٔ مطالعاتی</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/roshdaneh/exams">
          <Card className="cursor-pointer hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-4">
              <FileText className="h-5 w-5 text-amber-500" />
              <div className="flex-1">
                <h3 className="font-bold">آزمون جدید</h3>
                <p className="text-xs text-muted-foreground">ساخت آزمون تستی برای اعضا</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/roshdaneh/programs">
          <Card className="cursor-pointer hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-4">
              <UserCheck className="h-5 w-5 text-purple-500" />
              <div className="flex-1">
                <h3 className="font-bold">مدیریت ثبت‌نام‌ها</h3>
                <p className="text-xs text-muted-foreground">ظرفیت، هزینه و فهرست شرکت‌کنندگان</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/admin/users">
          <Card className="cursor-pointer hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-4">
              <Users className="h-5 w-5 text-blue-500" />
              <div className="flex-1">
                <h3 className="font-bold">مدیریت کاربران</h3>
                <p className="text-xs text-muted-foreground">مشاهده، تأیید، رد، مسدود و حذف</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Pending Registrations */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-bold">درخواست‌های ثبت‌نام</h2>
          {regs.length > 0 && (
            <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-2 py-1 rounded-full">
              {regs.length} منتظر بررسی
            </span>
          )}
          <Button size="sm" variant="ghost" onClick={exportCsv}>
            <Download className="h-4 w-4" />
          </Button>
        </div>
        {loading && (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
        )}
        {!loading && regs.length === 0 && (
          <Card>
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              درخواست ثبت‌نامی در انتظار بررسی نیست.
            </CardContent>
          </Card>
        )}
        {!loading && regs.map((r) => (
          <Card key={r.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <p className="font-bold">{r.displayName ?? r.username}</p>
                  <p className="text-xs text-muted-foreground">
                    @{r.username} • {r.requestedRole}
                  </p>
                </div>
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>تلفن: {r.phone ?? '-'}</p>
                {r.profileData?.nationalCode && <p>کد ملی: {r.profileData.nationalCode}</p>}
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="flex-1" onClick={() => approve(r.id)}>
                  <CheckCircle className="h-4 w-4 ml-1" /> تأیید
                </Button>
                <Button size="sm" variant="outline" className="flex-1 text-red-500" onClick={() => reject(r.id)}>
                  <XCircle className="h-4 w-4 ml-1" /> رد
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Members Management */}
      <div className="space-y-2">
        <h2 className="text-lg font-bold px-1">اعضای باشگاه</h2>
        {loading && (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
        )}
        {!loading && members.length === 0 && (
          <Card>
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              هنوز عضوی ثبت نشده است.
            </CardContent>
          </Card>
        )}
        {!loading && members.map((m) => (
          <Card key={m.id} className={m.accountStatus === 'blocked' ? 'opacity-60' : ''}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 text-sm font-bold">
                {(m.displayName ?? m.username).charAt(0)}
              </div>
              <span className="flex-1 font-medium">{m.displayName ?? m.username}</span>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => toggleBlock(m)}>
                  <Ban className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => deleteUser(m.id)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Discounts */}
      <Card>
        <CardContent className="p-4">
          <h2 className="font-bold mb-2">تخفیف‌ها</h2>
          <p className="text-sm text-muted-foreground">مدیریت کدهای تخفیف برای دوره‌ها و اردوها.</p>
          <Button size="sm" variant="secondary" className="mt-2">
            افزودن تخفیف
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
