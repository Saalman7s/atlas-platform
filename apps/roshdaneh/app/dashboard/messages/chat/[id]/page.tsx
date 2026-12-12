'use client'

import { useParams } from 'next/navigation'
import { Card, CardContent, Input, Button } from '@atlas/ui'
import { Send } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'

interface Msg {
  id: string
  body: string
  mine: boolean
  createdAt: string
}

export default function ChatPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const [text, setText] = useState('')
  const [messages, setMessages] = useState<Msg[]>([])
  const [otherName, setOtherName] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const load = async () => {
    try {
      const res = await fetch(`/api/messages/${id}`)
      if (!res.ok) return
      const d = await res.json()
      setMessages(d.messages ?? [])
      setOtherName(d.conversation?.other?.displayName ?? d.conversation?.other?.username ?? '')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    const content = text.trim()
    if (!content) return
    setSending(true)
    try {
      const res = await fetch(`/api/messages/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      if (res.ok) {
        setText('')
        await load()
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col p-4" dir="rtl">
      <h1 className="text-lg font-bold mb-3">گفت‌وگو {otherName ? `با ${otherName}` : ''}</h1>
      <div className="flex-1 overflow-y-auto space-y-2">
        {loading && <p className="text-sm text-muted-foreground text-center">در حال بارگذاری...</p>}
        {!loading && messages.length === 0 && (
          <Card><CardContent className="p-3"><p className="text-sm">پیامی وجود ندارد.</p></CardContent></Card>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.mine ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
              {m.body}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="flex gap-2 mt-3">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="پیام..."
          className="flex-1"
          onKeyDown={(e) => { if (e.key === 'Enter') send() }}
        />
        <Button size="icon" onClick={send} disabled={sending || !text.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}