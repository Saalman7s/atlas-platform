'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Scan, ChevronLeft, CheckCircle, XCircle, Camera } from 'lucide-react'

interface ScanRecord { id: string; cardNumber: string; name: string; time: string; type: 'entry' | 'exit' }

export default function GatePage() {
  const [cardInput, setCardInput] = useState('')
  const [records, setRecords] = useState<ScanRecord[]>([])
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/gate')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setRecords((data.entries ?? []).map((e: any) => ({
        id: e.id,
        cardNumber: String(e.cardNumber),
        name: e.personName ?? 'نامشخص',
        time: new Date(e.enteredAt).toLocaleTimeString('fa-IR'),
        type: e.direction === 'OUT' ? 'exit' : 'entry',
      })))
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleScan = async () => {
    if (!cardInput.trim()) return
    try {
      const res = await fetch('/api/mizban/gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardNumber: cardInput.trim(), direction: 'IN' }),
      })
      if (!res.ok) throw new Error('scan failed')
      const data = await res.json()
      const rec: ScanRecord = {
        id: data.entry?.id ?? Date.now().toString(),
        cardNumber: cardInput.trim(),
        name: data.personName ?? `کارت ${cardInput.trim()}`,
        time: new Date().toLocaleTimeString('fa-IR'),
        type: 'entry',
      }
      setRecords((r) => [rec, ...r])
      setMessage(`ورود ثبت شد: ${rec.name}`)
      setCardInput('')
      setTimeout(() => setMessage(''), 3000)
    } catch {
      setMessage('اسکن ناموفق بود')
      setTimeout(() => setMessage(''), 3000)
    }
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">تردد</h1>
      </div>

      {message && <Card><CardContent className="p-3 text-center text-sm text-emerald-500">{message}</CardContent></Card>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      <Card>
        <CardContent className="p-4 space-y-3">
          <h2 className="font-bold">اسکن / تایپ کارت</h2>
          <div className="flex gap-2">
            <input className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="شماره کارت تردد" value={cardInput} onChange={(e) => setCardInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleScan()} />
            <Button onClick={handleScan}><Scan className="h-4 w-4" /></Button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">اسکن با دوربین</span>
            <button onClick={() => setCameraEnabled(!cameraEnabled)} className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${cameraEnabled ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500' : 'border-border text-muted-foreground'}`}>
              <Camera className="h-4 w-4 inline ml-1" />{cameraEnabled ? 'فعال' : 'غیرفعال'}
            </button>
          </div>
          {cameraEnabled && <div className="p-8 rounded-lg bg-muted/50 text-center"><Camera className="h-12 w-12 mx-auto text-muted-foreground mb-2" /><p className="text-sm text-muted-foreground">پیش‌نمایش دوربین</p></div>}
        </CardContent>
      </Card>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {!loading && (
        <div className="space-y-2">
          <h2 className="text-lg font-bold px-1">سوابق تردد</h2>
          {records.length === 0 ? (
            <Card><CardContent className="p-4 text-center text-sm text-muted-foreground">هنوز ترددی ثبت نشده است.</CardContent></Card>
          ) : (
            records.map((r) => (
              <Card key={r.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  {r.type === 'entry' ? <CheckCircle className="h-5 w-5 text-emerald-500" /> : <XCircle className="h-5 w-5 text-red-500" />}
                  <div className="flex-1">
                    <p className="font-bold">{r.name}</p>
                    <p className="text-xs text-muted-foreground">کارت: {r.cardNumber} • {r.time}</p>
                  </div>
                  <span className={`text-xs font-bold ${r.type === 'entry' ? 'text-emerald-500' : 'text-red-500'}`}>{r.type === 'entry' ? 'ورود' : 'خروج'}</span>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  )
}