import { AiHubEvent } from '../contract';

/**
 * Maps one parsed line of `services/claude-runner`'s NDJSON stdout (the
 * `claude --output-format stream-json --verbose` protocol, card ۶/۱۴) to
 * zero or more `AiHubEvent`s — card ۷'s explicit rule: map onto the
 * EXISTING union (`contract.ts`), never invent a parallel event vocabulary.
 *
 * Pure and side-effect-free, so it is testable without a running runner —
 * built and checked against `services/claude-runner/__checks__/fake-claude.sh`'s
 * canned lines (`system`/`init`, one `assistant` text turn, one `result`).
 * A real run additionally emits `assistant` turns with `tool_use` content
 * blocks and `user` turns carrying the matching `tool_result` back — this
 * is the first adapter in the pack that ever populates `tool_event` for
 * real (the fake adapter never does).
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
    case 'user':
      return mapMessageContent(obj);
    case 'result':
      return mapResult(obj);
    default:
      // `system`/`init` (session bootstrap) and anything else this binary
      // might add later are informational only — no `AiHubEvent` carries
      // them.
      return [];
  }
}

function mapMessageContent(obj: Record<string, unknown>): AiHubEvent[] {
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
