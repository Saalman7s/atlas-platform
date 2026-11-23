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
    // 🔴 Card 21: `services/claude-runner/server.js`'s OWN synthetic line,
    // never something the real CLI emits — wraps the child's raw stderr
    // text (buffered, written once the process closes). Exists because the
    // CLI's quota/"session limit" failure (measured on redman, 1405/07/22)
    // prints ONLY on stderr, never inside a stdout `result` line — without
    // this, that text never reached this file at all, and the stream just
    // ended with no terminal line ("ended without a result event" below),
    // which is exactly card 21's first observed symptom.
    case 'claude_runner_stderr':
      return mapStderrLine(obj);
    default:
      // `system`/`init` (session bootstrap), `rate_limit_event`, and
      // anything else this binary might add later are informational only
      // — no `AiHubEvent` carries them.
      return [];
  }
}

/**
 * Card 21: the CLI's quota/session-limit text, wherever it actually ends
 * up — measured only on stderr (see `mapStderrLine` below), but checked
 * here too, inside a `result` line's own error text, in case a future CLI
 * version instead surfaces it there ("whichever actually carries it", per
 * the card). One detector, two call sites, so they can never disagree.
 *
 * Sample text (LIVE CAPTURE 1405/08/13 — account actually hit the limit
 * during a card run): "You've hit your 5-hour limit · resets 3am
 * (Asia/Tehran)". Earlier card-21 comment said "RECONSTRUCTED"; this is
 * the real thing. Matches on the quota-limit family of phrases (session /
 * usage / weekly / N-hour limit), not the bare word "limit" (which also
 * appears in ordinary rate-limit chatter and tool-use-limit notices that
 * are NOT this failure — both excluded by the word-boundary pattern).
 * Optionally pulls a 12-hour `H[:MM]am/pm` reset time out of the text,
 * normalised to a 24-hour `HH:MM` string; minutes default to `00` when
 * absent (e.g. `3am` → `03:00`). `12am` → `00:00`, `12pm` → `12:00`
 * (the `% 12` logic handles both). Persian-digit rendering and the station
 * name are the APP's job (`chatErrorMessage`), never this service's; this
 * function returns plain ASCII, or `null` for "no reset time in the text"
 * (still a quota-exhausted match, just without a time).
 *
 * Pattern covers: "session limit", "5-hour limit", "weekly limit",
 * "usage limit". Does NOT match: "rate limit", "tool use limit".
 *
 * SMO-M67: GapCode stations (`CLAUDE_RUNNER_BACKEND=gapcode`) put their own
 * limit text in the `result` line, measured against a simulated 429
 * `usage_limit_reached` (no real quota spent): "You've hit your usage
 * limit. Recharge your wallet at https://gapgpt.ir/gapcode/wallet or try
 * again at 7:15 PM." — or, for a reset on a later day, "... try again at
 * Nov 17th, 2026 5:15 PM." (the runner host's Asia/Tehran wall clock).
 * A same-day time is returned as `HH:MM` like Claude's; a dated one as an
 * ISO string with the Tehran offset, which `resolveCooldownUntil` accepts.
 */
const SESSION_LIMIT_PATTERN = /\b(?:session|usage|weekly|\d+-hour)\s+limit\b/i;
const RESET_TIME_PATTERN = /resets?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i;
const TRY_AGAIN_PATTERN =
  /try again at\s+(?:([A-Z][a-z]{2})\s+(\d{1,2})(?:st|nd|rd|th)?,\s*(\d{4})\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function to24h(hourText: string, ampm: string): number {
  let hour = Number(hourText) % 12;
  if (/pm/i.test(ampm)) hour += 12;
  return hour;
}

function detectQuotaExhaustion(text: string): { resetTime24h: string | null } | null {
  if (!SESSION_LIMIT_PATTERN.test(text)) return null;
  const tryAgain = TRY_AGAIN_PATTERN.exec(text);
  if (tryAgain) {
    const [, monthText, dayText, yearText, hourText, minuteText, ampm] = tryAgain;
    const hh = String(to24h(hourText, ampm)).padStart(2, '0');
    const mm = minuteText ?? '00';
    const month = monthText ? MONTHS.indexOf(monthText.toLowerCase()) : -1;
    if (month >= 0) {
      const mo = String(month + 1).padStart(2, '0');
      return { resetTime24h: `${yearText}-${mo}-${dayText.padStart(2, '0')}T${hh}:${mm}:00+03:30` };
    }
    return { resetTime24h: `${hh}:${mm}` };
  }
  const match = RESET_TIME_PATTERN.exec(text);
  if (!match) return { resetTime24h: null };
  const hour = to24h(match[1], match[3]);
  const minutes = match[2] ?? '00';
  return { resetTime24h: `${String(hour).padStart(2, '0')}:${minutes}` };
}

function mapStderrLine(obj: Record<string, unknown>): AiHubEvent[] {
  const text = typeof obj['text'] === 'string' ? obj['text'] : '';
  const quota = detectQuotaExhaustion(text);
  if (!quota) return []; // most stderr output is diagnostic noise, not a typed failure
  return [{ type: 'error', message: quota.resetTime24h ?? '', code: 'station_quota_exhausted' }];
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
    // Card 21, defense in depth: not measured to actually happen (the real
    // sample we have shows the CLI's quota text on stderr, never here —
    // see `mapStderrLine`), but if a future CLI version puts it inside the
    // `result` line's own error text instead, this must not be reported as
    // the generic `provider_error` either.
    const quota = detectQuotaExhaustion(message);
    if (quota) {
      return [{ type: 'error', message: quota.resetTime24h ?? '', code: 'station_quota_exhausted' }];
    }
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
