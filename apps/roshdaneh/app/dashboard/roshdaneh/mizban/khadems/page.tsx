'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, ChevronLeft, Plus, Search, CheckCircle, XCircle } from 'lucide-react'

interface Khadem {
  id: string
  name: string
  phone: string
  department: string
  present: boolean
}

export default function KhademsPage() {
  const [khadems, setKhadems] = useState<Khadem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/khadems')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setKhadems(
        (data.khadems ?? []).map((k: any) => ({
          id: k.id,
          name: k.name,
          phone: k.phone ?? '',
          department: k.department ?? 'بدون بخش',
          present: !!k.present,
        })),
      )
    } catch (e) {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const togglePresent = async (id: string, present: boolean) => {
    setKhadems((k) => k.map((x) => (x.id === id ? { ...x, present: !present } : x)))
    try {
      await fetch('/api/mizban/khadems', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, present: !present }),
      })
    } catch {}
  }

  const addKhadem = async () => {
    if (!newName.trim()) return
    setSaving(true)
    try {
      const parts = newName.trim().split(/\s+/)
      const firstName = parts[0]
      const lastName = parts.slice(1).join(' ') || parts[0]
      const res = await fetch('/api/mizban/khadems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, mobile: newPhone.trim() || null }),
      })
      if (res.ok) {
        setNewName('')
        setNewPhone('')
        setShowAdd(false)
        await load()
      }
    } catch {}
    setSaving(false)
  }

  const filtered = khadems.filter(
    (k) => k.name.includes(search) || k.phone.includes(search) || k.department.includes(search),
  )

  const presentCount = khadems.filter((k) => k.present).length

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">خادم‌ها</h1>
      </div>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      {!loading && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Card><CardContent className="p-3 text-center"><p className="text-2xl font-black text-primary">{khadems.length}</p><p className="text-xs text-muted-foreground">کل</p></CardContent></Card>
            <Card><CardContent className="p-3 text-center"><p className="text-2xl font-black text-emerald-500">{presentCount}</p><p className="text-xs text-muted-foreground">حاضر</p></CardContent></Card>
            <Card><CardContent className="p-3 text-center"><p className="text-2xl font-black text-red-500">{khadems.length - presentCount}</p><p className="text-xs text-muted-foreground">غایب</p></CardContent></Card>
          </div>

          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm" placeholder="جستجو..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
            <Plus className="h-4 w-4 ml-1" /> خادم جدید
          </Button>

          {showAdd && (
            <Card>
              <CardContent className="p-4 space-y-2">
                <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام و نام خانوادگی *" value={newName} onChange={(e) => setNewName(e.target.value)} />
                <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="شماره تماس" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={addKhadem} disabled={!newName.trim() || saving}>{saving ? 'در حال ذخیره…' : 'افزودن'}</Button>
                  <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>انصراف</Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {filtered.map((k) => (
              <Card key={k.id} className={!k.present ? 'opacity-70' : ''}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 text-sm font-bold">
                    {k.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">{k.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {k.phone && `${k.phone} • `}{k.department}
                    </p>
                  </div>
                  <button onClick={() => togglePresent(k.id, k.present)}>
                    {k.present ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full">
                        <CheckCircle className="h-3 w-3" /> حاضر
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-bold text-red-500 bg-red-500/10 px-2 py-1 rounded-full">
                        <XCircle className="h-3 w-3" /> غایب
                      </span>
                    )}
                  </button>
                </CardContent>
              </Card>
            ))}
            {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">هیچ خادمی یافت نشد.</p>}
          </div>
        </>
      )}
    </div>
  )
}