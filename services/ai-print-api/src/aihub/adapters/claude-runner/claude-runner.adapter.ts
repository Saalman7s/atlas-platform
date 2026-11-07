import { AiHubAdapter, AiHubChatMessage, AiHubEvent, AiHubGenerateRequest, AiHubGenerateResult } from '../contract';
import { isTerminalEvent, mapRunnerLine } from './stream-json';
// 🔴 The ONE import this adapter takes from `generate/**` (card ۱۸):
// `DEFAULT_STATION_ID` has to be the exact same literal `chat.service.ts`/
// `generate.service.ts` use when a request names no station, or the two
// sides would silently disagree about what "no station" means. See that
// file's doc comment for why the constant lives there, not here.
import { DEFAULT_STATION_ID } from '../../generate/owner-route-lock.service';

/** Reserved name — matches `contract.ts`'s `ROUTE_ADAPTER_NAMES[CLAUDE_CODE_OWNER]`. */
export const CLAUDE_RUNNER_ADAPTER_NAME = 'claude-runner';

export interface ClaudeRunnerAdapterOptions {
  /**
   * Station id → runner base URL (card ۱۸: "two stations, one code path").
   * No trailing slash on any value — normalised once in
   * `claude-runner-adapter.module.ts` before this class ever sees it. ONE
   * shared secret (`runnerToken` below) covers every station; the runner
   * side enforces concurrency-۱ per PROCESS regardless (one process per
   * station), so there is nothing station-specific to authenticate.
   */
  stations: Map<string, string>;
  runnerToken: string;
  /**
   * Per-station override of `runnerToken` (card ۶۷ — "per-user runner, per-
   * user token"): station id → its own shared secret. Exists because a
   * per-user runner process reads its OWN env and so answers to its OWN
   * `CLAUDE_RUNNER_TOKEN` — tech01's runner on `172.17.0.1:4034`
   * (CORE-REQ-PERUSER row ۲-۳) deliberately has a different token than the
   * owner stations' (4030/4031/4032). A station absent from this map keeps
   * using `runnerToken` unchanged — see `tokenForStation` below. Built by
   * `parseStationTokens` in `claude-runner-adapter.module.ts` from the
   * optional `CLAUDE_RUNNER_STATION_TOKENS` env var; empty when unset, so
   * every existing single/multi-station deployment is unaffected.
   */
  stationTokens: Map<string, string>;
}

/**
 * Builds the single prompt string sent to `POST /run` on the runner.
 *
 * 🔴 Deliberately asymmetric, and that asymmetry is the whole point of
 * `--resume`: once `providerSessionId` is set, `claude`'s own session
 * storage already holds every prior turn — resending the app's full
 * history on top of that would duplicate it turn after turn. So a resumed
 * call sends ONLY the newest user turn; a fresh call (no session yet) has
 * nothing stored server-side, so it sends the synthesized full history
 * instead (there is no narrower "just the latest message" that would still
 * make sense on turn one of a brand-new agent session).
 */
function buildPrompt(messages: AiHubChatMessage[], resuming: boolean): string {
  if (messages.length === 0) return '';
  if (resuming) {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    return (lastUser ?? messages[messages.length - 1]).content;
  }
  return messages.map((m) => `${m.role}: ${m.content}`).join('\n\n');
}

/**
 * Route ۱'s adapter (card ۷). Talks to `services/claude-runner` (card
 * ۶/۱۴) over plain HTTP — never a provider SDK, never a child process of
 * its own; the actual `claude` binary and Saeed's subscription credential
 * live entirely on the other side of that HTTP call, on `dev`'s host,
 * outside this container (`docs/smart-org/features/claude-runner/
 * HANDOFF_TO_OFFICE_SERVER.md`).
 *
 * Registers itself with `AiHubAdapterRegistry` from
 * `claude-runner-adapter.module.ts`, which also owns the "refuse to
 * register without both env vars" guard — this class assumes a valid
 * `runnerUrl`/`runnerToken` were already checked by its caller.
 */
