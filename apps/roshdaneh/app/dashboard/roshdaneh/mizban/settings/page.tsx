'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Settings, ChevronLeft, ToggleLeft, ToggleRight, Save } from 'lucide-react'

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [enableDeposits, setEnableDeposits] = useState(true)
  const [enableSurvey, setEnableSurvey] = useState(true)
  const [enableCameraScan, setEnableCameraScan] = useState(false)
  const [venueName, setVenueName] = useState('')
  const [maleCapacity, setMaleCapacity] = useState('')
  const [femaleCapacity, setFemaleCapacity] = useState('')
  const [saved, setSaved] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/settings')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      if (data.settings) {
        setEnableDeposits(data.settings.enableDeposits ?? true)
        setEnableSurvey(data.settings.enableSurvey ?? true)
        setEnableCameraScan(data.settings.enableCameraScan ?? false)
        setVenueName(data.settings.venueName ?? '')
        setMaleCapacity(data.settings.maleCapacity?.toString() ?? '')
        setFemaleCapacity(data.settings.femaleCapacity?.toString() ?? '')
      } else if (data.tenant) {
        setVenueName(data.tenant.name ?? '')
      }
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const save = async () => {
    try {
      await fetch('/api/mizban/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venueName: venueName || undefined,
          enableDeposits,
          enableSurvey,
          enableCameraScan,
          maleCapacity: maleCapacity ? Number(maleCapacity) : undefined,
          femaleCapacity: femaleCapacity ? Number(femaleCapacity) : undefined,
        }),
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {}
  }

  if (loading) return <div className="p-4 md:p-6" dir="rtl"><p className="text-sm text-muted-foreground">در حال بارگذاری…</p></div>

  const items: { key: string; label: string; desc: string; value: boolean; set: (b: boolean) => void }[] = [
    { key: 'deposits', label: 'امانات', desc: 'فعال‌سازی بخش امانات', value: enableDeposits, set: setEnableDeposits },
    { key: 'survey', label: 'نظرسنجی', desc: 'فعال‌سازی بخش نظرسنجی', value: enableSurvey, set: setEnableSurvey },
    { key: 'cameraScan', label: 'اسکن دوربین', desc: 'فعال‌سازی اسکن با دوربین در تردد', value: enableCameraScan, set: setEnableCameraScan },
  ]

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">تنظیمات</h1>
      </div>

      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      <Card>
        <CardContent className="p-4 space-y-2">
          <h3 className="font-bold">اطلاعات سامانه</h3>
          <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="نام مکان" value={venueName} onChange={(e) => setVenueName(e.target.value)} />
          <div className="grid grid-cols-2 gap-2">
            <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="ظرفیت مردان" value={maleCapacity} onChange={(e) => setMaleCapacity(e.target.value)} />
            <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="ظرفیت زنان" value={femaleCapacity} onChange={(e) => setFemaleCapacity(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {items.map((s) => (
          <Card key={s.key}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex-1">
                <p className="font-bold text-sm">{s.label}</p>
                <p className="text-xs text-muted-foreground">{s.desc}</p>
              </div>
              <button onClick={() => { s.set(!s.value); setSaved(false) }}>
                {s.value ? <ToggleRight className="h-7 w-7 text-emerald-500" /> : <ToggleLeft className="h-7 w-7 text-muted-foreground" />}
              </button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Button className="w-full" onClick={save}>
        <Save className="h-4 w-4 ml-1" /> ذخیرهٔ تنظیمات
      </Button>

      {saved && <div className="text-center text-sm text-emerald-500">تنظیمات ذخیره شد.</div>}
    </div>
  )
}