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

interface Conv {
  id: string
  name: string
  lastMessage: string
  time: string
  unread: number
}

export default function DashboardHome() {
  const [people, setPeople] = useState<Person[]>([])
  const [convs, setConvs] = useState<Conv[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [testMsg, setTestMsg] = useState('')
  const [sending, setSending] = useState(false)
  const [sendStatus, setSendStatus] = useState('')

  useEffect(() => {
    fetch('/api/home/people')
      .then((r) => r.json())
      .then((d) => setPeople(d.people ?? []))
      .finally(() => setLoading(false))
    fetch('/api/messages')
      .then((r) => r.json())
      .then((d) => setConvs(d.conversations ?? []))
      .catch(() => {})
  }, [])

  const sendTest = async () => {
    const target = people.find((p) => !p.isMe)
    if (!target) { setSendStatus('گیرنده‌ای یافت نشد'); return }
    const content = testMsg.trim() || 'پیام آزمایشی از صفحهٔ خانه'
    setSending(true)
    setSendStatus('')
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toUserId: target.id, content }),
      })
      if (!res.ok) throw new Error('failed')
      setSendStatus('پیام آزمایشی ارسال شد.')
      setTestMsg('')
      const r = await fetch('/api/messages')
      const d = await r.json()
      setConvs(d.conversations ?? [])
    } catch {
      setSendStatus('خطا در ارسال پیام آزمایشی')
    } finally {
      setSending(false)
    }
  }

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

      {/* Test messenger (Flutter style) */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-500">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            </div>
            <div className="flex-1">
              <h3 className="font-bold">پیام‌رسان آزمایشی</h3>
              <p className="text-xs text-muted-foreground">گفتگوی سریع به سبک فلاتر</p>
            </div>
            <Link href="/dashboard/messages">
              <Button size="sm" variant="outline">باز کردن</Button>
            </Link>
          </div>
          {convs.length > 0 && (
            <div className="space-y-1">
              {convs.slice(0, 3).map((c) => (
                <div key={c.id} className="flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                    {c.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{c.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{c.lastMessage || '...'}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{c.time}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Input
              value={testMsg}
              onChange={(e) => setTestMsg(e.target.value)}
              placeholder="پیام آزمایشی..."
              className="flex-1"
            />
            <Button size="sm" onClick={sendTest} disabled={sending}>
              {sending ? '...' : 'ارسال'}
            </Button>
          </div>
          {sendStatus && <p className="text-xs text-emerald-500">{sendStatus}</p>}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center pt-4">
        این فهرست از فعالیت‌های قابل‌مشاهده و پست‌های اخیر ساخته می‌شود.
      </p>
    </div>
  )
}
