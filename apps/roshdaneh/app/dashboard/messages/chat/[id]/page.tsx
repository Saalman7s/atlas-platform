'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, BellOff, ChevronRight, Send } from 'lucide-react'
import { toJalali } from '@atlas/persian-date'
import { Button, Input, Textarea } from '@atlas/ui'
import { api, errorText, RequestError, useLive } from '@/lib/messaging/client'

type Message = { id: string; sequence: number; mine: boolean; kind: string; body: string; createdAt: string
  sender: { displayName: string | null; username: string } }
type Room = { title: string; description: string | null; peerId?: string; muted: boolean; canSend: boolean; floor: number
  kind: string; role: string; archived: boolean }
type Page = { conversation: Room; messages: Message[]; hasMore: boolean }
const roles: Record<string,string> = { OWNER: 'مالک', ADMIN: 'مدیر', MEMBER: 'عضو', FOLLOWER: 'خواننده' }
const time = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran' })

export default function ChatPage() {
  const { id } = useParams<{ id: string }>()
  return <Chat key={id} id={id} />
}

function Chat({ id }: { id: string }) {
  const base = '/api/conversations/' + encodeURIComponent(id)
  const [room, setRoom] = useState<Room>()
  const [rows, setRows] = useState<Message[]>([])
  const [more, setMore] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sendError, setSendError] = useState('')
  const [sending, setSending] = useState(false)
  const [people, setPeople] = useState<{ id: string; name: string }[]>([])
  const [mention, setMention] = useState('')
  const [busy, setBusy] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const draft = useRef('')
  const latest = useRef<Message | undefined>(undefined)
  const read = useRef('')
  const loading = useRef(false)
  const queued = useRef(false)
  const floor = useRef<number | undefined>(undefined)
  const sync = useCallback(async function recover(before?: string) {
    if (loading.current) { queued.current = true; return }
    loading.current = true
    setBusy(true)
    try {
      do {
        queued.current = false
        const after = before ? undefined : latest.current?.id
        const query = before ? '?before=' + before : after ? '?after=' + after : ''
        const page = await api<Page>(base + '/messages' + query)
        const reset = floor.current !== undefined && floor.current !== page.conversation.floor
        if (reset) {
          setRows([])
          latest.current = undefined
          read.current = ''
          setPeople([])
          setMention('')
          queued.current = true
          before = undefined
          floor.current = page.conversation.floor
          continue
        }
        floor.current = page.conversation.floor
        setRoom(page.conversation)
        setError('')
        if (!after) setMore(page.hasMore)
        const el = list.current
        const nearBottom = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 100
        if (page.messages.length) {
          const oldHeight = el?.scrollHeight ?? 0
          const older = !!before
          setRows(old => Array.from(new Map([...old, ...page.messages].map(m => [m.id, m])).values()).sort((a,b) => a.sequence - b.sequence))
          if (!older) latest.current = page.messages.at(-1)
          requestAnimationFrame(() => {
            const node = list.current
            if (!node) return
            if (older) node.scrollTop += node.scrollHeight - oldHeight
            else if (nearBottom || !after || page.messages.at(-1)?.mine) node.scrollTop = node.scrollHeight
          })
        }
        if (after && page.hasMore) queued.current = true
        before = undefined
      } while (queued.current)
    } catch (e) {
      if (e instanceof RequestError && [400,401,403,404].includes(e.status)) {
        setRows([]); setRoom(undefined); setMore(false); setPeople([]); setMention('')
        latest.current = undefined
        if (e.status === 400 && floor.current !== undefined) { floor.current = undefined; setTimeout(() => void recover(), 250) }
      }
      setError(errorText(e))
    } finally { loading.current = false; setBusy(false) }
  }, [base])
  const state = useLive(() => void sync())
  useEffect(() => {
    const start = setTimeout(() => void sync(), 0)
    return () => clearTimeout(start)
  }, [sync])
  const last = rows.at(-1)
  useEffect(() => {
    if (!last || !list.current) return
    const mark = () => {
      const el = list.current
      if (!el || document.hidden || el.scrollHeight - el.scrollTop - el.clientHeight > 60 || read.current === last.id) return
      read.current = last.id
      api(base + '/read', { messageId: last.id }).catch(() => { read.current = '' })
    }
    const el = list.current
    const timer = setTimeout(mark, 150)
    el.addEventListener('scroll', mark)
    document.addEventListener('visibilitychange', mark)
    return () => { clearTimeout(timer); el.removeEventListener('scroll', mark); document.removeEventListener('visibilitychange', mark) }
  }, [last, base, state])

  async function send() {
    if (!text.trim() || sending || !room?.canSend) return
    setSending(true)
    setSendError('')
    try {
      if (!draft.current) draft.current = crypto.randomUUID()
      await api(base + '/messages', { content: text, clientId: draft.current, mentionIds: mention ? [mention] : [] })
      setText('')
      setMention('')
      draft.current = ''
      await sync()
    } catch (e) { setSendError(errorText(e)) } finally { setSending(false) }
  }

  async function change(data: object) {
    try { await api(base, data, 'PATCH'); await sync() } catch (e) { setError(errorText(e)) }
  }

  return <main className="mx-auto flex h-[calc(100dvh-9rem)] min-h-80 max-w-3xl flex-col rounded-2xl border bg-card">
    <header className="flex items-center gap-3 border-b p-3">
      <Link href="/dashboard/messages" aria-label="بازگشت به پیام‌ها"><ChevronRight /></Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-black">{room?.peerId ? <Link href={'/dashboard/user/' + room.peerId}>{room.title}</Link> : room?.title ?? 'گفت‌وگو'}</h1>
        <p role="status" className="text-xs text-muted-foreground">{state}{room && room.kind !== 'DIRECT' && ' · ' + roles[room.role]}</p>
      </div>
      {room && <Button variant="ghost" size="icon" aria-label={room.muted ? 'فعال کردن اعلان' : 'بی‌صدا کردن'} onClick={() => change({ muted: !room.muted })}>{room.muted ? <BellOff /> : <Bell />}</Button>}
    </header>
    {room?.description && <p className="break-words p-2 text-xs">{room.description}</p>}
    {room && room.kind !== 'DIRECT' && (room.role === 'OWNER' || (room.kind === 'GROUP' && room.role === 'ADMIN')) &&
      <details className="border-b px-4 py-2 text-sm"><summary className="cursor-pointer">تنظیمات گفت‌وگو</summary>
        <form className="mt-2 grid gap-2" onSubmit={e => { e.preventDefault(); void change(Object.fromEntries(new FormData(e.currentTarget))) }}>
          <Input required aria-label="عنوان" name="title" maxLength={100} defaultValue={room.title} />
          <Input aria-label="توضیح" name="description" maxLength={500} defaultValue={room.description ?? ''} />
          <div className="flex gap-2"><Button size="sm">ذخیره</Button><Button type="button" size="sm" variant="outline" onClick={() => change({ archived: !room.archived })}>{room.archived ? 'بازگشایی' : 'بایگانی'}</Button></div>
        </form>
      </details>}
    <div ref={list} role="log" aria-label="پیام‌های گفت‌وگو" className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-muted/30 p-3 [overflow-anchor:none]">
      {more && <Button disabled={busy} variant="outline" className="mx-auto flex" onClick={() => sync(rows[0]?.id)}>پیام‌های پیشین</Button>}
      {!rows.length && !error && <p className="py-8 text-center text-sm text-muted-foreground">{room ? 'هنوز پیامی در این گفت‌وگو نیست.' : 'در حال دریافت پیام‌ها…'}</p>}
      {rows.map((m,i) => {
        const date = toJalali(m.createdAt)
        return <div key={m.id}>
          {(!i || date !== toJalali(rows[i-1].createdAt)) && <p className="my-4 text-center text-xs text-muted-foreground">{date}</p>}
          {m.kind === 'SYSTEM' ? <p className="text-center text-xs text-muted-foreground">{m.body}</p> :
            <article className={'w-fit max-w-[86%] rounded-2xl px-3 py-2 text-sm shadow-sm sm:max-w-[72%] ' + (m.mine ? 'me-auto rounded-es-sm bg-primary text-primary-foreground' : 'ms-auto rounded-ee-sm border bg-background')}>
              {!m.mine && room?.kind !== 'DIRECT' && <p className="mb-1 truncate text-xs font-bold text-primary">{m.sender.displayName || m.sender.username}</p>}
              <p dir="auto" className="whitespace-pre-wrap leading-6 [overflow-wrap:anywhere]">{m.body}</p>
              <time className="mt-1 block text-end text-[11px] opacity-80">{time.format(new Date(m.createdAt))}</time>
            </article>}
        </div>
      })}
    </div>
    {error && <div role="alert" className="p-2 text-sm">{error} <Button size="sm" variant="outline" onClick={() => sync()}>تلاش دوباره</Button></div>}
    {sendError && <p className="p-2 text-sm text-destructive" role="alert">{sendError} متن حفظ شد.</p>}
    {room?.canSend ? <form className="border-t p-2" onSubmit={e => { e.preventDefault(); void send() }}>
      {room.kind === 'GROUP' && <div className="mb-1 flex items-center gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => api<{ members: typeof people }>(base + '/members').then(r => setPeople(r.members)).catch(e => setError(errorText(e)))}>اشاره به عضو</Button>
        {people.length > 0 && <select disabled={sending} aria-label="انتخاب مخاطب اشاره" className="min-w-0 flex-1 bg-background text-sm" value={mention} onChange={e => { setMention(e.target.value); draft.current = '' }}>
          <option value="">بدون اشاره</option>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
      </div>}
      <div className="flex items-end gap-2">
        <Textarea aria-label="متن پیام" rows={1} maxLength={4000} value={text} disabled={sending} onChange={e => { draft.current = ''; setText(e.target.value) }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send() } }}
          placeholder="پیام بنویسید…" className="min-h-11 min-w-0 flex-1 resize-y rounded-xl border bg-background px-3 py-2 text-sm leading-6" />
        <Button className="size-11 rounded-xl" aria-label={sendError ? 'تلاش دوباره برای ارسال' : 'ارسال پیام'} disabled={sending || !text.trim()}><Send className="size-5 rotate-180" /></Button>
      </div>
    </form> : room && <p className="border-t p-4 text-center text-sm text-muted-foreground">{room.archived ? 'این گفت‌وگو بایگانی شده است.' : room.kind === 'DIRECT' ? 'ارسال پیام در این گفت‌وگو مجاز نیست.' : 'تنها مدیران کانال می‌توانند پیام بفرستند.'}</p>}
  </main>
}
