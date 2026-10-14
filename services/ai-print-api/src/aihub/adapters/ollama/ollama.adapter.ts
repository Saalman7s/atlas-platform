import { AiHubAdapter, AiHubEvent, AiHubGenerateRequest, AiHubGenerateResult } from '../contract';
import { isTerminalEvent, mapOllamaLine } from './ollama-ndjson';

/** Reserved name — matches `contract.ts`'s `ROUTE_ADAPTER_NAMES[OLLAMA]`. */
export const OLLAMA_ADAPTER_NAME = 'ollama';

export interface OllamaAdapterOptions {
  /** No trailing slash — normalised once in `ollama-adapter.module.ts`. */
  baseUrl: string;
  /** `think: true/false` sent on every `/api/chat` call (card ۱۲, `SMO-M11`
   * — see `ollama.adapter.ts`'s class doc comment for the measured reason
   * `false` is the shipped default). */
  think: boolean;
  /** Single timeout, reset on every NDJSON line received (including the
   * very first) — see the class doc comment for why one idle timeout,
   * not a first-byte timer plus a separate total-time cap. */
  idleTimeoutMs: number;
}

/**
 * Route ۳'s adapter (card ۱۲). Talks to Ollama's **native** `/api/chat`
 * (not the OpenAI-compatible surface — `SMO-M9`'s explicit choice, because
 * only the native endpoint reports `prompt_eval_count`/`eval_count`, which
 * become `UsageRecord.inputTokens`/`outputTokens`; route ۳ is a free route
 * but still "record only", so a call with no token counts would defeat the
 * one thing metering is for here).
 *
 * **Thinking model, and why `think` defaults to `false`.** `qwen3:8b` is a
 * reasoning model: with `think: true` it streams an extended
 * `message.thinking` phase BEFORE any `message.content` token exists.
 * Measured cold, this CPU host, this card (`SMO-M11`): `think:false` ⇒
 * first visible token at **~8.1 s** (model load ~7–8 s + first token);
 * `think:true` ⇒ first visible token at **~24.3 s** (same load, then
 * ~16.5 s of pure reasoning before the answer starts, 301 total tokens for
 * a two-word reply). For a chat route whose whole value proposition is "a
 * free, instant-enough answer", defaulting to `think:true` would roughly
 * triple the wait for literally no benefit the caller can see — the
 * reasoning is never shown (see `ollama-ndjson.ts`'s `mapOllamaLine`).
 * `OLLAMA_THINK=1` flips it back on for a future caller that actually
 * wants the model to reason harder on a hard prompt and is willing to
 * wait; `message.thinking` is still read and dropped either way, never
 * surfaced as text (`contract.ts` has no event for it, and showing raw
 * `<think>` content as if it were the answer is the one thing the card
 * explicitly forbids).
 *
 * **One idle timeout, not two.** The card asks for a first-byte/connect
 * timeout generous enough to survive a cold load PLUS one request already
 * queued ahead of it (`NUM_PARALLEL=1` ⇒ serial), and separately for no
 * total-time cap shorter than a long answer. Two independent timers would
 * have to agree on where "connecting" ends and "generating" begins, which
 * NDJSON doesn't mark — so instead there is exactly one timer, reset on
 * every line this adapter reads from the response body, counted from the
 * moment the request is sent. That single mechanism satisfies both
 * requirements by construction: nothing has to arrive for the FULL
 * `idleTimeoutMs` before the first byte (covering cold load + a queued
 * request's entire run), and once tokens start flowing the timer never
 * accumulates across them — measured inter-token gaps here were well under
 * 1 s, so a legitimately long answer never trips it, only a genuine stall
 * does. Default `OLLAMA_IDLE_TIMEOUT_MS=180000` (3 min): comfortably above
 * the ~8 s cold-load measurement with headroom for one full queued
 * generation ahead of it; override per-deployment if the host or model mix
 * changes.
 *
 * Registers itself with `AiHubAdapterRegistry` from
 * `ollama-adapter.module.ts`, which owns the "decline to register when
 * `OLLAMA_BASE_URL` is unset" guard (ت۱۷: Ollama is a config, not a
 * prerequisite) — this class assumes a valid `baseUrl` was already checked.
 */
export class OllamaAdapter implements AiHubAdapter {
  readonly name = OLLAMA_ADAPTER_NAME;

  constructor(private readonly options: OllamaAdapterOptions) {}

  async generate(req: AiHubGenerateRequest): Promise<AiHubGenerateResult> {
    let text = '';
    let usage: AiHubGenerateResult['usage'] = { inputTokens: 0, outputTokens: 0 };
    const controller = new AbortController();
    for await (const event of this.stream(req, controller.signal)) {
      if (event.type === 'text_delta') {
        text += event.text;
      } else if (event.type === 'usage') {
        usage = { inputTokens: event.usage.inputTokens, outputTokens: event.usage.outputTokens };
      } else if (event.type === 'error') {
        throw new Error(event.message);
      }
    }
    return { text, usage, raw: { adapter: this.name } };
  }