export class ClaudeRunnerAdapter implements AiHubAdapter {
  readonly name = CLAUDE_RUNNER_ADAPTER_NAME;

  constructor(private readonly options: ClaudeRunnerAdapterOptions) {}

  /**
   * Duck-typed capability `chat.service.ts`/`generate.service.ts` check for
   * (card ۱۸'s `isStationAwareAdapter` in `owner-route-lock.service.ts`) to
   * reject an unknown station as a pre-flight `400` BEFORE any lock/stream —
   * never silently falling back to `DEFAULT_STATION_ID` or any other
   * station. Not part of `contract.ts`'s `AiHubAdapter` interface: no other
   * adapter has a notion of "station", and adding an always-present no-op
   * method there for everyone else is worse than a structural check here.
   */
  isKnownStation(station: string): boolean {
    return this.options.stations.has(station);
  }

  /**
   * Card ۶۷: the station's own token when `stationTokens` names one,
   * otherwise the shared `runnerToken` — same precedence `isKnownStation`'s
   * caller never has to think about, because it only touches the URL half
   * of the same per-station map pattern. Never logged, never put in an
   * error message (grep this file: the only place either token value is
   * read is this method and the one `authorization` header it feeds).
   */
  private tokenForStation(station: string): string {
    return this.options.stationTokens.get(station) ?? this.options.runnerToken;
  }

  async generate(req: AiHubGenerateRequest): Promise<AiHubGenerateResult> {
    let text = '';
    let usage: AiHubGenerateResult['usage'] = { inputTokens: 0, outputTokens: 0 };
    const controller = new AbortController();
    for await (const event of this.stream(req, controller.signal)) {
      if (event.type === 'text_delta') {
        text += event.text;
      } else if (event.type === 'usage') {
        usage = { inputTokens: event.usage.inputTokens, outputTokens: event.usage.outputTokens, cachedTokens: event.usage.cachedTokens, costUsd: event.usage.costUsd };
      } else if (event.type === 'error') {
        throw new Error(event.message);
      }
    }
    return { text, usage, raw: { adapter: this.name } };
  }

