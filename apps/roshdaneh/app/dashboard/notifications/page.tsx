'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Bell, ChevronLeft, Check, Trash2 } from 'lucide-react'

interface Notification {
  id: string
  title: string
  body: string
  time: string
  read: boolean
  type: 'info' | 'success' | 'warning'
}

const initialNotifs: Notification[] = [
  { id: '1', title: 'پیام جدید', body: 'علی رضایی به شما پیام داد', time: '۱۰ دقیقه پیش', read: false, type: 'info' },
  { id: '2', title: 'چالش جدید', body: 'چالش ۳۰ روزهٔ مطالعه شروع شد', time: '۱ ساعت پیش', read: false, type: 'success' },
  { id: '3', title: 'یادآوری', body: 'جلسهٔ حلقهٔ مطالعاتی فردا ساعت ۱۸', time: '۳ ساعت پیش', read: true, type: 'warning' },
  { id: '4', title: 'پست جدید', body: 'فاطمه محمدی پست جدیدی منتشر کرد', time: 'دیروز', read: true, type: 'info' },
]

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState(initialNotifs)

  const markRead = (id: string) => {
    setNotifs((n) => n.map((x) => (x.id === id ? { ...x, read: true } : x)))
  }

  const markAllRead = () => {
    setNotifs((n) => n.map((x) => ({ ...x, read: true })))
  }

  const remove = (id: string) => {
    setNotifs((n) => n.filter((x) => x.id !== id))
  }

  const unreadCount = notifs.filter((n) => !n.read).length

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">اعلان‌ها</h1>
        {unreadCount > 0 && (
          <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full">{unreadCount}</span>
        )}
      </div>

      <div className="flex gap-2">
        <button onClick={markAllRead} className="text-sm text-primary">
          خواندن همه
        </button>
      </div>

      <div className="space-y-2">
        {notifs.map((n) => (
          <Card key={n.id} className={!n.read ? 'border-primary/50' : ''}>
            <CardContent className="flex items-start gap-3 p-4">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  n.type === 'success' ? 'bg-emerald-500/10 text-emerald-500' : n.type === 'warning' ? 'bg-amber-500/10 text-amber-500' : 'bg-blue-500/10 text-blue-500'
                }`}
              >
                <Bell className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className={`font-bold text-sm ${!n.read ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {n.title}
                  </p>
                  {!n.read && <span className="h-2 w-2 rounded-full bg-red-500" />}
                </div>
                <p className="text-xs text-muted-foreground">{n.body}</p>
                <p className="text-xs text-muted-foreground mt-1">{n.time}</p>
              </div>
              <div className="flex gap-1">
                {!n.read && (
                  <button onClick={() => markRead(n.id)} className="p-1 text-muted-foreground hover:text-primary">
                    <Check className="h-4 w-4" />
                  </button>
                )}
                <button onClick={() => remove(n.id)} className="p-1 text-muted-foreground hover:text-red-500">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
        {notifs.length === 0 && (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              اعلانی وجود ندارد.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
