'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, Card, CardContent, CardHeader, CardTitle, KeenIcon } from '@atlas/ui'

type Msg = { role: 'user' | 'assistant'; content: string }
export type ChatMode = 'chat' | 'plan' | 'note'

/** رندر سبک markdown: تیتر، **پررنگ**، فهرست. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>,
  )
}
function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-1.5 leading-7">
      {text.split('\n').map((raw, i) => {
        const line = raw.trimEnd()
        if (!line.trim()) return <div key={i} className="h-1" />
        const h = line.match(/^#{1,4}\s+(.*)$/)
        if (h) return <div key={i} className="pt-1 font-semibold text-foreground">{inline(h[1])}</div>
        const b = line.match(/^(\s*)[*\-•]\s+(.*)$/)
        if (b)
          return (
            <div key={i} className="flex gap-2" style={{ paddingInlineStart: `${Math.min(b[1].length, 8) * 4}px` }}>
              <span className="text-primary">•</span>
              <span>{inline(b[2])}</span>
            </div>
          )
        const n = line.match(/^(\s*)(\d+)[.)]\s+(.*)$/)
        if (n)
          return (
            <div key={i} className="flex gap-2" style={{ paddingInlineStart: `${Math.min(n[1].length, 8) * 4}px` }}>
              <span className="text-primary">{n[2]}.</span>
              <span>{inline(n[3])}</span>
            </div>
          )
        return <div key={i}>{inline(line)}</div>
      })}
    </div>
  )
}

export function AiChat({
  title = 'گفت‌وگو با دستیار هوشمند',
  suggestions = [],
  defaultMode = 'chat',
  placeholder = 'پرسش حقوقی یا درخواست خود را بنویسید…',
  autoPrompt,
}: {
  title?: string
  suggestions?: { label: string; prompt: string; mode?: ChatMode }[]
  defaultMode?: ChatMode
  placeholder?: string
  autoPrompt?: { prompt: string; mode?: ChatMode }
}) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const started = useRef(false)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [msgs])

  async function send(text: string, mode: ChatMode = defaultMode) {
    const content = text.trim()
    if (!content || busy) return
    setError(null)
    const next: Msg[] = [...msgs, { role: 'user', content }]
    setMsgs([...next, { role: 'assistant', content: '' }])
    setInput('')
    setBusy(true)
    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, messages: next }),
      })
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error || 'خطا در ارتباط با دستیار')
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let acc = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        acc += dec.decode(value, { stream: true })
        setMsgs([...next, { role: 'assistant', content: acc }])
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا')
      setMsgs(next)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (autoPrompt && !started.current) {
      started.current = true
      void send(autoPrompt.prompt, autoPrompt.mode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Card className="border-primary/25">
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2">
          <KeenIcon icon="technology-2" className="text-base text-primary" />
          {title}
        </CardTitle>
        {msgs.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setMsgs([])} disabled={busy}>
            گفت‌وگوی تازه
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {msgs.length > 0 && (
          <div className="max-h-[520px] space-y-3 overflow-y-auto rounded-lg border border-border bg-muted/30 p-3">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-start' : 'flex justify-end'}>
                <div
                  className={
                    m.role === 'user'
                      ? 'max-w-[85%] whitespace-pre-wrap rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground'
                      : 'max-w-[95%] rounded-2xl border border-border bg-background px-4 py-3 text-sm'
                  }
                >
                  {m.role === 'assistant' ? (
                    m.content ? (
                      <Markdown text={m.content} />
                    ) : (
                      <span className="animate-pulse text-muted-foreground">در حال بررسی پرونده‌ها…</span>
                    )
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <Button key={s.label} variant="outline" size="sm" disabled={busy} onClick={() => send(s.prompt, s.mode)}>
                {s.label}
              </Button>
            ))}
          </div>
        )}

        {error && <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}

        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void send(input)
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void send(input)
              }
            }}
            rows={2}
            placeholder={placeholder}
            className="min-h-[52px] flex-1 resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <Button type="submit" disabled={busy || !input.trim()}>
            {busy ? '…' : 'ارسال'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
