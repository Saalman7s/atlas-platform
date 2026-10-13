import { AiHubAdapter, AiHubChatMessage, AiHubEvent, AiHubGenerateRequest, AiHubGenerateResult } from '../contract';
import { isTerminalEvent, mapRunnerLine } from './stream-json';

/** Reserved name — matches `contract.ts`'s `ROUTE_ADAPTER_NAMES[CLAUDE_CODE_OWNER]`. */
export const CLAUDE_RUNNER_ADAPTER_NAME = 'claude-runner';

export interface ClaudeRunnerAdapterOptions {
  /** No trailing slash required — normalised once in
   * `claude-runner-adapter.module.ts` before this class ever sees it. */
  runnerUrl: string;
  runnerToken: string;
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

    let res: Response;
    try {
      res = await fetch(`${this.options.runnerUrl}/run`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          // 🔴 The shared secret: lives only in this one header, for this
          // one request. Never logged, never echoed back in an error body,
          // never returned to the gateway's own caller — see the card's
          // explicit rule and this adapter's report for how that was
          // checked.
          authorization: `Bearer ${this.options.runnerToken}`,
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
