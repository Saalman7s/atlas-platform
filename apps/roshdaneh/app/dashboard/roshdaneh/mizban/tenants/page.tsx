'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Building, ChevronLeft, Users } from 'lucide-react'

interface Tenant { id: string; name: string; city: string | null; venueType: string | null; active: boolean; eventsCount: number; usersCount: number }

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/tenants')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setTenants(data.tenants ?? [])
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">مستأجرها</h1>
      </div>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      {!loading && (
        <div className="space-y-2">
          {tenants.map((t) => (
            <Card key={t.id} className={!t.active ? 'opacity-60' : ''}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <Building className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-bold">{t.name}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Users className="h-3 w-3" /> {t.usersCount} کاربر • {t.eventsCount} رویداد {t.city ? `• ${t.city}` : ''}
                  </p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${t.active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground'}`}>
                  {t.active ? 'فعال' : 'غیرفعال'}
                </span>
              </CardContent>
            </Card>
          ))}
          {tenants.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">مستأجری یافت نشد.</p>}
        </div>
      )}
    </div>
  )
}