  async *stream(req: AiHubGenerateRequest, signal: AbortSignal): AsyncIterable<AiHubEvent> {
    const resuming = Boolean(req.providerSessionId);
    const prompt = buildPrompt(req.messages, resuming);

    // 🔴 Card ۱۸: `req.model` carries the STATION id for this route (the
    // app's `ChatConversation.model` — see `chat.service.ts`'s doc comment
    // on why this field is overloaded this way), never a model name — route
    // ۱ has exactly one model, the Claude Code CLI itself. Defense in
    // depth, not the primary guard: `chat.service.ts`/`generate.service.ts`
    // already reject an unknown station as a `400` before this is ever
    // reached (`isKnownStation` above) — this is what fires if that guard
    // is ever bypassed or this adapter is called some other way, and it
    // NEVER falls back to a different station's URL.
    const station = req.model ?? DEFAULT_STATION_ID;
    const runnerUrl = this.options.stations.get(station);
    if (!runnerUrl) {
      yield { type: 'error', message: `claude-runner: unknown station "${station}"`, code: 'bad_request' };
      return;
    }

    let res: Response;
    try {
      res = await fetch(`${runnerUrl}/run`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          // 🔴 The shared secret (or this station's own, card ۶۷ —
          // `tokenForStation`): lives only in this one header, for this
          // one request. Never logged, never echoed back in an error body,
          // never returned to the gateway's own caller — see the card's
          // explicit rule and this adapter's report for how that was
          // checked.
          authorization: `Bearer ${this.tokenForStation(station)}`,
        },
        body: JSON.stringify({ prompt, sessionId: req.providerSessionId }),
        signal,
      });
    } catch (error) {
      if (signal.aborted) {
        yield { type: 'error', message: 'aborted', code: 'aborted' };
        return;
      }
      yield {
        type: 'error',
        message: `claude-runner unreachable: ${error instanceof Error ? error.message : String(error)}`,
        code: 'provider_error',
      };
      return;
    }

    if (res.status === 401) {
      // The GATEWAY's own token is wrong/stale — never expected with
      // correct config (this is the gateway↔runner secret, not a user
      // credential), but if it happens, it must surface as a usable error,
      // never a 500, and never echo the token (it isn't in this message).
      await res.body?.cancel().catch(() => {});
      yield { type: 'error', message: 'claude-runner rejected the gateway shared secret (401)', code: 'provider_error' };
      return;
    }
    if (res.status === 409) {
      // 🔴 Card ۷'s explicit mapping: the runner's own busy signal becomes
      // the SAME `route_concurrency_limit` code the gateway's own
      // pre-flight 429 (`OwnerRouteConcurrencyException`) already uses —
      // one error code for the app to handle, not two. Expected to be rare
      // in practice: the gateway's own concurrency-۱ lock
      // (`OwnerRouteLockService`) normally keeps two calls from ever
      // reaching the runner at the same time; this only fires if something
      // else reached the runner directly, or a previous run is still
      // winding down.
      await res.body?.cancel().catch(() => {});
      yield {
        type: 'error',
        message: 'claude-runner: another route 1 call is already in flight',
        code: 'route_concurrency_limit',
      };
      return;
    }
    if (res.status !== 200 || !res.body) {
      await res.body?.cancel().catch(() => {});
      yield { type: 'error', message: `claude-runner returned HTTP ${res.status}`, code: 'provider_error' };
      return;
    }

    yield* this.consumeNdjson(res, signal);
  }

  /**
   * Reads the runner's NDJSON body line by line, mapping each to zero or
   * more `AiHubEvent`s. Guarantees the stream always ends in a terminal
   * event (`done` or `error`) even if the underlying body closes without
   * one — a crashed child process, a killed runner, or a future protocol
   * change must never leave `chat.service.ts`'s consumer waiting forever.
   */
  private async *consumeNdjson(res: Response, signal: AbortSignal): AsyncIterable<AiHubEvent> {
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let sawTerminal = false;

    const onAbort = () => {
      reader.cancel().catch(() => {});
    };
    signal.addEventListener('abort', onAbort, { once: true });

    try {
      while (!sawTerminal) {
        const { done, value } = await reader.read();
        if (done) break;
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
          for (const event of mapRunnerLine(parsed)) {
            yield event;
            if (isTerminalEvent(event)) {
              sawTerminal = true;
            }
          }
          if (sawTerminal) break;
        }
      }
    } catch (error) {
      if (!signal.aborted) {
        yield {
          type: 'error',
          message: `claude-runner stream read failed: ${error instanceof Error ? error.message : String(error)}`,
          code: 'provider_error',
        };
        sawTerminal = true;
      }
    } finally {
      signal.removeEventListener('abort', onAbort);
      // 🔴 Card 21: once a TERMINAL event has been produced, tear the
      // underlying fetch down immediately rather than leaving it to close
      // in its own time. `releaseLock()` alone only releases THIS reader's
      // own lock on the stream — it does not cancel the request, so if
      // anything on the runner side (the child process, the runner's own
      // socket) is still doing anything after the terminal line, the
      // runner's own `req.on('close')` (which kills a still-running child
      // and frees its `busy` flag) would not fire until that settles on
      // its own instead of right now. `cancel()` is a no-op if the body
      // already ended naturally, so this is never a behaviour change on
      // the common path, only a tighter bound on the uncommon one.
      if (sawTerminal) {
        await reader.cancel().catch(() => {});
      }
      reader.releaseLock();
    }

    if (sawTerminal) return;
    if (signal.aborted) {
      yield { type: 'error', message: 'aborted', code: 'aborted' };
      return;
    }
    // The body ended (child process exited, HTTP connection closed) with
    // no `result` line ever seen — never leave the consumer hanging.
    yield { type: 'error', message: 'claude-runner stream ended without a result event', code: 'provider_error' };
  }
}
