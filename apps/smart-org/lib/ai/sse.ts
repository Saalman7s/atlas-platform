// lib/ai/sse.ts — parses the gateway's SSE stream into typed events, for the
// app-side persistence branch only (the browser-facing branch is proxied
// byte-for-byte, untouched — see `app/api/chat/[id]/messages/route.ts`).
//
// Frame shape, confirmed against `services/ai-print-api/src/aihub/chat/
// chat.service.ts` and its card ۵ `PACK.md` note: every `data:` line IS the
// JSON `AiHubEvent` itself — there is no `event:` field, discrimination is
// by the event's own `type`. This type is a local mirror of
// `services/ai-print-api/src/aihub/adapters/contract.ts`'s `AiHubEvent` —
// that file is NOT importable from here (different package, no shared
// types package crosses the app/service boundary) and card ۹ owns no path
// under `services/`, so the shape is copied, not referenced.
export type AiHubUsage = {
  inputTokens: number
  outputTokens: number
  cachedTokens?: number
  costUsd?: number
}

export type AiHubEvent =
  | { type: 'text_delta'; text: string }
  | { type: 'tool_event'; name: string; data?: unknown }
  // `providerSessionId` (card ۷'s claude-runner `--resume`) and
  // `usageRecordId` (card ۷, `AiHubUsage`'s sibling field on `done`) are
  // additive, optional mirrors of the same fields `contract.ts` now carries
  // — absent for every route/call that doesn't produce one.
  | { type: 'usage'; usage: AiHubUsage; providerSessionId?: string }
  | { type: 'error'; message: string; code?: string }
  // `station` (card ۴۲) is the same additive mirror treatment as
  // `usageRecordId` above — the real station that answered (after any
  // pool failover), route ۱ only, absent for every other route/call.
  | { type: 'done'; usageRecordId?: string; station?: string }

/**
 * Reads an SSE byte stream and yields one parsed `AiHubEvent` per `data:`
 * line. Tolerant of a line split across two chunks (buffers until a
 * newline) and of blank keep-alive lines. A line that isn't valid JSON is
 * skipped rather than thrown — a single malformed frame must never crash
 * the persistence branch and leave a `ChatMessage` stuck `STREAMING`.
 */
export async function* parseSseEvents(
  stream: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): AsyncGenerator<AiHubEvent> {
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
          yield JSON.parse(payload) as AiHubEvent
        } catch {
          // malformed frame — skip, never crash the persistence branch
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}
