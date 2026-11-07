import { AiHubAdapter, AiHubEvent, AiHubGenerateRequest } from '../adapters/contract';

/** Rough, tokenizer-free fallback estimate — same ~4 chars/token ratio
 * `chat.service.ts`'s own (private, unexported) `estimateTokens` uses;
 * duplicated here deliberately rather than exported from that file, which
 * this card leaves otherwise untouched for every path it doesn't change
 * (routes ۲/۳, and an explicitly-named route-۱ station). */
function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export interface AdapterStreamOutcome {
  text: string;
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  nominalCostUsd?: number;
  providerSessionId?: string;
  usageSeenFromAdapter: boolean;
  aborted: boolean;
  /** Set for ANY error event (aborted or not) — `errorCode === 'aborted'`
   * is how a caller tells a client-initiated abort apart from a genuine
   * failure, same distinction `chat.service.ts`'s own accumulator makes. */
  errorCode: string | null;
  errorMessage: string | null;
}

/**
 * One station attempt's worth of `adapter.stream()` consumption — the same
 * shape of work `chat.service.ts`'s `consumeStream` already does for every
 * route that card ۳۵ does NOT change (routes ۲/۳, and an explicitly-named
 * route-۱ station — see that file's doc comment for why those stay on the
 * original method untouched), extracted here so the station POOL's retry
 * path — `chat.service.ts`'s pooled SSE attempts AND `generate.service.ts`'s
 * non-streaming owner-route call (moved off `adapter.generate()` by this
 * card specifically so a `station_quota_exhausted` error's `code` survives
 * to the caller — `ClaudeRunnerAdapter.generate()` discards it, see that
 * class's `generate()` method) — share ONE loop instead of two
 * near-identical copies.
 *
 * Deliberately does NOT decide retry-vs-finalize, and does NOT write any
 * `UsageRecord` — that is each caller's own station-pool/billing context.
 * `forwardEvent`, when given, is called for every event EXCEPT a
 * `station_quota_exhausted` error — 🔴 card ۳۵'s explicit rule: the user
 * must see no error while a silent pool retry is still possible. The
 * caller decides, from the returned `errorCode`/`text`, whether that
 * suppression was the right call (another station is available) or
 * whether to re-surface a (possibly different, typed) error once no
 * stations are left — `isRetryableStationQuotaFailure` below is that
 * decision, shared so both callers apply the exact same rule.
 */
export async function consumeAdapterStreamAttempt(args: {
  adapter: AiHubAdapter;
  adapterRequest: AiHubGenerateRequest;
  signal: AbortSignal;
  forwardEvent?: (event: AiHubEvent) => void;
}): Promise<AdapterStreamOutcome> {
  const { adapter, adapterRequest, signal, forwardEvent } = args;

  const inputText = adapterRequest.messages.map((m) => m.content).join('\n');
  const outcome: AdapterStreamOutcome = {
    text: '',
    // Same fallback-estimate reasoning as chat.service.ts's consumeStream:
    // overridden the moment the adapter reports its own `usage` event.
    inputTokens: estimateTokens(inputText),
    outputTokens: 0,
    cachedTokens: 0,
    usageSeenFromAdapter: false,
    aborted: false,
    errorCode: null,
    errorMessage: null,
  };

  try {
    for await (const event of adapter.stream(adapterRequest, signal)) {
      if (event.type === 'done') break;
      switch (event.type) {
        case 'text_delta':
          outcome.text += event.text;
          if (!outcome.usageSeenFromAdapter) {
            outcome.outputTokens = estimateTokens(outcome.text);
          }
          forwardEvent?.(event);
          break;
        case 'usage':
          outcome.usageSeenFromAdapter = true;
          outcome.inputTokens = event.usage.inputTokens;
          outcome.outputTokens = event.usage.outputTokens;
          outcome.cachedTokens = event.usage.cachedTokens ?? 0;
          outcome.nominalCostUsd = event.usage.costUsd;
          outcome.providerSessionId = event.providerSessionId;
          forwardEvent?.(event);
          break;
        case 'error':
          outcome.errorCode = event.code ?? null;
          outcome.errorMessage = event.message;
          if (event.code === 'aborted') {
            outcome.aborted = true;
          }
          if (event.code !== 'station_quota_exhausted') {
            forwardEvent?.(event);
          }
          break;
        case 'tool_event':
          forwardEvent?.(event);
          break;
      }
      if (event.type === 'error') break;
    }
  } catch (error) {
    outcome.errorCode = 'provider_error';
    outcome.errorMessage = error instanceof Error ? error.message : String(error);
    forwardEvent?.({ type: 'error', message: outcome.errorMessage, code: 'provider_error' });
  }

  return outcome;
}

/**
 * 🔴 card ۳۵'s failover window, precisely: quota-exhausted AND no text has
 * reached the caller yet (the normal case — the CLI's quota failure is
 * detected from a buffered end-of-stream stderr line, so in practice zero
 * `text_delta`s exist before it — see `stream-json.ts`'s doc comment) AND
 * not a client-initiated abort (an aborted attempt is never retried onto a
 * different station on the SAME request — there is no client left to
 * receive the retry's answer).
 */
export function isRetryableStationQuotaFailure(outcome: AdapterStreamOutcome): boolean {
  return outcome.errorCode === 'station_quota_exhausted' && outcome.text === '' && !outcome.aborted;
}
