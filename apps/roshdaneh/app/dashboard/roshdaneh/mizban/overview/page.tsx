'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import {
  Home,
  Users,
  Calendar,
  DoorOpen,
  Package,
  BarChart3,
  ChevronLeft,
  CheckCircle,
  Clock,
  AlertTriangle,
  Loader2,
} from 'lucide-react'

export default function OverviewPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/mizban/overview')
      .then((r) => {
        if (!r.ok) throw new Error('خطا')
        return r.json()
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const stats = data?.stats
    ? [
        { label: 'خادم‌ها', value: data.stats.khadems, icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
        { label: 'مهمان‌ها', value: data.stats.persons, icon: DoorOpen, color: 'text-amber-500', bg: 'bg-amber-500/10' },
        { label: 'امانات', value: data.stats.deposits, icon: Package, color: 'text-orange-500', bg: 'bg-orange-500/10' },
        { label: 'وسایل نقلیه', value: data.stats.vehicles, icon: BarChart3, color: 'text-blue-500', bg: 'bg-blue-500/10' },
      ]
    : []

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">داشبورد</h1>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {error && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-red-500 mb-2">{error}</p>
          </CardContent>
        </Card>
      )}

      {!loading && !error && data && (
        <>
          {/* Event info */}
          {data.event && (
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-bold">{data.event.name}</p>
                    <p className="text-xs text-muted-foreground">{data.event.status}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            {stats.map((s, i) => {
              const Icon = s.icon
              return (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl mb-2 ${s.bg}`}>
                      <Icon className={`h-5 w-5 ${s.color}`} />
                    </div>
                    <p className="text-2xl font-black">{s.value}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Quick Actions */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-bold mb-3">دسترسی سریع</h3>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'پذیرش', icon: DoorOpen, href: '/dashboard/roshdaneh/mizban/reception', color: 'text-amber-500' },
                  { label: 'امانات', icon: Package, href: '/dashboard/roshdaneh/mizban/deposits', color: 'text-orange-500' },
                  { label: 'گزارش‌ها', icon: BarChart3, href: '/dashboard/roshdaneh/mizban/reports', color: 'text-rose-500' },
                  { label: 'خادم‌ها', icon: Users, href: '/dashboard/roshdaneh/mizban/khadems', color: 'text-emerald-500' },
                ].map((a, i) => {
                  const Icon = a.icon
                  return (
                    <Link key={i} href={a.href}>
                      <div className="flex flex-col items-center gap-1 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                        <Icon className={`h-6 w-6 ${a.color}`} />
                        <span className="text-xs text-center">{a.label}</span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
