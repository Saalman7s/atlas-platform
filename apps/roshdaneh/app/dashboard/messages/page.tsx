'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Button, Input } from '@atlas/ui'
import { Bookmark, ChevronRight, Megaphone, MessageCircle, Search, Users, SquarePen } from 'lucide-react'
import { api, errorText, RequestError, useLive } from '@/lib/messaging/client'
import { ManageRooms } from '@/components/messaging/manage'

const tabs = [['', 'همه'], ['DIRECT', 'شخصی'], ['GROUP', 'گروه‌ها'], ['CHANNEL', 'کانال‌ها']]
type Conversation = { id: string; name: string; time: string; lastMessage: string; kind: string; unread: number; muted: boolean; archived: boolean }
type Page = { conversations: Conversation[]; nextCursor: string | null }

export default function MessagesPage() {
  const [kind, setKind] = useState('')
  const [term, setTerm] = useState('')
  const [page, setPage] = useState<Page>()
  const [error, setError] = useState('')
  const seq = useRef(0)
  const load = useCallback(async (cursor?: string) => {
    const index = ++seq.current
    try {
      const query = new URLSearchParams({ kind, ...(cursor && { cursor }) })
      const next = await api<Page>('/api/conversations?' + query)
      if (seq.current !== index) return
      setPage(old => {
        if (!old) return next
        const all = cursor ? [...old.conversations, ...next.conversations] : next.conversations
        return { ...next, conversations: Array.from(new Map(all.map(c => [c.id, c])).values()) }
      })
      setError('')
    } catch (e) {
      if (seq.current !== index) return
      if (e instanceof RequestError && [401,403].includes(e.status)) setPage(undefined)
      setError(errorText(e))
    }
  }, [kind])
  useEffect(() => {
    const start = setTimeout(() => void load(), 0)
    return () => clearTimeout(start)
  }, [load])
  const state = useLive(() => void load())
  const list = page?.conversations.filter(c => c.name?.includes(term.trim()) || c.lastMessage.includes(term.trim()))
  return <main className="mx-auto max-w-3xl space-y-4 px-3 py-5 sm:px-6">
    <header className="flex items-center gap-3">
      <Link href="/dashboard" aria-label="بازگشت"><ChevronRight /></Link>
      <div className="flex-1"><h1 className="text-xl font-black">پیام‌ها</h1>
        <p role="status" className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><span className={'size-2 rounded-full ' + (state === 'متصل' ? 'bg-primary' : 'bg-muted-foreground')} />{state}</p>
      </div>
      <Button variant="ghost" size="icon" asChild><Link aria-label="ذخیره‌شده‌ها" href="/dashboard/saved-messages"><Bookmark /></Link></Button>
      <Button size="icon" asChild><Link aria-label="پیام تازه" href="/dashboard/users/search"><SquarePen /></Link></Button>
    </header>
    <ManageRooms refresh={() => void load()} />
    <div className="relative"><Search className="absolute start-3 top-3 size-4 text-muted-foreground" />
      <Input aria-label="جست‌وجو در فهرست" className="h-10 rounded-xl ps-10" placeholder="جست‌وجو در گفت‌وگوهای نمایش‌داده‌شده" value={term} onChange={e => setTerm(e.target.value)} /></div>
    <nav aria-label="نوع گفت‌وگو" className="grid grid-cols-4 gap-1 rounded-xl bg-muted p-1">
      {tabs.map(([key, label]) => <Button variant="ghost" key={key} aria-pressed={kind === key} onClick={() => { if (key !== kind) { ++seq.current; setPage(undefined); setKind(key) } }}
        className={'min-h-11 min-w-0 rounded-lg px-1 text-sm ' + (key === kind ? 'bg-background font-bold text-primary shadow-sm' : 'text-muted-foreground')}>{label}</Button>)}
    </nav>
    {error && <p role="alert">{error} <Button variant="outline" onClick={() => load()}>تلاش دوباره</Button></p>}
    {!page && !error && <p role="status">در حال دریافت گفت‌وگوها…</p>}
    <div className="divide-y rounded-2xl border bg-card">
      {list?.map(c => {
        const Icon = c.kind === 'CHANNEL' ? Megaphone : c.kind === 'GROUP' ? Users : MessageCircle
        return <Link key={c.id} href={'/dashboard/messages/chat/' + c.id} className="flex items-center gap-3 p-3 hover:bg-muted/60">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Icon className="size-5" /></span>
          <span className="min-w-0 flex-1"><strong className="block truncate">{c.name}</strong>
            <span className="mt-1 block truncate text-sm text-muted-foreground">{c.archived ? 'بایگانی · ' : c.muted ? 'بی‌صدا · ' : ''}{c.lastMessage || 'بدون پیام'}</span></span>
          <span className="grid justify-items-end gap-1 text-xs text-muted-foreground">{c.time}
            {c.unread > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-primary-foreground">{c.unread.toLocaleString('fa-IR')}</span>}</span>
        </Link>
      })}
      {list?.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">{term ? 'نتیجه‌ای پیدا نشد.' : 'هنوز گفت‌وگویی در این بخش ندارید.'}</p>}
    </div>
    {page?.nextCursor && <Button variant="outline" onClick={() => load(page.nextCursor!)}>گفت‌وگوهای بیشتر</Button>}
  </main>
}
