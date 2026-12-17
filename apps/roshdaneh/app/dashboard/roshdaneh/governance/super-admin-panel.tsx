'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, CardContent, Input } from '@atlas/ui'
import { control, readJson } from '../attendance/lists/list-settings'

type User = { id: string; name: string; role: string; organizationRole: string | null; assignmentCount: number; phone: string | null; email: string | null }
type Preview = { userId: string; role: string; levelTwoVerified: boolean; navigation: Record<string, boolean>; grants: Array<{ action: string; resource: string; effect: string; scope: unknown; expiresAt: string | null }> }

export default function SuperAdminPanel() {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<User>()
  const [previewId, setPreviewId] = useState<string>()
  const users = useQuery({ queryKey: ['governance-users', search], queryFn: () => fetch(`/api/governance/users?search=${encodeURIComponent(search)}`, { cache: 'no-store' }).then(readJson<{ users: User[] }>) })
  const preview = useQuery({ queryKey: ['governance-preview', previewId], enabled: Boolean(previewId), queryFn: () => fetch(`/api/governance/preview?userId=${encodeURIComponent(previewId!)}`, { cache: 'no-store' }).then(readJson<Preview>) })
  return <Card><CardContent className="space-y-4 p-4">
    <div><h2 className="font-bold">پنل راهبری سازمان</h2><p className="text-sm text-muted-foreground">انتخاب کاربر، مشاهدهٔ مجوز مؤثر و پیش‌نمایش navigation بدون ورود به حساب او.</p></div>
    <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجوی نام، تلفن یا ایمیل" aria-label="جست‌وجوی کاربران" />
    {users.isPending && <p className="text-sm text-muted-foreground">در حال دریافت کاربران…</p>}
    {users.error && <p role="alert" className="text-sm text-destructive">{users.error.message}</p>}
    <ul className="space-y-2">{users.data?.users.map((user) => <li key={user.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2 text-sm">
      <button type="button" className="text-right" onClick={() => setSelected(user)}><strong>{user.name}</strong><span className="mr-2 text-muted-foreground">{user.organizationRole ?? user.role} · {user.assignmentCount} تخصیص</span></button>
      <Button size="sm" variant="outline" onClick={() => setPreviewId(user.id)}>پیش‌نمایش</Button>
    </li>)}</ul>
    {selected && <div className="rounded border bg-muted/30 p-3 text-sm"><p className="font-medium">{selected.name}</p><p>{selected.email ?? 'ایمیل ثبت نشده'} · {selected.phone ?? 'تلفن ثبت نشده'}</p><p className="text-muted-foreground">شناسه: {selected.id}</p></div>}
    {preview.data && <div className="space-y-3 rounded border p-3 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">پیش‌نمایش {preview.data.userId}</h3><span>{preview.data.levelTwoVerified ? 'Level 2 تأییدشده' : 'Level 2 تأییدنشده'}</span></div><div className="flex flex-wrap gap-2">{Object.entries(preview.data.navigation).map(([key, enabled]) => <span key={key} className={`rounded px-2 py-1 ${enabled ? 'bg-green-100 text-green-800' : 'bg-muted text-muted-foreground'}`}>{key}: {enabled ? 'فعال' : 'غیرفعال'}</span>)}</div><details><summary className="cursor-pointer">مجوزهای مؤثر ({preview.data.grants.length})</summary><ul className="mt-2 space-y-1">{preview.data.grants.map((grant, index) => <li key={`${grant.resource}-${grant.action}-${index}`}>{grant.effect} · {grant.resource} · {grant.action}{grant.expiresAt ? ` · تا ${new Date(grant.expiresAt).toLocaleString('fa-IR')}` : ''}</li>)}</ul></details></div>}
  </CardContent></Card>
}
