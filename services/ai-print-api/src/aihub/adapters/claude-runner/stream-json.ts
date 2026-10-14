import { AiHubEvent } from '../contract';

/**
 * Maps one parsed line of `services/claude-runner`'s NDJSON stdout (the
 * `claude --output-format stream-json --verbose --include-partial-messages`
 * protocol, card ۶/۱۴/۱۸) to zero or more `AiHubEvent`s — card ۷'s explicit
 * rule: map onto the EXISTING union (`contract.ts`), never invent a
 * parallel event vocabulary.
 *
 * Pure and side-effect-free, so it is testable without a running runner —
 * built and checked against `services/claude-runner/__checks__/fake-claude.sh`'s
 * canned lines (`system`/`init`, one `assistant` text turn, one `result`).
 * A real run additionally emits `assistant` turns with `tool_use` content
 * blocks and `user` turns carrying the matching `tool_result` back — this
 * is the first adapter in the pack that ever populates `tool_event` for
 * real (the fake adapter never does).
 *
 * 🔴 Card ۱۸ ("live output is the acceptance, not a nicety"): with
 * `--include-partial-messages` always on, the CLI ALSO emits `stream_event`
 * lines — the raw Anthropic Messages-API stream — as text is generated,
 * well before the whole-message `assistant` line arrives. Those map to
 * `text_delta` too (`mapStreamEvent` below); the whole-message line's own
 * text content blocks are then deliberately SKIPPED (not re-sent) so the
 * client never sees the same answer twice.
 *

 * Forward-compatible by construction: an unrecognised top-level `type` (a
 * future CLI version adding one) or an unrecognised content-block `type`
 * yields nothing rather than throwing — a stream must never crash on a
 * line it doesn't fully understand.
 */
export function mapRunnerLine(line: unknown): AiHubEvent[] {
  if (!line || typeof line !== 'object') return [];
  const obj = line as Record<string, unknown>;

  switch (obj['type']) {
    case 'assistant':
      // 🔴 Card ۱۸: `server.js` now always passes `--include-partial-
      // messages`, so every text content block in THIS line was already
      // forwarded, chunk by chunk, as one or more `text_delta`s via the
      // `stream_event`/`content_block_delta` lines that preceded it (see
      // `mapStreamEvent` below) — forwarding the SAME text again from this
      // whole-message line would double it on the client. `tool_use`
      // blocks are not pre-streamed by any `stream_event` this CLI emits
      // (only text content streams), so they are still mapped here,
      // unchanged — card's explicit rule: "tool use stays a tool_event".
      return mapMessageContent(obj, { skipTextBlocks: true });
    case 'user':
      // Tool-result echoes only (never model-generated text that could
      // have been pre-streamed) — mapped in full, same as before card ۱۸.
      return mapMessageContent(obj, { skipTextBlocks: false });
    case 'stream_event':
      return mapStreamEvent(obj);
    case 'result':
      return mapResult(obj);
    default:
      // `system`/`init` (session bootstrap), `rate_limit_event`, and
      // anything else this binary might add later are informational only
      // — no `AiHubEvent` carries them.
      return [];
  }
}

/**
 * `--include-partial-messages`'s own lines (card ۱۸) — the raw Anthropic
 * Messages-API streaming protocol, one level down inside `event`. Verified
 * against a real `claude -p ... --include-partial-messages` run (not
 * assumed from the public API docs): `message_start` /
 * `content_block_start` / `content_block_stop` / `message_delta` /
 * `message_stop` all arrive too, every one of them irrelevant here (no
 * `AiHubEvent` needs "a content block started") — only `content_block_
 * delta` with a `text_delta` sub-type carries anything this contract
 * forwards. `input_json_delta` (a streaming tool-call argument, should a
 * future CLI version ever emit one here) is deliberately NOT mapped to
 * `tool_event`: card ۷'s `tool_event` carries a COMPLETE `input`, built
 * once from the whole-message `assistant` line's `tool_use` block, and a
 * stream of partial-JSON fragments would not fit that shape — forwarding
 * it as a confusing partial `tool_event` would be worse than the
 * forward-compatible "yield nothing" every other unrecognised shape here
 * gets.
 */
