// lib/console/sse.ts — card ۲۸'s own path. Turns session-console's
// offset-based NDJSON snapshot endpoint (no server push — DESIGN.md §۲
// measured: "state doesn't reliably flip at ~2s granularity" and the
// timeline route is a plain tail-from-offset read) into a real
// `text/event-stream` for the browser, by polling upstream on an interval
// server-side and relaying only what changed.
//
// `parseConsoleSse` below is the client-side half, copied and adapted from
// `lib/ai/sse.ts`'s `parseSseEvents` per the card's `copy:` instruction
// (that file is a different app module — chat's gateway passthrough — and
// is never edited for this feature; the parsing shape is duplicated on
// purpose, not imported).
import { getTimeline } from './client'
import type { ConsoleInstance, ConsoleTimelineSseEvent } from './types'

// کارت ۴۰ (یافته‌ی verify ی ۲۸): از ۱۵۰۰ به ۳۰۰۰ — سنجیده شد که یک تب باز
// به‌تنهایی (این poll + فهرست سشن‌ها هر ۶ث) قبلاً ~۵۰ خواندن/دقیقه مصرف
// می‌کرد، زیر سقف سطل توکن ی session-console (۶۰/دقیقه، به‌ازای توکن —
// کارت ۲۷) ولی با حاشیه‌ی کم؛ یک ری‌لود صفحه یا یک تب دوم همان لحظه آن را
// رد می‌کرد (دیده شد: `docker`‌ی زنده، بار پیوسته ⇒ ۱۱٪ از خواندن‌های
// فهرست و ۱۹٪ از خواندن‌های تایم‌لاین ۴۲۹ گرفتند). با ۳۰۰۰ms، این یک تب
// فقط ~۳۰/دقیقه مصرف می‌کند — حاشیه‌ی دوبرابر، بی تغییر در خودِ سیاست سطل
// توکن ی سرویس (آن فایل کامیت‌شده است؛ این فایل خودش مال همین کارت است).
const POLL_INTERVAL_MS = 3000
/** A forgotten open tab must not poll session-console forever. */
const MAX_STREAM_MS = 60 * 60 * 1000
const TERMINAL_STATES = new Set(['done', 'stopped', 'failed'])
/** کارت ۴۰: چند شکست upstream پیاپی (۴۲۹/اتصال) پیش از اینکه جریان واقعاً
 * ببندد و کلاینت را به reconnect-from-scratch بفرستد — تا آن حد، فقط یک
 * نشان «قطع شد» و داده‌ی قبلی. */
const MAX_CONSECUTIVE_RETRIES = 5

