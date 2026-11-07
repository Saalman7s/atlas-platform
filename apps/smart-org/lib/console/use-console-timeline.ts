'use client'

// lib/console/use-console-timeline.ts — کارت ۵۳
//
// جریان timeline را به یک hook تبدیل می‌کند تا پنل کناری و هر مصرف‌کننده‌ی
// دیگری از آن بهره ببرند. منطق از session-detail.tsx خطوط ~۶۶–۱۴۰ کپی شده
// (session-detail.tsx دست‌نخورده می‌ماند — مهاجرتش کارت جداست).
import { useEffect, useState } from 'react'
import { parseConsoleSse } from './sse'
import type { ConsoleTimelineLine } from './types'

export type TimelineStatus =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'disconnected'
  | 'closed-done'
  | 'closed-stopped'
  | 'error'

export interface UseConsoleTimelineResult {
  lines: ConsoleTimelineLine[]
  status: TimelineStatus
  errorMessage: string | null
}

/**
 * سشن `done`/`stopped` را بدون reconnect می‌بندد — همان قانون session-detail.
 * `station` یا `shortId` نال ⇒ `idle` و بدون fetch.
 * `instance` اختیاری — اگر داده شد به query اضافه می‌شود (`?instance=…`). بی آن،
 * سرور `defaultInstanceKey()` را می‌گذارد (کارت ۶۶: «نمونه‌ی پیش‌فرض»).
 */
export function useConsoleTimeline(
  station: string | null | undefined,
  shortId: string | null | undefined,
  instance?: string | null,
): UseConsoleTimelineResult {
  // 🔴 بی setState همزمان در effect (`react-hooks/set-state-in-effect`):
  // حالت اولیه از ورودی می‌آید، و عوض شدن سشن یعنی mount تازه — مصرف‌کننده
  // باید با `key={station:short}` صدا بزند (`side-panel/index.tsx` چنین می‌کند).
  const [lines, setLines] = useState<ConsoleTimelineLine[]>([])
  const [status, setStatus] = useState<TimelineStatus>(station && shortId ? 'connecting' : 'idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!station || !shortId) return

    let cancelled = false
    let offset = 0
    let attempt = 0
    let controller: AbortController | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null

    function scheduleReconnect() {
      if (cancelled) return
      setStatus('disconnected')
      attempt += 1
      const delay = Math.min(30_000, 1_000 * 2 ** attempt)
      reconnectTimer = setTimeout(() => void connectOnce(), delay)
    }

    async function connectOnce() {
      controller = new AbortController()
      try {
        // کارت ۶۶: instance اختیاری — بدون آن سرور defaultInstanceKey() می‌گذارد.
        const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
        const res = await fetch(
          `/api/console/sessions/${station}/${shortId}/timeline?offset=${offset}${instanceParam}`,
          { signal: controller.signal, cache: 'no-store' },
        )
        const contentType = res.headers.get('content-type') ?? ''
        if (!contentType.includes('text/event-stream')) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null
          if (cancelled) return
          setStatus('error')
          setErrorMessage(data?.error ?? 'خطای غیرمنتظره.')
          return
        }
        if (!res.body) {
          setStatus('error')
          setErrorMessage('خطای غیرمنتظره.')
          return
        }
        setStatus('live')
        attempt = 0
        for await (const event of parseConsoleSse(res.body, controller.signal)) {
          if (cancelled) return
          if (event.type === 'line') {
            setStatus('live')
            setLines((prev) => [...prev, event.line])
          } else if (event.type === 'offset') {
            setStatus('live')
            offset = event.offset
          } else if (event.type === 'closed') {
            if (event.reason === 'stopped') {
              // Session truly terminated — do not reconnect.
              setStatus('closed-stopped')
              return
            }
            // 'done' or 'max-duration': the session is between turns (or the
            // 1-hour stream cap fired). The process is still alive and waiting
            // for input; reconnect so lines from the next turn arrive.
            setStatus('closed-done')
            scheduleReconnect()
            return
          } else if (event.type === 'retry') {
            // شکست گذرای upstream — جریان ادامه دارد، فقط نشان قطع شد.
            setStatus('disconnected')
          } else if (event.type === 'error') {
            throw new Error(event.message)
          }
        }
        if (!cancelled) scheduleReconnect()
      } catch {
        if (!cancelled) scheduleReconnect()
      }
    }

    void connectOnce()

    return () => {
      cancelled = true
      controller?.abort()
      if (reconnectTimer) clearTimeout(reconnectTimer)
    }
  }, [station, shortId, instance])

  return { lines, status, errorMessage }
}