function mapStreamEvent(obj: Record<string, unknown>): AiHubEvent[] {
  const event = obj['event'];
  if (!event || typeof event !== 'object') return [];
  const e = event as Record<string, unknown>;
  if (e['type'] !== 'content_block_delta') return [];
  const delta = e['delta'];
  if (!delta || typeof delta !== 'object') return [];
  const d = delta as Record<string, unknown>;
  if (d['type'] === 'text_delta' && typeof d['text'] === 'string' && d['text'].length > 0) {
    return [{ type: 'text_delta', text: d['text'] }];
  }
  return [];
}

function mapMessageContent(obj: Record<string, unknown>, opts: { skipTextBlocks: boolean }): AiHubEvent[] {
  const message = obj['message'];
  if (!message || typeof message !== 'object') return [];
  const content = (message as Record<string, unknown>)['content'];
  if (!Array.isArray(content)) return [];

  const events: AiHubEvent[] = [];
  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    const b = block as Record<string, unknown>;
    switch (b['type']) {
      case 'text':
        if (opts.skipTextBlocks) break; // already sent via stream_event partials — see caller
        if (typeof b['text'] === 'string' && b['text'].length > 0) {
          events.push({ type: 'text_delta', text: b['text'] });
        }
        break;
      case 'tool_use':
        events.push({
          type: 'tool_event',
          name: typeof b['name'] === 'string' ? b['name'] : 'tool_use',
          data: { id: b['id'], input: b['input'] },
        });
        break;
      case 'tool_result':
        events.push({
          type: 'tool_event',
          name: 'tool_result',
          data: { toolUseId: b['tool_use_id'], content: b['content'], isError: b['is_error'] === true },
        });
        break;
      default:
        // e.g. `thinking` blocks on some models — not rendered, not an error.
        break;
    }
  }
  return events;
}

interface RunnerResultUsage {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
}

/**
 * The terminal `result` line — card ۷'s single source for BOTH billing
 * (`total_cost_usd`) and `--resume` continuity (`session_id`), which is
 * exactly why `providerSessionId` rides on the `usage` event here rather
 * than waiting for `done`: both fields are already in hand, together, the
 * moment this line arrives.
 */
function mapResult(obj: Record<string, unknown>): AiHubEvent[] {
  const isError = obj['is_error'] === true;
  const sessionId = typeof obj['session_id'] === 'string' && obj['session_id'] ? obj['session_id'] : undefined;

  if (isError) {
    const message =
      typeof obj['result'] === 'string' && obj['result']
        ? obj['result']
        : `claude-runner result reported an error (subtype=${String(obj['subtype'] ?? 'unknown')})`;
    return [{ type: 'error', message, code: 'provider_error' }];
  }

  const usageField = obj['usage'] as RunnerResultUsage | undefined;
  const costUsd = typeof obj['total_cost_usd'] === 'number' ? obj['total_cost_usd'] : undefined;

  return [
    {
      type: 'usage',
      usage: {
        // Not every CLI version's `result` line carries a token-level
        // `usage` object (the card ۶ stub never does) — 0 is an honest
        // "unknown", not a fabricated count; `total_cost_usd` is the
        // number route ۱ metering actually bills on (CHAT_GATEWAY_PLAN.md
        // §۲), so its absence would be the real gap, and it is handled
        // separately (`costUsd: undefined` below) rather than defaulted.
        inputTokens: usageField?.input_tokens ?? 0,
        outputTokens: usageField?.output_tokens ?? 0,
        cachedTokens: usageField?.cache_read_input_tokens ?? 0,
        costUsd,
      },
      providerSessionId: sessionId,
    },
    { type: 'done' },
  ];
}

/** True once a terminal event has been produced — the adapter's own read
 * loop uses this to know it can stop pulling more NDJSON lines. */
export function isTerminalEvent(event: AiHubEvent): boolean {
  return event.type === 'done' || event.type === 'error';
}
