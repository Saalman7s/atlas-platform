'use client'

import { useState, useEffect, useCallback, useDeferredValue } from 'react'
import { useReauthRequest } from '@/app/reauth-provider'
import Link from 'next/link'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import { Users, ChevronLeft, Plus, Search, Trash2, Loader2, UserCheck, MessageSquare } from 'lucide-react'

interface Coach {
  id: string
  name: string
  username: string
  cohorts: string[]
  active: boolean
  recipients: string[]
}

interface AdminUser {
  id: string
  displayName: string | null
  username: string
  role: string
}

export default function CoachesPage() {
  const privilegedRequest = useReauthRequest()
  const [coaches, setCoaches] = useState<Coach[]>([])
  const [allUsers, setAllUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [editing, setEditing] = useState<Coach | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch('/api/admin/users', { signal })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'دریافت مربیان انجام نشد.')
      if (signal?.aborted) return
      const list = (data.users ?? [])
        .filter((u: any) => u.role === 'coach' || u.requestedRole === 'coach')
        .map((u: any) => ({
          id: u.id,
          name: u.displayName ?? u.username,
          username: u.username,
          cohorts: [],
          active: u.accountStatus !== 'blocked',
          recipients: Array.isArray(u.profileData?.attendanceRecipients) ? u.profileData.attendanceRecipients : [],
        }))
      setCoaches(list)
      setAllUsers((data.users ?? []).map((u: any) => ({ id: u.id, displayName: u.displayName, username: u.username, role: u.role })))
    } catch (issue) {
      if (!signal?.aborted) setError(issue instanceof Error ? issue.message : 'دریافت مربیان انجام نشد.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => { void load(controller.signal) }, 0)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [load])

  const addCoach = async () => {
    if (!newName.trim() || !newUsername.trim()) return
    const target = allUsers.find((u) => u.username === newUsername.trim())
    if (!target) { alert('کاربری با این نام کاربری یافت نشد.'); return }
    const res = await privilegedRequest('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: target.id, role: 'coach' }),
    })
    if (!res.ok) { setError((await res.json().catch(() => null))?.error || 'ثبت نقش مربی انجام نشد.'); return }
    setCoaches((c) => [...c, { id: target.id, name: target.displayName ?? target.username, username: target.username, cohorts: [], active: true, recipients: [] }])
    setNewName(''); setNewUsername(''); setShowAdd(false)
  }

  const removeCoach = async (id: string) => {
    if (!confirm('نقش مربی لغو شود؟')) return
    const response = await privilegedRequest('/api/admin/users', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, role: 'personal' }) })
    if (!response.ok) { setError((await response.json().catch(() => null))?.error || 'لغو نقش مربی انجام نشد.'); return }
    await load()
  }

  const openRecipients = (coach: Coach) => {
    setEditing(coach)
    setSelected([...coach.recipients])
  }

  const toggleRecipient = (id: string) => {
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const saveRecipients = async () => {
    if (!editing) return
    setSaving(true)
    try {
      const response = await privilegedRequest('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editing.id, attendanceRecipients: selected }),
      })
      if (!response.ok) { setError((await response.json().catch(() => null))?.error || 'ذخیرهٔ گیرندگان انجام نشد.'); return }
      setCoaches((prev) => prev.map((c) => c.id === editing.id ? { ...c, recipients: selected } : c))
      setEditing(null)
    } finally {
      setSaving(false)
    }
  }

  const filter = useDeferredValue(search)
  const filtered = coaches.filter((coach) => !filter || coach.name.includes(filter) || coach.username.includes(filter))

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/admin/users" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-xl font-black">مدیریت راهبران (مربیان)</h1>
        <UserCheck className="h-5 w-5 text-primary" />
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> افزودن راهبر
      </Button>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {showAdd && (
        <Card><CardContent className="p-4 space-y-2">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="نام" />
          <Input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="نام کاربری" />
          <div className="flex gap-2">
            <Button size="sm" onClick={addCoach} disabled={!newName.trim() || !newUsername.trim()}>افزودن</Button>
            <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>انصراف</Button>
          </div>
        </CardContent></Card>
      )}

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو..." className="pr-9" />
      </div>

      {loading && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}

      <div className="space-y-2">
        {filtered.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                {c.name.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold">{c.name}</p>
                <p className="text-xs text-muted-foreground">@{c.username} · {c.recipients.length} گیرنده</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => openRecipients(c)}>
                <MessageSquare className="h-4 w-4 ml-1" /> تعریف اشخاص
              </Button>
              <Button size="sm" variant="ghost" onClick={() => removeCoach(c.id)}>
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-md max-h-[80vh] overflow-auto">
            <CardContent className="p-4 space-y-3">
              <h2 className="font-bold">تعریف گیرندگان برای {editing.name}</h2>
              <p className="text-xs text-muted-foreground">اشخاصی که پس از ثبت حضور و غیاب پیام دریافت می‌کنند.</p>
              <div className="space-y-1 max-h-60 overflow-auto border rounded p-2">
                {allUsers.map((u) => (
                  <label key={u.id} className="flex items-center gap-2 text-sm py-1">
                    <input type="checkbox" checked={selected.includes(u.id)} onChange={() => toggleRecipient(u.id)} />
                    <span>{u.displayName ?? u.username} <span className="text-muted-foreground">@{u.username}</span></span>
                  </label>
                ))}
              </div>
              <div className="flex gap-2 justify-end">
                <Button size="sm" onClick={saveRecipients} disabled={saving}>{saving ? 'در حال ذخیره…' : 'ذخیره'}</Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(null)}>انصراف</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
