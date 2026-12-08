'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, ChevronLeft, Search, UserPlus } from 'lucide-react'

interface Guest {
  id: string
  name: string
  phone: string
  group: string
  status: string
}

export default function GuestsPage() {
  const [guests, setGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/guests')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setGuests(
        (data.persons ?? data.guests ?? []).map((p: any) => ({
          id: p.id,
          name: p.name ?? `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim(),
          phone: p.phone ?? p.mobile ?? '',
          group: p.groupCode ?? p.group?.code ?? 'بدون گروه',
          status: p.status ?? '',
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

  const filtered = guests.filter(
    (g) => g.name.includes(search) || g.phone.includes(search) || g.group.includes(search),
  )

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">میهمان‌ها</h1>
      </div>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      {!loading && (
        <>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm" placeholder="جستجو..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <div className="space-y-2">
            {filtered.map((g) => (
              <Card key={g.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                    {g.name.charAt(0) || '?'}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">{g.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {g.phone && `${g.phone} • `}{g.group}
                    </p>
                  </div>
                  {g.status && <span className="text-xs text-muted-foreground">{g.status}</span>}
                </CardContent>
              </Card>
            ))}
            {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">هیچ میهمانی یافت نشد.</p>}
          </div>
        </>
      )}
    </div>
  )
}