'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Calendar, ChevronLeft, Plus, Users, MapPin, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react'

interface Event {
  id: string
  title: string
  date: string
  time: string
  location: string
  capacity: number
  registered: number
  status: 'active' | 'completed' | 'cancelled'
}

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDate, setNewDate] = useState('')
  const [newTime, setNewTime] = useState('')
  const [newLocation, setNewLocation] = useState('')
  const [newCapacity, setNewCapacity] = useState('')

  useEffect(() => {
    fetch('/api/mizban/events')
      .then((r) => r.json())
      .then((d) => setEvents(d.events ?? []))
      .finally(() => setLoading(false))
  }, [])

  const addEvent = async () => {
    if (!newTitle.trim()) return
    const res = await fetch('/api/mizban/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle, date: newDate, time: newTime, location: newLocation, capacity: newCapacity }),
    })
    const d = await res.json()
    if (d.event) {
      setEvents((e) => [{ id: d.event.id, title: newTitle.trim(), date: newDate.trim() || 'امروز', time: newTime.trim() || '00:00', location: newLocation.trim() || '-', capacity: parseInt(newCapacity) || 20, registered: 0, status: 'active' }, ...e])
    }
    setNewTitle(''); setNewDate(''); setNewTime(''); setNewLocation(''); setNewCapacity(''); setShowAdd(false)
  }

  const cancelEvent = async (id: string) => {
    await fetch('/api/mizban/events', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'cancelled' }) })
    setEvents((e) => e.map((x) => (x.id === id ? { ...x, status: 'cancelled' } : x)))
  }

  const completeEvent = async (id: string) => {
    await fetch('/api/mizban/events', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: 'completed' }) })
    setEvents((e) => e.map((x) => (x.id === id ? { ...x, status: 'completed' } : x)))
  }

  const statusLabel = (s: string) => {
    if (s === 'active') return 'فعال'
    if (s === 'completed') return 'تکمیل شده'
    return 'لغو شده'
  }

  const statusColor = (s: string) => {
    if (s === 'active') return 'bg-emerald-500/10 text-emerald-500'
    if (s === 'completed') return 'bg-blue-500/10 text-blue-500'
    return 'bg-red-500/10 text-red-500'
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
            <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="عنوان رویداد *" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <input className="rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="تاریخ" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
              <input className="rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="ساعت" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
            </div>
            <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="مکان" value={newLocation} onChange={(e) => setNewLocation(e.target.value)} />
            <input className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" placeholder="ظرفیت" type="number" value={newCapacity} onChange={(e) => setNewCapacity(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" onClick={addEvent} disabled={!newTitle.trim()}>ایجاد</Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>انصراف</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      <div className="space-y-3">
        {events.map((e) => (
          <Card key={e.id} className={e.status === 'cancelled' ? 'opacity-60' : ''}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start gap-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${e.status === 'active' ? 'bg-emerald-500/10' : e.status === 'completed' ? 'bg-blue-500/10' : 'bg-red-500/10'}`}>
                  <Calendar className={`h-6 w-6 ${e.status === 'active' ? 'text-emerald-500' : e.status === 'completed' ? 'text-blue-500' : 'text-red-500'}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold">{e.title}</h3>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(e.status)}`}>
                      {statusLabel(e.status)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {e.date}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {e.time}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {e.location}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="h-3 w-3" />
                <span>{e.registered} / {e.capacity} ثبت‌نام</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${e.status === 'active' ? 'bg-emerald-500' : 'bg-muted-foreground'}`}
                  style={{ width: `${(e.registered / e.capacity) * 100}%` }}
                />
              </div>
              {e.status === 'active' && (
                <div className="flex gap-2 pt-2 border-t border-border/50">
                  <Button size="sm" onClick={() => completeEvent(e.id)}>
                    <CheckCircle className="h-4 w-4 ml-1" /> تکمیل
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => cancelEvent(e.id)}>
                    <XCircle className="h-4 w-4 ml-1" /> لغو
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
