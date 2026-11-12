import { AiHubAdapter, AiHubEvent, AiHubGenerateRequest, AiHubGenerateResult } from '../contract';
import { isTerminalEvent, mapOllamaLine } from './ollama-ndjson';

/** Reserved name — matches `contract.ts`'s `ROUTE_ADAPTER_NAMES[OLLAMA]`. */
export const OLLAMA_ADAPTER_NAME = 'ollama';

/** Per-station connection details — base URL and optional Bearer token. */
export interface OllamaStation {
  /** No trailing slash — normalised once in `ollama-adapter.module.ts`. */
  baseUrl: string;
  /**
   * Optional Bearer token sent on every request to this station.
   * When absent no `Authorization` header is sent — current behaviour
   * for a station without a token-gated gateway.
   */
  token?: string;
}

export interface OllamaAdapterOptions {
  /**
   * Station id → connection details map (card SMO-M57: several Ollama
   * stations, each with its own base URL and optional Bearer token).
   * The legacy single-URL case becomes station `"default"` (token from
   * `OLLAMA_TOKEN_DEFAULT` / `OLLAMA_TOKEN`).
   */
  stations: Map<string, OllamaStation>;
  /**
   * Station id used when `req.model` has no `<stationId>/` prefix, or the
   * prefix does not match any configured station.
   * Default: `"default"` if `OLLAMA_BASE_URL` is set, else first station.
   */
  defaultStation: string;
  /** `think: true/false` sent on every `/api/chat` call (card ۱۲, `SMO-M11`
   * — see the class doc comment for the measured reason `false` is the
   * shipped default). */
  think: boolean;
  /** Single timeout, reset on every NDJSON line received (including the
   * very first) — see the class doc comment for why one idle timeout,
   * not a first-byte timer plus a separate total-time cap. */
  idleTimeoutMs: number;
  /**
   * When set, passed verbatim as `keep_alive` in every `/api/chat` body
   * (e.g. `"10m"`).  When absent, Ollama uses its own default (usually
   * 5 min), which prevents pinning the model in RAM on stations where
   * that is undesirable.
   */
  keepAlive?: string;
}

/**
 * Route ۳'s adapter (card ۱۲, extended SMO-M57). Talks to Ollama's **native**
 * `/api/chat` (not the OpenAI-compatible surface — `SMO-M9`'s explicit
 * choice, because only the native endpoint reports
 * `prompt_eval_count`/`eval_count`, which become
 * `UsageRecord.inputTokens`/`outputTokens`; route ۳ is a free route but
 * still "record only", so a call with no token counts would defeat the one
 * thing metering is for here).
 *
 * **Multi-station routing (SMO-M57).** `req.model` may carry a station prefix:
 * `<stationId>/<model>` (e.g. `bonyad1/qwen3:8b`).  The prefix is split ONLY
 * when the substring before the first `/` is a known station id — Ollama model
 * names can themselves contain `/` (e.g. `hf.co/x/y`), so an unrecognised
 * prefix is left as-is and routed through the default station unchanged.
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
 * `ollama-adapter.module.ts`, which owns the "decline to register when no
 * station is configured" guard (ت۱۷: Ollama is a config, not a
 * prerequisite) — this class assumes a valid `stations` map was already
 * checked.
 */
export class OllamaAdapter implements AiHubAdapter {
  readonly name = OLLAMA_ADAPTER_NAME;

  constructor(private readonly options: OllamaAdapterOptions) {}

  /**
   * Resolves a `req.model` value into `{ station, model }`.
   *
   * Split rule (SMO-M57): if `req.model` contains `/` AND the substring
   * before the FIRST `/` exactly matches a configured station id, that
   * prefix is the station and the remainder is the bare model name.
   * Otherwise (no `/`, unknown prefix, or no model at all) the default
   * station is used and the original model string is passed through
   * unchanged.  This handles Ollama model names that themselves contain
   * `/` (e.g. `hf.co/username/model`) without special-casing them.
   */
  private resolveStation(rawModel: string | null | undefined): { station: OllamaStation; model: string } {
    const fallbackModel = rawModel ?? 'qwen3:8b';

    if (rawModel) {
      const slashIdx = rawModel.indexOf('/');
      if (slashIdx > 0) {
        const prefix = rawModel.slice(0, slashIdx);
        const station = this.options.stations.get(prefix);
        if (station) {
          return { station, model: rawModel.slice(slashIdx + 1) };
        }
      }
    }

    const defaultStation = this.options.stations.get(this.options.defaultStation);
    // The module already guarantees defaultStation is a valid key; this
    // guard is defence-in-depth only.
    if (!defaultStation) {
      const first = this.options.stations.values().next().value!;
      return { station: first, model: fallbackModel };
    }
    return { station: defaultStation, model: fallbackModel };
  }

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
    const { station, model } = this.resolveStation(req.model);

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
        const headers: Record<string, string> = { 'content-type': 'application/json' };
        // Only add Authorization when this station has a token (SMO-M57).
        // A station without a token (direct intranet Ollama) gets no header
        // at all — current behaviour, unchanged.
        if (station.token) {
          headers['authorization'] = `Bearer ${station.token}`;
        }

        res = await fetch(`${station.baseUrl}/api/chat`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model,
            stream: true,
            think: this.options.think,
            messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
            // 🔴 Never `num_thread` or any other thread/CPU-pinning option
            // here — the office-server host is tuned (card ۱۲'s explicit
            // rule) and this adapter must not touch that.
            ...(req.maxOutputTokens ? { options: { num_predict: req.maxOutputTokens } } : {}),
            // `keep_alive` from env (SMO-M57): prevents a station from
            // pinning its model in RAM forever when undesirable.  Only
            // sent when explicitly configured, so existing behaviour is
            // unchanged for deployments that do not set `OLLAMA_KEEP_ALIVE`.
            ...(this.options.keepAlive ? { keep_alive: this.options.keepAlive } : {}),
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
        // 🔴 Never echo the token in an error message (SMO-M57).  `bodyText`
        // comes from the gateway/Ollama, not from this adapter, so it cannot
        // contain our token — but we slice it at 300 chars as before, and we
        // never interpolate `station.token` or any credential into this string.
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
