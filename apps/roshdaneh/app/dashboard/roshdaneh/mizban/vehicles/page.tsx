'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Car, ChevronLeft, Search } from 'lucide-react'

interface Vehicle { id: string; type: string; groupCode: string | null; plate: string; note: string | null }

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/vehicles')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setVehicles(data.vehicles ?? [])
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = vehicles.filter((v) => v.plate.includes(search) || (v.groupCode ?? '').includes(search))

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">وسایل نقلیه</h1>
      </div>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      {!loading && (
        <>
          <p className="text-sm text-muted-foreground">جست‌وجوی خودرو با پلاک برای پیدا کردن خودرو و صاحب آن</p>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm" placeholder="جستجوی پلاک، گروه..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <div className="space-y-2">
            {filtered.map((v) => (
              <Card key={v.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Car className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold">{v.plate}</p>
                    <p className="text-xs text-muted-foreground">
                      {v.type === 'CAR' ? 'خودرو' : 'موتور'} {v.groupCode ? `• گروه ${v.groupCode}` : ''} {v.note ? `• ${v.note}` : ''}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
            {filtered.length === 0 && <Card><CardContent className="p-4 text-center text-sm text-muted-foreground">خودرویی یافت نشد.</CardContent></Card>}
          </div>
        </>
      )}
    </div>
  )
}