  async *stream(req: AiHubGenerateRequest, signal: AbortSignal): AsyncIterable<AiHubEvent> {
    // `req.model` is the real Ollama model name for this route (unlike
    // route ۱'s station overload) — `resolved.model` from the tenant's
    // grant, or `ROUTE_DEFAULT_MODEL[OLLAMA]` (`generate-response.util.ts`,
    // `AI_HUB_DEFAULT_OLLAMA_MODEL`) when the grant names none.
    const model = req.model ?? 'qwen3:8b';

    const idleController = new AbortController();
    let idleTimer: NodeJS.Timeout | undefined;
    const resetIdleTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => idleController.abort(), this.options.idleTimeoutMs);
    };
    // Node 20+: combines the caller's own `AbortSignal` (client disconnect,
    // `chat.service.ts`'s own abort paths) with this adapter's idle timer —
    // whichever fires first wins, and `fetch`/the body reader below react
    // to either identically.
    const combinedSignal = AbortSignal.any([signal, idleController.signal]);
    resetIdleTimer();

    try {
      let res: Response;
      try {
        res = await fetch(`${this.options.baseUrl}/api/chat`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            model,
            stream: true,
            think: this.options.think,
            messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
            // 🔴 Never `num_thread` or any other thread/CPU-pinning option
            // here — the office-server host is tuned (card ۱۲'s explicit
            // rule) and this adapter must not touch that.
            ...(req.maxOutputTokens ? { options: { num_predict: req.maxOutputTokens } } : {}),
          }),
          signal: combinedSignal,
        });
      } catch (error) {
        if (idleController.signal.aborted && !signal.aborted) {
          yield {
            type: 'error',
            message: `ollama: no response within ${this.options.idleTimeoutMs}ms (cold load, a queued request ahead, or the host is unreachable)`,
            code: 'provider_error',
          };
          return;
        }
        if (signal.aborted) {
          yield { type: 'error', message: 'aborted', code: 'aborted' };
          return;
        }
        yield {
          type: 'error',
          message: `ollama unreachable: ${error instanceof Error ? error.message : String(error)}`,
          code: 'provider_error',
        };
        return;
      }

      if (res.status !== 200 || !res.body) {
        const bodyText = await res.text().catch(() => '');
        await res.body?.cancel().catch(() => {});
        yield {
          type: 'error',
          message: `ollama returned HTTP ${res.status}${bodyText ? `: ${bodyText.slice(0, 300)}` : ''}`,
          code: 'provider_error',
        };
        return;
      }

      yield* this.consumeNdjson(res, combinedSignal, idleController, signal, resetIdleTimer);
    } finally {
      if (idleTimer) clearTimeout(idleTimer);
    }
  }

  /**
   * Reads Ollama's NDJSON body line by line. Same terminal-event guarantee
   * as `claude-runner.adapter.ts`'s `consumeNdjson`: the stream always ends
   * in `done` or `error`, even if the body closes without a final line — a
   * killed Ollama process or a network drop must never leave
   * `chat.service.ts`'s consumer waiting forever.
   */
  private async *consumeNdjson(
    res: Response,
    combinedSignal: AbortSignal,
    idleController: AbortController,
    callerSignal: AbortSignal,
    resetIdleTimer: () => void,
  ): AsyncIterable<AiHubEvent> {
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let sawTerminal = false;

    const onAbort = () => {
      reader.cancel().catch(() => {});
    };
    combinedSignal.addEventListener('abort', onAbort, { once: true });

    try {
      while (!sawTerminal) {
        const { done, value } = await reader.read();
        if (done) break;
        resetIdleTimer();
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          const rawLine = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);
          if (!rawLine) continue;
          let parsed: unknown;
          try {
            parsed = JSON.parse(rawLine);
          } catch {
            continue; // malformed line — skip, never crash the stream
          }
          for (const event of mapOllamaLine(parsed)) {
            yield event;
            if (isTerminalEvent(event)) {
              sawTerminal = true;
            }
          }
          if (sawTerminal) break;
        }
      }
    } catch (error) {
      if (!combinedSignal.aborted) {
        yield {
          type: 'error',
          message: `ollama stream read failed: ${error instanceof Error ? error.message : String(error)}`,
          code: 'provider_error',
        };
        sawTerminal = true;
      }
    } finally {
      combinedSignal.removeEventListener('abort', onAbort);
      if (sawTerminal) {
        await reader.cancel().catch(() => {});
      }
      reader.releaseLock();
    }

    if (sawTerminal) return;
    if (callerSignal.aborted) {
      yield { type: 'error', message: 'aborted', code: 'aborted' };
      return;
    }
    if (idleController.signal.aborted) {
      yield {
        type: 'error',
        message: 'ollama: no data received for the configured idle timeout — stream stalled',
        code: 'provider_error',
      };
      return;
    }
    // The body ended with no `done` line ever seen — never leave the
    // consumer hanging.
    yield { type: 'error', message: 'ollama stream ended without a done event', code: 'provider_error' };
  }
}
