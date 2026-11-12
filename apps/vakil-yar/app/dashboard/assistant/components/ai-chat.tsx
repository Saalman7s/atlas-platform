'use client'

// گفت‌وگوی دستیار هوشمند. شکل پیام‌ها و composer از چت سازمان هوشمند
// (apps/smart-org/app/dashboard/chat/components/message-bubble.tsx و composer.tsx)
// گرفته شده است. گام بعد (VKL-M10): بردن ChatMessageFrame، Markdown و Composer
// به یک بسته‌ی core (`@atlas/chat-ui`) تا هر دو اپ از همان استفاده کنند.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Bot, Copy, LoaderCircle, Square, User } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, Button, Card, CardContent, KeenIcon, Textarea } from '@atlas/ui'
import { VoiceInput } from '@/components/voice-input'

type Proposal = {
  type: 'task' | 'session'
  title: string
  caseId: string | null
  caseLabel: string | null
  dateIso: string
  dateLabel: string
  hasTime: boolean
}
type Msg = {
  role: 'user' | 'assistant'
  content: string
  proposal?: Proposal
  status?: 'pending' | 'saving' | 'saved' | 'cancelled'
  href?: string
}
export type ChatMode = 'chat' | 'plan' | 'note'

const cn = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

// ── markdown سبک: تیتر، پررنگ، فهرست، جدول ────────────────────────────
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>
    if (p.startsWith('`') && p.endsWith('`'))
      return (
        <code key={i} className="rounded bg-muted px-1 py-0.5 text-[0.8em]">
          {p.slice(1, -1)}
        </code>
      )
    return <span key={i}>{p}</span>
  })
}
const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
const isSep = (row: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(row)

function Markdown({ text }: { text: string }) {
  const lines = text.split('\n')
  const out: ReactNode[] = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd()
    if (line.trim().startsWith('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      const head = cells(line)
      const body: string[][] = []
      i += 2
      while (i < lines.length && lines[i].trim().startsWith('|')) body.push(cells(lines[i++]))
      i--
      out.push(
        <div key={`t${i}`} className="my-2 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-xs">
            <thead className="bg-muted/60">
              <tr>{head.map((h, k) => <th key={k} className="px-3 py-2 text-start font-semibold">{inline(h)}</th>)}</tr>
            </thead>
            <tbody>
              {body.map((r, k) => (
                <tr key={k} className="border-t border-border">
                  {r.map((c, m) => <td key={m} className="px-3 py-2 align-top">{inline(c)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }
    if (!line.trim()) {
      out.push(<div key={i} className="h-1.5" />)
      continue
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push(<hr key={i} className="my-2 border-border" />)
      continue
    }
    const h = line.match(/^#{1,4}\s+(.*)$/)
    if (h) {
      out.push(<div key={i} className="pt-2 font-semibold text-foreground">{inline(h[1])}</div>)
      continue
    }
    const b = line.match(/^(\s*)[*\-•]\s+(.*)$/)
    if (b) {
      out.push(
        <div key={i} className="flex gap-2" style={{ paddingInlineStart: `${Math.min(b[1].length, 8) * 5}px` }}>
          <span className="text-primary">•</span>
          <span>{inline(b[2])}</span>
        </div>,
      )
      continue
    }
    const n = line.match(/^(\s*)(\d+)[.)]\s+(.*)$/)
    if (n) {
      out.push(
        <div key={i} className="flex gap-2" style={{ paddingInlineStart: `${Math.min(n[1].length, 8) * 5}px` }}>
          <span className="font-medium text-primary">{n[2]}.</span>
          <span>{inline(n[3])}</span>
        </div>,
      )
      continue
    }
    out.push(<div key={i}>{inline(line)}</div>)
  }
  return <div className="space-y-1 leading-7">{out}</div>
}

// ── قاب پیام (الگوی ChatMessageFrame سازمان هوشمند) ────────────────────
function ProposalCard({ msg, onSave, onCancel }: { msg: Msg; onSave: () => void; onCancel: () => void }) {
  const p = msg.proposal!
  const row = (label: string, value: ReactNode) => (
    <div className="flex gap-3">
      <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 font-semibold">
        <KeenIcon icon={p.type === 'session' ? 'courthouse' : 'calendar-add'} className="text-primary" />
        {p.type === 'session' ? 'ثبت جلسه‌ی دادگاه' : 'ثبت اقدام در تقویم'}
      </div>
      <div className="space-y-1.5 rounded-lg border border-border bg-background p-3 text-sm">
        {row('عنوان', p.title)}
        {row('تاریخ', p.dateLabel)}
        {row('پرونده', p.caseLabel ?? <span className="text-muted-foreground">بدون پرونده</span>)}
      </div>
      {msg.status === 'saved' ? (
        <div className="flex items-center gap-2 text-sm text-[var(--color-success-accent,var(--color-green-600))]">
          <KeenIcon icon="check-circle" />
          ثبت شد.
          {msg.href && (
            <a href={msg.href} className="text-primary underline">
              {p.type === 'session' ? 'دیدن پرونده' : 'دیدن در تقویم'}
            </a>
          )}
        </div>
      ) : msg.status === 'cancelled' ? (
        <div className="text-sm text-muted-foreground">لغو شد.</div>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" onClick={onSave} disabled={msg.status === 'saving'}>
            {msg.status === 'saving' ? <LoaderCircle className="size-4 animate-spin" /> : <KeenIcon icon="check" />}
            ثبت شود
          </Button>
          <Button size="sm" variant="outline" onClick={onCancel} disabled={msg.status === 'saving'}>
            انصراف
          </Button>
        </div>
      )}
    </div>
  )
}

function MessageFrame({
  msg,
  streaming,
  onSave,
  onCancel,
}: {
  msg: Msg
  streaming: boolean
  onSave?: () => void
  onCancel?: () => void
}) {
  const isUser = msg.role === 'user'
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(msg.content)
      toast.success('کپی شد')
    } catch {
      toast.error('کپی نشد')
    }
  }
  return (
    <div className={cn('flex items-start gap-3 py-3', isUser && 'flex-row-reverse')}>
      <Avatar className={isUser ? 'size-9' : 'size-8 shrink-0'}>
        <AvatarFallback className={isUser ? undefined : 'bg-primary/10'}>
          {isUser ? <User className="size-4" /> : <Bot className="size-4 text-primary" />}
        </AvatarFallback>
      </Avatar>
      <div className={cn('flex min-w-0 flex-1 flex-col gap-1', isUser && 'items-end')}>
        <div
          className={cn(
            'group relative min-w-0 rounded-2xl px-5 py-3.5 text-sm shadow-sm',
            isUser
              ? 'max-w-[85%] whitespace-pre-wrap rounded-ee-sm bg-primary text-primary-foreground'
              : 'max-w-[90%] rounded-es-sm bg-muted/50 text-foreground',
          )}
        >
          {isUser ? (
            msg.content
          ) : msg.proposal ? (
            <ProposalCard msg={msg} onSave={() => onSave?.()} onCancel={() => onCancel?.()} />
          ) : msg.content ? (
            <Markdown text={msg.content} />
          ) : (
            <span className="flex items-center gap-2 text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" />
              در حال بررسی پرونده‌ها و جلسات…
            </span>
          )}
          {streaming && !isUser && msg.content && <span className="ms-1 inline-block h-4 w-2 animate-pulse bg-current align-middle" />}
          {!isUser && !streaming && msg.content && !msg.proposal && (
            <div className="mt-3 flex items-center gap-1 border-t border-border pt-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 h-7 text-muted-foreground hover:text-foreground"
                onClick={() => void copy()}
                title="کپی پاسخ"
                aria-label="کپی پاسخ"
              >
                <Copy className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function AiChat({
  title = 'دستیار هوشمند',
  subtitle,
  suggestions = [],
  defaultMode = 'chat',
  placeholder = 'پرسش یا درخواست خود را بنویسید…',
  autoPrompt,
  toolbar,
  chatId: chatIdProp,
  onChatIdChange,
}: {
  title?: string
  subtitle?: string
  suggestions?: { label: string; prompt: string; icon?: string; mode?: ChatMode }[]
  defaultMode?: ChatMode
  placeholder?: string
  autoPrompt?: { prompt: string; mode?: ChatMode }
  /** دکمه‌های اضافه کنار ارسال (مثلاً میکروفون) */
  toolbar?: (append: (t: string) => void, busy: boolean) => ReactNode
  /** گفت‌وگوی بازشده از سایدبار دوم (VKL-M11/3، `?chat=<id>`) — نبودش یعنی گفت‌وگوی تازه؛
   * اولین پیام سروری خودش یکی می‌سازد. */
  chatId?: string | null
  /** پس از ساخت گفت‌وگوی تازه یا سوئیچ گفت‌وگو، برای همگام‌سازی URL با سایدبار. */
  onChatIdChange?: (id: string | null) => void
}) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadingChat, setLoadingChat] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const started = useRef(false)
  // چت فعال — ref تا خودِ send() بی‌نیاز از re-render همیشه آخرین مقدار را ببیند
  const chatIdRef = useRef<string | null>(chatIdProp ?? null)
  const loadedChatId = useRef<string | null>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs])

  // سوئیچ گفت‌وگو از سایدبار دوم: پیام‌های آن را بارگذاری کن. `chatIdProp` نبودن
  // (گفت‌وگوی تازه) فقط وقتی قبلاً گفت‌وگویی باز بوده پاک می‌کند، نه هر رندر.
  useEffect(() => {
    chatIdRef.current = chatIdProp ?? null
    if (!chatIdProp) {
      if (loadedChatId.current !== null) {
        loadedChatId.current = null
        setMsgs([])
      }
      return
    }
    if (loadedChatId.current === chatIdProp) return
    let cancelled = false
    setLoadingChat(true)
    fetch(`/api/assistant/chats/${chatIdProp}`)
      .then((r) => r.json())
      .then((j: { success?: boolean; messages?: { role: 'USER' | 'ASSISTANT'; content: string; proposal: Proposal | null }[] }) => {
        if (cancelled || !j.success) return
        loadedChatId.current = chatIdProp
        setMsgs(
          (j.messages ?? []).map((m) => ({
            role: m.role === 'USER' ? 'user' : 'assistant',
            content: m.content,
            proposal: m.proposal ?? undefined,
            status: m.proposal ? 'pending' : undefined,
          })),
        )
      })
      .catch(() => toast.error('بازکردن گفت‌وگو ممکن نشد'))
      .finally(() => {
        if (!cancelled) setLoadingChat(false)
      })
    return () => {
      cancelled = true
    }
  }, [chatIdProp])

  async function send(text: string, mode: ChatMode = defaultMode) {
    const content = text.trim()
    if (!content || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content }]
    setMsgs([...next, { role: 'assistant', content: '' }])
    setInput('')
    setBusy(true)
    const ctrl = new AbortController()
    abortRef.current = ctrl
    let acc = ''
    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          messages: next.map((m) => ({ role: m.role, content: m.content })),
          ...(chatIdRef.current ? { chatId: chatIdRef.current } : {}),
        }),
        signal: ctrl.signal,
      })
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error || 'خطا در ارتباط با دستیار')
      }
      if ((res.headers.get('content-type') || '').includes('application/json')) {
        const j = (await res.json()) as { kind?: string; proposal?: Proposal; chatId?: string }
        // adopt chatId returned on first (or any) reply
        if (j.chatId && j.chatId !== chatIdRef.current) {
          chatIdRef.current = j.chatId
          onChatIdChange?.(j.chatId)
        }
        if (j.kind === 'proposal' && j.proposal) {
          const p = j.proposal
          setMsgs([
            ...next,
            {
              role: 'assistant',
              content: `پیشنهاد ثبت: ${p.title}، ${p.dateLabel}${p.caseLabel ? `، پرونده ${p.caseLabel}` : ''}`,
              proposal: p,
              status: 'pending',
            },
          ])
          return
        }
      }
      // adopt chatId from stream response header
      const headerChatId = res.headers.get('X-Chat-Id')
      if (headerChatId && headerChatId !== chatIdRef.current) {
        chatIdRef.current = headerChatId
        onChatIdChange?.(headerChatId)
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        acc += dec.decode(value, { stream: true })
        setMsgs([...next, { role: 'assistant', content: acc }])
      }
    } catch (e) {
      if (ctrl.signal.aborted) {
        setMsgs(acc ? [...next, { role: 'assistant', content: acc }] : next)
      } else {
        toast.error(e instanceof Error ? e.message : 'خطا')
        setMsgs(next)
      }
    } finally {
      setBusy(false)
      abortRef.current = null
    }
  }

  useEffect(() => {
    if (autoPrompt && !started.current) {
      started.current = true
      void send(autoPrompt.prompt, autoPrompt.mode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function saveProposal(i: number) {
    const m = msgs[i]
    if (!m?.proposal) return
    setMsgs((all) => all.map((x, k) => (k === i ? { ...x, status: 'saving' } : x)))
    try {
      const res = await fetch('/api/assistant/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(m.proposal),
      })
      const j = await res.json().catch(() => null)
      if (!res.ok || !j?.success) throw new Error(j?.error || 'ثبت نشد')
      setMsgs((all) => all.map((x, k) => (k === i ? { ...x, status: 'saved', href: j.href, content: `${x.content} — ثبت شد` } : x)))
      toast.success('ثبت شد')
    } catch (e) {
      setMsgs((all) => all.map((x, k) => (k === i ? { ...x, status: 'pending' } : x)))
      toast.error(e instanceof Error ? e.message : 'ثبت نشد')
    }
  }
  const cancelProposal = (i: number) =>
    setMsgs((all) => all.map((x, k) => (k === i ? { ...x, status: 'cancelled', content: `${x.content} — لغو شد` } : x)))

  const append = (t: string) => setInput((v) => (v.trim() ? `${v.trimEnd()} ${t}` : t))
  const canSend = !busy && input.trim().length > 0

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10">
            <Bot className="size-5 text-primary" />
          </div>
          <div>
            <div className="text-sm font-semibold">{title}</div>
            {subtitle && <div className="text-xs text-muted-foreground">{subtitle}</div>}
          </div>
        </div>
        {msgs.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setMsgs([])
              chatIdRef.current = null
              loadedChatId.current = null
              onChatIdChange?.(null)
            }}
            disabled={busy}
          >
            <KeenIcon icon="plus" />
            گفت‌وگوی تازه
          </Button>
        )}
      </div>

      <CardContent className="p-0">
        <div ref={scrollRef} className="max-h-[60vh] min-h-[220px] overflow-y-auto px-5">
          {msgs.length === 0 ? (
            <div className="flex flex-col items-center gap-5 py-10 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10">
                <Bot className="size-7 text-primary" />
              </div>
              <div className="space-y-1">
                <div className="text-base font-semibold">امروز چه کمکی از دستم برمی‌آید؟</div>
                <div className="text-sm text-muted-foreground">
                  دستیار پرونده‌ها و جلسات ثبت‌شده‌ی دفتر شما را می‌بیند و بر پایه‌ی آن‌ها پاسخ می‌دهد.
                </div>
              </div>
              {suggestions.length > 0 && (
                <div className="grid w-full max-w-3xl gap-2 sm:grid-cols-2">
                  {suggestions.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => void send(s.prompt, s.mode)}
                      className="flex items-start gap-3 rounded-xl border border-border bg-background p-3 text-start transition-colors hover:border-primary/40 hover:bg-primary/[0.03]"
                    >
                      <KeenIcon icon={s.icon ?? 'message-text-2'} className="mt-0.5 text-lg text-primary" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{s.label}</div>
                        <div className="line-clamp-2 text-xs text-muted-foreground">{s.prompt}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            msgs.map((m, i) => (
              <MessageFrame
                key={i}
                msg={m}
                streaming={busy && i === msgs.length - 1}
                onSave={() => void saveProposal(i)}
                onCancel={() => cancelProposal(i)}
              />
            ))
          )}
        </div>

        <div className="border-t border-border bg-accent/30 p-3">
          {msgs.length > 0 && suggestions.length > 0 && !busy && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => void send(s.prompt, s.mode)}
                  className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground"
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-end gap-1 rounded-2xl border border-input bg-background p-1.5 shadow-xs shadow-black/5 transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30">
            {/* میکروفون سمت راست کادر (RTL ⇒ اولین فرزند)، هم‌اندازه‌ی دکمه‌ی ارسال — خواست سعید ۱۴۰۵/۰۸/۲۱ */}
            <div className="flex h-8 shrink-0 items-center">
              <VoiceInput draft={input} onChange={setInput} disabled={busy} className="size-8 shrink-0 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/90" />
            </div>
            <Textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void send(input)
                }
              }}
              placeholder={`${placeholder}  (Enter ارسال، Shift+Enter خط تازه)`}
              className="max-h-40 min-h-8 min-w-0 flex-1 resize-none overflow-y-auto rounded-none border-0 bg-transparent px-2 py-1 text-sm leading-6 shadow-none focus-visible:border-0 focus-visible:ring-0"
            />
            <div className="flex h-8 shrink-0 items-center gap-1">
              {toolbar?.(append, busy)}
              {busy ? (
                <Button
                  type="button"
                  variant="destructive"
                  mode="icon"
                  size="sm"
                  onClick={() => abortRef.current?.abort()}
                  title="توقف پاسخ"
                  aria-label="توقف پاسخ"
                  className="size-8 shrink-0 rounded-xl"
                >
                  <Square className="size-3.5! fill-current" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant={canSend ? 'primary' : 'secondary'}
                  mode="icon"
                  size="sm"
                  disabled={!canSend}
                  onClick={() => void send(input)}
                  title="ارسال"
                  aria-label="ارسال"
                  className="size-8 shrink-0 rounded-xl"
                >
                  <KeenIcon icon="paper-plane" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
