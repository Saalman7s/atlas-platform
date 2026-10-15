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
import type { ConsoleTimelineSseEvent } from './types'

const POLL_INTERVAL_MS = 1500
/** A forgotten open tab must not poll session-console forever. */
const MAX_STREAM_MS = 60 * 60 * 1000
const TERMINAL_STATES = new Set(['done', 'stopped', 'failed'])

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
): ReadableStream<Uint8Array> {
  let offset = Math.max(0, initialOffset)
  let timer: ReturnType<typeof setTimeout> | null = null
  const startedAt = Date.now()

  return new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false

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
          const { lines, nextOffset } = await getTimeline(station, shortId, offset)
          if (closed) return
          if (nextOffset !== offset) {
            offset = nextOffset
            controller.enqueue(sseFrame({ type: 'offset', offset }))
          }
          let terminalReason: 'done' | 'stopped' | null = null
          for (const line of lines) {
            controller.enqueue(sseFrame({ type: 'line', line }))
            if (line.state && TERMINAL_STATES.has(line.state)) {
              terminalReason = line.state === 'stopped' ? 'stopped' : 'done'
            }
          }
          if (terminalReason) {
            finish({ type: 'closed', reason: terminalReason })
            return
          }
        } catch (error) {
          finish({ type: 'error', message: error instanceof Error ? error.message : String(error) })
          return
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
