'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Tent, ChevronLeft, Calendar, Users, CheckCircle } from 'lucide-react'

interface ItekafEvent {
  id: string
  title: string
  date: string
  location: string
  capacity: number
  registered: number
  joined: boolean
}

const events: ItekafEvent[] = [
  { id: '1', title: 'اعتکاف رمضان', date: '۲۰-۲۲ رمضان', location: 'مسجد جامع', capacity: 50, registered: 32, joined: false },
  { id: '2', title: 'اعتکاف ماه رجب', date: '۱۳-۱۵ رجب', location: 'حسینیه', capacity: 30, registered: 28, joined: true },
]

export default function ItekafPage() {
  const [items, setItems] = useState(events)

  const join = (id: string) => {
    setItems((e) => e.map((x) => (x.id === id ? { ...x, joined: true, registered: x.registered + 1 } : x)))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">اعتکاف</h1>
      </div>

      <div className="space-y-3">
        {items.map((e) => (
          <Card key={e.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10">
                  <Tent className="h-6 w-6 text-emerald-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold">{e.title}</h3>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> {e.date}
                    </span>
                    <span>{e.location}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="h-3 w-3" />
                <span>{e.registered} / {e.capacity} ثبت‌نام</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-emerald-500 h-2 rounded-full"
                  style={{ width: `${(e.registered / e.capacity) * 100}%` }}
                />
              </div>
              {e.joined ? (
                <div className="flex items-center gap-1 text-emerald-500 text-sm">
                  <CheckCircle className="h-4 w-4" /> ثبت‌نام شده
                </div>
              ) : (
                <Button size="sm" className="w-full" onClick={() => join(e.id)} disabled={e.registered >= e.capacity}>
                  ثبت‌نام
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
