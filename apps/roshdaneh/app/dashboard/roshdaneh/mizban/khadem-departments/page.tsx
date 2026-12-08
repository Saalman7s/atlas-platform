'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Building2, Plus, ChevronLeft } from 'lucide-react'

interface Department { id: string; name: string; supervisor: string | null; count: number; parentId: string | null }

export default function KhademDepartmentsPage() {
  const [depts, setDepts] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/khadem-departments')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setDepts(data.departments ?? [])
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const addDept = async () => {
    if (!newName.trim()) return
    try {
      await fetch('/api/mizban/khadem-departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      })
      setNewName('')
      setShowAdd(false)
      load()
    } catch {}
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">بخش‌های خادمان</h1>
      </div>

      <p className="text-sm text-muted-foreground">بخش‌ها بین دوره‌ها باقی می‌مانند و هرگز حذف نمی‌شوند.</p>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> بخش جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 flex gap-2">
            <input className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام بخش" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <Button size="sm" onClick={addDept}>افزودن</Button>
          </CardContent>
        </Card>
      )}

      {!loading && (
        <div className="space-y-2">
          {depts.map((d) => (
            <Card key={d.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-bold">{d.name}</p>
                  <p className="text-xs text-muted-foreground">{d.count} عضو {d.supervisor ? `• سرپرست: ${d.supervisor}` : ''}</p>
                </div>
              </CardContent>
            </Card>
          ))}
          {depts.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">بخشی یافت نشد.</p>}
        </div>
      )}
    </div>
  )
}