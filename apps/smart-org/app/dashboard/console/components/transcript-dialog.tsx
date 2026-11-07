'use client'

// "N پیام آخر گفتگو" — card ۲۸'s button next to the live timeline. Fetches
// on open only (never pre-loaded), source of the message-pair markup:
// `../chat/components/message-bubble.tsx` simplified to plain text (a
// transcript tail has no markdown/tool-event structure to render).
import { useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { cn } from '@/lib/utils'
import { consoleStrings } from '../strings'
import type { ConsoleTranscriptMessage } from '../types'

export interface TranscriptDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  station: string
  shortId: string
  tail?: number
  /** کارت ۶۶: اختیاری — بدون آن سرور defaultInstanceKey() می‌گذارد */
  instance?: string
}

export function TranscriptDialog({ open, onOpenChange, station, shortId, tail = 20, instance }: TranscriptDialogProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [messages, setMessages] = useState<ConsoleTranscriptMessage[]>([])

  useEffect(() => {
    if (!open) return
    let alive = true
    setLoading(true)
    setError(null)
    void (async () => {
      try {
        // کارت ۶۶: instance اختیاری — بدون آن سرور defaultInstanceKey() می‌گذارد.
        const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
        const res = await fetch(`/api/console/sessions/${station}/${shortId}/transcript?tail=${tail}${instanceParam}`, { cache: 'no-store' })
        const data = (await res.json().catch(() => null)) as { success?: boolean; messages?: ConsoleTranscriptMessage[]; error?: string } | null
        if (!alive) return
        if (!data?.success) {
          setError(data?.error ?? consoleStrings.genericError)
          setMessages([])
          return
        }
        setMessages(Array.isArray(data.messages) ? data.messages : [])
      } catch {
        if (alive) setError(consoleStrings.genericError)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [open, station, shortId, tail])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{consoleStrings.transcriptTitle}</DialogTitle>
          <DialogDescription dir="ltr" className="text-xs">
            {station}/{shortId}
          </DialogDescription>
        </DialogHeader>

        <div className="kt-scrollable-y-auto max-h-[60vh] space-y-2.5 overflow-y-auto">
          {loading && <p className="py-6 text-center text-sm text-muted-foreground">{consoleStrings.transcriptLoading}</p>}
          {!loading && error && <p className="py-6 text-center text-sm text-destructive">{error}</p>}
          {!loading && !error && messages.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">{consoleStrings.transcriptEmpty}</p>
          )}
          {!loading &&
            !error &&
            messages.map((message, index) => (
              <div
                key={index}
                dir="auto"
                className={cn(
                  'rounded-lg border px-3 py-2 text-sm',
                  message.type === 'user' ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/40',
                )}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <Badge variant={message.type === 'user' ? 'secondary' : 'outline'} appearance="light" size="sm">
                    {message.type === 'user' ? consoleStrings.userRow : 'agent'}
                  </Badge>
                  <span className="text-[0.6875rem] text-muted-foreground">{toJalaliDateTime(message.timestamp)}</span>
                </div>
                <p className="whitespace-pre-wrap break-words text-foreground">{message.text}</p>
              </div>
            ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {consoleStrings.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