function sseFrame(event: ConsoleTimelineSseEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`)
}

/**
 * Builds the `ReadableStream` body for `GET
 * /api/console/sessions/[station]/[short]/timeline`. Emits one `line`
 * event per new NDJSON row (in order), an `offset` event whenever the
 * cursor moves, and closes with exactly one `closed` event — no further
 * writes after that — once the most recent line's `state` is terminal.
 * Card's rule: a `done` session's stream closes and the client must not
 * reconnect; `max-duration` is this file's own added guard, not asked for
 * by the card, for the same "never run forever" reason.
 */
export function createTimelineSseStream(
  station: string,
  shortId: string,
  initialOffset: number,
  signal: AbortSignal,
  // کارت ۶۹ — آرگومان آخر و اختیاری: مصرف‌کننده‌ی قدیمی (نبود) همان نمونه‌ی
  // پیش‌فرض/پس‌روی‌سازگار `getTimeline`'s own را می‌گیرد، بی‌تغییر امضا.
  instance?: ConsoleInstance,
): ReadableStream<Uint8Array> {
  let offset = Math.max(0, initialOffset)
  let timer: ReturnType<typeof setTimeout> | null = null
  const startedAt = Date.now()

  return new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false
      let consecutiveFailures = 0

      const finish = (event: ConsoleTimelineSseEvent) => {
        if (closed) return
        closed = true
        if (timer) clearTimeout(timer)
        try {
          controller.enqueue(sseFrame(event))
          controller.close()
        } catch {
          // client already disconnected — nothing left to notify
        }
      }

      const onAbort = () => finish({ type: 'closed', reason: 'stopped' })
      signal.addEventListener('abort', onAbort, { once: true })

      const tick = async () => {
        if (closed) return
        if (Date.now() - startedAt > MAX_STREAM_MS) {
          finish({ type: 'closed', reason: 'max-duration' })
          return
        }
        try {
          // `instance` اختیاری است (overload جدا برای هر حالت — پایین‌تر از
          // `undefined` به یکی از دو overload ی `getTimeline` نمی‌رسد).
          const { lines, nextOffset } = instance
            ? await getTimeline(instance, station, shortId, offset)
            : await getTimeline(station, shortId, offset)
          if (closed) return
          if (consecutiveFailures > 0) {
            // بعد از یک یا چند شکست گذرا، این تیک جواب داد — همان جریان
            // ادامه دارد، فقط badge ی کلاینت باید «زنده» برگردد.
            consecutiveFailures = 0
          }
          // SMO-M33/6: emit line events BEFORE the offset event so that on
          // initial connection the client receives all historical lines first
          // and only marks `initialLoadDone` after they are all queued.
          // This prevents the typing animation from firing for every historical
          // line on the first load (the client animates only lines received
          // AFTER the offset event).
          let terminalReason: 'done' | 'stopped' | null = null
          for (const line of lines) {
            controller.enqueue(sseFrame({ type: 'line', line }))
            if (line.state && TERMINAL_STATES.has(line.state)) {
              terminalReason = line.state === 'stopped' ? 'stopped' : 'done'
            }
          }
          if (nextOffset !== offset) {
            offset = nextOffset
            controller.enqueue(sseFrame({ type: 'offset', offset }))
          }
          if (terminalReason) {
            finish({ type: 'closed', reason: terminalReason })
            return
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          consecutiveFailures += 1
          // کارت ۴۰: یک شکست گذرای upstream (۴۲۹ سطل توکن، تایم‌اوت) این
          // جریان را نمی‌بندد — فقط نشان می‌دهد و همین offset را دوباره
          // تلاش می‌کند. بعد از `MAX_CONSECUTIVE_RETRIES` پیاپی، واقعاً
          // می‌بندد (رفتار قبلی: کلاینت reconnect-from-scratch می‌کند).
          if (consecutiveFailures < MAX_CONSECUTIVE_RETRIES) {
            try {
              controller.enqueue(sseFrame({ type: 'retry', message }))
            } catch {
              // client gone — let the next tick's own enqueue discover it
            }
          } else {
            finish({ type: 'error', message })
            return
          }
        }
        if (!closed) timer = setTimeout(() => void tick(), POLL_INTERVAL_MS)
      }

      void tick()
    },
    cancel() {
      if (timer) clearTimeout(timer)
    },
  })
}

/**
 * Client-side parser, same contract as `lib/ai/sse.ts`'s `parseSseEvents`
 * (tolerant of a `data:` line split across two chunks, skips a malformed
 * frame rather than throwing), typed to this feature's own event union.
 */
export async function* parseConsoleSse(
  stream: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): AsyncGenerator<ConsoleTimelineSseEvent> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      if (signal?.aborted) break
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let newlineIndex: number
      while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
        const rawLine = buffer.slice(0, newlineIndex).trim()
        buffer = buffer.slice(newlineIndex + 1)
        if (!rawLine.startsWith('data:')) continue
        const payload = rawLine.slice('data:'.length).trim()
        if (!payload) continue
        try {
          yield JSON.parse(payload) as ConsoleTimelineSseEvent
        } catch {
          // malformed frame — skip, never crash the live tail
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}
