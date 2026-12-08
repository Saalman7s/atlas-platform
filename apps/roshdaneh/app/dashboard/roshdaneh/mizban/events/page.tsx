'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Calendar, Plus, ChevronLeft, Play, Square, AlertCircle } from 'lucide-react'

interface Event {
  id: string
  name: string
  startDate: string
  endDate: string
  capacity: number
  registered: number
  active: boolean
}

const initialEvents: Event[] = [
  { id: '1', name: 'اعتکاف تابستانی', startDate: '۱۵ تیر', endDate: '۱۸ تیر', capacity: 60, registered: 45, active: true },
  { id: '2', name: 'اردوی پاییزی', startDate: '۲۰ مهر', endDate: '۲۲ مهر', capacity: 40, registered: 12, active: false },
  { id: '3', name: 'کارگاه آموزشی', startDate: '۵ آبان', endDate: '۵ آبان', capacity: 30, registered: 28, active: false },
]

export default function EventsPage() {
  const [events, setEvents] = useState(initialEvents)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')

  const toggleActive = (id: string) => {
    setEvents((e) => e.map((x) => (x.id === id ? { ...x, active: !x.active } : { ...x, active: false })))
  }

  const addEvent = () => {
    if (!newName.trim()) return
    setEvents((e) => [
      ...e,
      { id: Date.now().toString(), name: newName.trim(), startDate: '—', endDate: '—', capacity: 30, registered: 0, active: false },
    ])
    setNewName('')
    setShowAdd(false)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">رویدادها</h1>
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowAdd(!showAdd)}>
        <Plus className="h-4 w-4 ml-1" /> رویداد جدید
      </Button>

      {showAdd && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="نام رویداد"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={addEvent}>
                ایجاد
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
                انصراف
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {events.map((ev) => (
          <Card key={ev.id} className={ev.active ? 'border-emerald-500/50' : ''}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{ev.name}</h3>
                {ev.active && (
                  <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full">
                    فعال
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {ev.startDate} تا {ev.endDate}
              </p>
              <p className="text-xs text-muted-foreground">
                ثبت‌نام: {ev.registered}/{ev.capacity}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant={ev.active ? 'outline' : 'primary'} onClick={() => toggleActive(ev.id)}>
                  {ev.active ? (
                    <>
                      <Square className="h-3 w-3 ml-1" /> غیرفعال
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 ml-1" /> فعال‌سازی
                    </>
                  )}
                </Button>
                <Button size="sm" variant="secondary">
                  جزئیات
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
