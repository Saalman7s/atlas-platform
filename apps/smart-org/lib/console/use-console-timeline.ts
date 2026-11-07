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

// ─── SMO-M36/F item 6: silent reconnect ─────────────────────────────────────
// Cause of the «قطع شد — تلاش دوباره…» / «خطای غیرمنتظره.» badges: the
// stream is *meant* to end often — `lib/console/sse.ts` closes it with
// `closed: done` at every turn end, and it sends nothing while the session
// is idle, so the nginx in front of :3090 (default `proxy_read_timeout` 60s)
// cuts idle streams too. Every one of those planned ends was painted as
// «قطع شد» until the reconnect landed. And any non-SSE reply to a reconnect —
// nginx's HTML 502/504 while the upstream is busy/restarting, which is not
// JSON and so had no `error` field — became a *terminal* `error` with the
// fixed text «خطای غیرمنتظره.»: no retry ever followed, the badge stuck.
// Now: planned ends reconnect silently; only `SILENT_RECONNECT_FAILURES`
// failed attempts in a row show `disconnected`; only replies a retry cannot
// fix (400/401/403/404, or the route's own JSON «not configured») are `error`.

/** A stream that ends empty within this long counts as a failed attempt. */
const QUICK_DEATH_MS = 5_000

/** Failed connection attempts in a row before the UI shows `disconnected`. */
export const SILENT_RECONNECT_FAILURES = 3

/** A non-SSE reply a retry cannot fix (bad params, logged out, out of scope).
 *  A 200 JSON reply is the route's «کنسول تنظیم نشده است» — also final. */
export function isDefinitiveTimelineReply(httpStatus: number): boolean {
  return httpStatus === 200 || httpStatus === 400 || httpStatus === 401 || httpStatus === 403 || httpStatus === 404
}

/** Delay before reconnect attempt: 1s after a planned end, then exponential
 *  backoff (2s, 4s, … capped at 30s) per consecutive failure. */
export function reconnectDelayMs(consecutiveFailures: number): number {
  if (consecutiveFailures <= 0) return 1_000
  return Math.min(30_000, 1_000 * 2 ** consecutiveFailures)
}

/**
 * سشن `stopped` را بدون reconnect می‌بندد؛ پایان نوبت (`done`/`max-duration`)
 * و قطع شدن جریان بی‌صدا دوباره وصل می‌شوند (SMO-M36/F).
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
    let failures = 0
    let controller: AbortController | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null

    /** `failed`: this attempt failed (counts towards the visible badge);
     *  otherwise a planned end (turn over, stream cap, idle cut) — silent. */
    function scheduleReconnect(failed: boolean) {
      if (cancelled) return
      if (failed) {
        failures += 1
        if (failures >= SILENT_RECONNECT_FAILURES) setStatus('disconnected')
      }
      reconnectTimer = setTimeout(() => void connectOnce(), reconnectDelayMs(failed ? failures : 0))
    }

    async function connectOnce() {
      controller = new AbortController()
      let res: Response
      try {
        // کارت ۶۶: instance اختیاری — بدون آن سرور defaultInstanceKey() می‌گذارد.
        const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''
        res = await fetch(
          `/api/console/sessions/${station}/${shortId}/timeline?offset=${offset}${instanceParam}`,
          { signal: controller.signal, cache: 'no-store' },
        )
      } catch {
        scheduleReconnect(true)
        return
      }
      if (cancelled) return
      const contentType = res.headers.get('content-type') ?? ''
      if (!contentType.includes('text/event-stream') || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null
        if (cancelled) return
        if (isDefinitiveTimelineReply(res.status) && data?.error) {
          setStatus('error')
          setErrorMessage(data.error)
          return
        }
        // 429 / 5xx / a proxy's HTML page — transient; retry with backoff.
        scheduleReconnect(true)
        return
      }
      // `failures` is reset only once this stream proves healthy (an event,
      // or staying open past QUICK_DEATH_MS) — not on the headers alone.
      if (failures < SILENT_RECONNECT_FAILURES) setStatus('live')
      setErrorMessage(null)
      const openedAt = Date.now()
      let received = false
      try {
        for await (const event of parseConsoleSse(res.body, controller.signal)) {
          if (cancelled) return
          // Only data proves health — `retry`/`error` are the server failing.
          if (!received && event.type !== 'retry' && event.type !== 'error') {
            received = true
            failures = 0
            setStatus('live')
          }
          if (event.type === 'line') {
            setLines((prev) => [...prev, event.line])
          } else if (event.type === 'offset') {
            offset = event.offset
          } else if (event.type === 'closed') {
            if (event.reason === 'stopped') {
              // Session truly terminated — do not reconnect.
              setStatus('closed-stopped')
              return
            }
            // 'done' or 'max-duration': between turns (or the 1-hour cap).
            // The process is alive; reconnect silently for the next turn.
            scheduleReconnect(false)
            return
          } else if (event.type === 'error') {
            // The server gave up after its own retries — a real failure.
            scheduleReconnect(true)
            return
          }
          // 'retry': the server is already retrying upstream (429/timeout)
          // inside the same stream — not shown; it ends in `error` if it lasts.
        }
        // Stream ended without `closed` — normally the proxy's idle cut
        // (silent). One that died at once and empty is a failure, or a
        // broken upstream would reconnect every second without ever showing.
        if (cancelled) return
        const healthy = received || Date.now() - openedAt >= QUICK_DEATH_MS
        if (healthy) {
          failures = 0
          setStatus('live')
        }
        scheduleReconnect(!healthy)
      } catch {
        if (!cancelled) scheduleReconnect(true)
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
