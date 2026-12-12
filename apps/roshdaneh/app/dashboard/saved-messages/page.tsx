'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Bookmark, ChevronLeft, Trash2, MessageSquare } from 'lucide-react'

interface SavedMessage {
  id: string
  sender: string
  body: string
  date: string
}

const initialSaved: SavedMessage[] = [
  { id: '1', sender: 'علی رضایی', body: 'لینک کتاب رشد: https://example.com/growth', date: '۱۵ تیر' },
  { id: '2', sender: 'فاطمه محمدی', body: 'جلسهٔ بعدی حلقه: شنبه ساعت ۱۸', date: '۱۲ تیر' },
  { id: '3', sender: 'حسین کریمی', body: 'چالش ۳۰ روزه شروع شد!', date: '۸ تیر' },
]

export default function SavedMessagesPage() {
  const [saved, setSaved] = useState(initialSaved)

  const remove = (id: string) => {
    setSaved((s) => s.filter((x) => x.id !== id))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/messages" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">پیام‌های ذخیره‌شده</h1>
      </div>

      {saved.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            پیام ذخیره‌شده‌ای ندارید.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {saved.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Bookmark className="h-4 w-4 text-amber-500" />
                  <span className="font-bold text-sm">{m.sender}</span>
                  <span className="text-xs text-muted-foreground mr-auto">{m.date}</span>
                  <button onClick={() => remove(m.id)} className="text-muted-foreground hover:text-red-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm text-muted-foreground">{m.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
