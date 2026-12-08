'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { BarChart3, ChevronLeft, Users, Package, DoorOpen, Calendar, Car } from 'lucide-react'

interface Report { eventName: string; persons: number; guests: number; khadems: number; deposits: number; entries: number; vehicles: number }

export default function ReportsPage() {
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/reports')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setReport(data.report ?? null)
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const cards = report ? [
    { title: 'کل افراد', value: report.persons, icon: Users, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
    { title: 'مهمان‌ها', value: report.guests, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { title: 'خادم‌ها', value: report.khadems, icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { title: 'امانات', value: report.deposits, icon: Package, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { title: 'ترددها', value: report.entries, icon: DoorOpen, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { title: 'وسایل نقلیه', value: report.vehicles, icon: Car, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  ] : []

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">گزارش‌ها</h1>
      </div>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      {!loading && report && (
        <>
          <p className="text-sm text-muted-foreground">رویداد: {report.eventName}</p>
          <div className="grid grid-cols-2 gap-3">
            {cards.map((c, i) => {
              const Icon = c.icon
              return (
                <Card key={i}>
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${c.bg}`}>
                      <Icon className={`h-6 w-6 ${c.color}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-2xl font-black">{c.value}</p>
                      <p className="text-xs text-muted-foreground">{c.title}</p>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}
      {!loading && !report && !error && <p className="text-center text-sm text-muted-foreground py-6">گزارشی یافت نشد.</p>}
    </div>
  )
}