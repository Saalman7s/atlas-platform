'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { DoorOpen, ChevronLeft, UserPlus, CheckCircle, XCircle, Search, Users } from 'lucide-react'

interface ReceptionEntry {
  id: string
  name: string
  phone: string
  group: string
  status: 'pending' | 'admitted' | 'rejected'
}

function mapStatus(s: string): 'pending' | 'admitted' | 'rejected' {
  if (s === 'ADMITTED') return 'admitted'
  if (s === 'EXITED' || s === 'REJECTED') return 'rejected'
  return 'pending'
}

export default function ReceptionPage() {
  const [entries, setEntries] = useState<ReceptionEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newGroup, setNewGroup] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/reception')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setEntries(
        (data.persons ?? []).map((p: any) => ({
          id: p.id,
          name: p.name,
          phone: '',
          group: p.groupCode ?? 'بدون گروه',
          status: mapStatus(p.status),
        })),
      )
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const admit = async (id: string) => {
    setEntries((e) => e.map((x) => (x.id === id ? { ...x, status: 'admitted' } : x)))
    try {
      await fetch('/api/mizban/reception', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'ADMITTED' }),
      })
    } catch {}
  }

  const reject = async (id: string) => {
    setEntries((e) => e.map((x) => (x.id === id ? { ...x, status: 'rejected' } : x)))
    try {
      await fetch('/api/mizban/reception', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'REJECTED' }),
      })
    } catch {}
  }

  const addEntry = () => {
    if (!newName.trim()) return
    setEntries((e) => [
      { id: Date.now().toString(), name: newName.trim(), phone: newPhone.trim(), group: newGroup.trim() || 'بدون گروه', status: 'pending' },
      ...e,
    ])
    setNewName('')
    setNewPhone('')
    setNewGroup('')
    setShowAdd(false)
  }

  const filtered = entries.filter(
    (e) => e.name.includes(search) || e.phone.includes(search) || e.group.includes(search),
  )

  const stats = {
    total: entries.length,
    pending: entries.filter((e) => e.status === 'pending').length,
    admitted: entries.filter((e) => e.status === 'admitted').length,
    rejected: entries.filter((e) => e.status === 'rejected').length,
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">پذیرش</h1>
      </div>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      {!loading && (
        <>
          <div className="grid grid-cols-4 gap-2">
            <Card><CardContent className="p-2 text-center"><p className="text-lg font-black">{stats.total}</p><p className="text-xs text-muted-foreground">کل</p></CardContent></Card>
            <Card><CardContent className="p-2 text-center"><p className="text-lg font-black text-amber-500">{stats.pending}</p><p className="text-xs text-muted-foreground">در انتظار</p></CardContent></Card>
            <Card><CardContent className="p-2 text-center"><p className="text-lg font-black text-emerald-500">{stats.admitted}</p><p className="text-xs text-muted-foreground">پذیرفته</p></CardContent></Card>
            <Card><CardContent className="p-2 text-center"><p className="text-lg font-black text-red-500">{stats.rejected}</p><p className="text-xs text-muted-foreground">رد شده</p></CardContent></Card>
          </div>

          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm" placeholder="جستجوی نام، گروه..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
            <UserPlus className="h-4 w-4 ml-1" /> پذیرش جدید
          </Button>

          {showAdd && (
            <Card>
              <CardContent className="p-4 space-y-2">
                <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام *" value={newName} onChange={(e) => setNewName(e.target.value)} />
                <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="شماره تماس" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
                <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="گروه" value={newGroup} onChange={(e) => setNewGroup(e.target.value)} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={addEntry} disabled={!newName.trim()}>ثبت</Button>
                  <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>انصراف</Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {filtered.map((e) => (
              <Card key={e.id} className={e.status === 'rejected' ? 'opacity-60' : ''}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full ${e.status === 'admitted' ? 'bg-emerald-500/10 text-emerald-500' : e.status === 'rejected' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {e.status === 'admitted' ? <CheckCircle className="h-5 w-5" /> : e.status === 'rejected' ? <XCircle className="h-5 w-5" /> : <Users className="h-5 w-5" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm">{e.name}</p>
                      <p className="text-xs text-muted-foreground">{e.group}</p>
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${e.status === 'admitted' ? 'bg-emerald-500/10 text-emerald-500' : e.status === 'rejected' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {e.status === 'admitted' ? 'پذیرفته' : e.status === 'rejected' ? 'رد شده' : 'در انتظار'}
                    </span>
                  </div>
                  {e.status === 'pending' && (
                    <div className="flex gap-2 pt-2 border-t border-border/50">
                      <Button size="sm" onClick={() => admit(e.id)}><CheckCircle className="h-4 w-4 ml-1" /> پذیرش</Button>
                      <Button size="sm" variant="outline" onClick={() => reject(e.id)}><XCircle className="h-4 w-4 ml-1" /> رد</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">هیچ موردی یافت نشد.</p>}
          </div>
        </>
      )}
    </div>
  )
}