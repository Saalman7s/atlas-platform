'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Scan, ChevronLeft, CheckCircle, XCircle, Camera } from 'lucide-react'

interface ScanRecord {
  id: string
  cardNumber: string
  name: string
  time: string
  type: 'entry' | 'exit'
}

export default function GatePage() {
  const [cardInput, setCardInput] = useState('')
  const [records, setRecords] = useState<ScanRecord[]>([])
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const [message, setMessage] = useState('')

  const handleScan = () => {
    if (!cardInput.trim()) return
    const rec: ScanRecord = {
      id: Date.now().toString(),
      cardNumber: cardInput.trim(),
      name: `کارت ${cardInput.trim()}`,
      time: new Date().toLocaleTimeString('fa-IR'),
      type: records.length % 2 === 0 ? 'entry' : 'exit',
    }
    setRecords((r) => [rec, ...r])
    setMessage(`${rec.type === 'entry' ? 'ورود' : 'خروج'} ثبت شد: ${rec.name}`)
    setCardInput('')
    setTimeout(() => setMessage(''), 3000)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">تردد</h1>
      </div>

      {message && (
        <Card>
          <CardContent className="p-3 text-center text-sm text-emerald-500">{message}</CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4 space-y-3">
          <h2 className="font-bold">اسکن / تایپ کارت</h2>
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="شماره کارت تردد"
              value={cardInput}
              onChange={(e) => setCardInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleScan()}
            />
            <Button onClick={handleScan}>
              <Scan className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">اسکن با دوربین</span>
            <button
              onClick={() => setCameraEnabled(!cameraEnabled)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${cameraEnabled ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500' : 'border-border text-muted-foreground'}`}
            >
              <Camera className="h-4 w-4 inline ml-1" />
              {cameraEnabled ? 'فعال' : 'غیرفعال'}
            </button>
          </div>
          {cameraEnabled && (
            <div className="p-8 rounded-lg bg-muted/50 text-center">
              <Camera className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">پیش‌نمایش دوربین</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h2 className="text-lg font-bold px-1">سوابق تردد</h2>
        {records.length === 0 ? (
          <Card>
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              هنوز ترددی ثبت نشده است.
            </CardContent>
          </Card>
        ) : (
          records.map((r) => (
            <Card key={r.id}>
              <CardContent className="flex items-center gap-3 p-4">
                {r.type === 'entry' ? (
                  <CheckCircle className="h-5 w-5 text-emerald-500" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-500" />
                )}
                <div className="flex-1">
                  <p className="font-bold">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    کارت: {r.cardNumber} • {r.time}
                  </p>
                </div>
                <span className={`text-xs font-bold ${r.type === 'entry' ? 'text-emerald-500' : 'text-red-500'}`}>
                  {r.type === 'entry' ? 'ورود' : 'خروج'}
                </span>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
