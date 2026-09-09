'use client'

import { useState } from 'react'
import {
  Card, CardContent, Badge, Button, Input, KeenIcon, SampleDataNotice, comingSoonToast,
} from '@atlas/ui'
import { sampleMessages, sampleThreads } from '@/lib/sample-data'

export function ChatPanel() {
  const [active, setActive] = useState(sampleThreads[0].id)
  const [draft, setDraft] = useState('')
  const thread = sampleThreads.find((t) => t.id === active)!

  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="space-y-1 p-3">
            {sampleThreads.map((t) => (
              <button
                key={t.id}
                onClick={() => setActive(t.id)}
                className={`flex w-full items-start gap-3 rounded-lg border p-3 text-start transition-colors ${
                  active === t.id ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-muted/50'
                }`}
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                  {t.name.charAt(0)}
                </div>
                <div className="grow overflow-hidden">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">{t.name}</p>
                    <span className="shrink-0 text-[10px] text-muted-foreground">{t.time}</span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{t.last}</p>
                </div>
                {t.unread > 0 && <Badge variant="primary" size="sm" className="shrink-0">{String(t.unread).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])}</Badge>}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="flex h-[520px] flex-col p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <p className="text-sm font-medium">{thread.name}</p>
                <p className="text-xs text-muted-foreground">{thread.role}</p>
              </div>
              <Badge variant="secondary" appearance="light" size="sm">پرونده ب-۱۰۲۴</Badge>
            </div>

            <div className="grow space-y-3 overflow-y-auto p-4">
              {sampleMessages.map((m) => (
                <div key={m.id} className={`flex ${m.from === 'me' ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                      m.from === 'me' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
                    }`}
                  >
                    <p>{m.body}</p>
                    <p className={`mt-1 text-[10px] ${m.from === 'me' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{m.time}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 border-t border-border p-3">
              <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="پیام خود را بنویسید…" />
              <Button size="sm" onClick={() => { comingSoonToast('ارسال پیام'); setDraft('') }}>
                <KeenIcon icon="send" /> ارسال
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
