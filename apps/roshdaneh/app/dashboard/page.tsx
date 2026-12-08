'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button, Input } from '@atlas/ui'
import { Search, Users, Plus, ChevronLeft, Loader2 } from 'lucide-react'

interface Person {
  id: string
  name: string
  username: string
  avatar: string | null
  bio: string | null
  isMe: boolean
}

export default function DashboardHome() {
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  useEffect(() => {
    fetch('/api/home/people')
      .then((r) => r.json())
      .then((d) => setPeople(d.people ?? []))
      .finally(() => setLoading(false))
  }, [])

  const normalized = (v: string) => v.trim().toLowerCase()
  const q = normalized(query)
  const visible = people.filter((p) =>
    q === '' || normalized(p.name).includes(q) || normalized(p.username).includes(q),
  )
  const near = visible.filter((p) => p.isMe)
  const others = visible.filter((p) => !p.isMe)

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="rounded-2xl bg-gradient-to-bl from-primary to-primary/70 p-5 text-white shadow-lg">
        <h1 className="text-2xl font-black">رشد با همراهی</h1>
        <p className="text-sm opacity-90 mt-1">پیشرفت‌های قابل‌مشاهدهٔ کتاب‌خوان‌ها را دنبال کن.</p>
        <div className="mt-3 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
          {visible.length} نفر در این فهرست
        </div>
        <div className="mt-3">
          <Link href="/dashboard/record-activity">
            <Button variant="secondary" size="sm">ثبت فعالیت</Button>
          </Link>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجو در افراد قابل‌نمایش" className="pr-9" />
        {query && (
          <button onClick={() => setQuery('')} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">✕</button>
        )}
      </div>

      {loading && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>}

      {!loading && visible.length === 0 && (
        <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">
          {query ? `برای «${query}» نتیجه‌ای پیدا نشد.` : 'هنوز عضوی برای نمایش نیست.'}
          {query && <button onClick={() => setQuery('')} className="block mx-auto mt-2 text-primary">پاک کردن جست‌وجو</button>}
        </CardContent></Card>
      )}

      {near.length > 0 && (
        <>
          <div className="flex items-center gap-2 px-1">
            <div className="w-1 h-4 rounded bg-primary" />
            <h2 className="text-base font-bold">من و دنبال‌شده‌ها</h2>
          </div>
          <div className="space-y-2">
            {near.map((p) => (
              <Link key={p.id} href={`/dashboard/person/${p.id}`}>
                <Card className="hover:shadow-md">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                      {p.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{p.name}</p>
                      <p className="text-xs text-muted-foreground">@{p.username}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}

      {others.length > 0 && (
        <>
          <div className="flex items-center gap-2 px-1">
            <div className="w-1 h-4 rounded bg-primary" />
            <h2 className="text-base font-bold">دیگر کتاب‌خوان‌های فعال</h2>
          </div>
          <div className="space-y-2">
            {others.map((p) => (
              <Link key={p.id} href={`/dashboard/person/${p.id}`}>
                <Card className="hover:shadow-md">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground font-bold">
                      {p.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{p.name}</p>
                      <p className="text-xs text-muted-foreground">@{p.username}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}


      <p className="text-xs text-muted-foreground text-center pt-4">
        این فهرست از فعالیت‌های قابل‌مشاهده و پست‌های اخیر ساخته می‌شود.
      </p>
    </div>
  )
}
