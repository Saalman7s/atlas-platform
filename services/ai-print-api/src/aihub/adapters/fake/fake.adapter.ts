import {
  AiHubAdapter,
  AiHubEvent,
  AiHubGenerateRequest,
  AiHubGenerateResult,
  FAKE_ADAPTER_NAME,
} from '../contract';

/** Fixed, documented token counts — "reports a fixed token count" (card ۴). */
const FAKE_INPUT_TOKENS = 42;
const FAKE_OUTPUT_TOKENS = 17;
/** Deliberately small so `stream()` yields several `text_delta` events for
 * any non-trivial echo, instead of one giant chunk — worth exercising since
 * card ۵ consumes exactly this shape. */
const STREAM_CHUNK_SIZE = 4;

/**
 * Additive, env-gated per-chunk delay (card ۵, `SMO-M8` transfer — ONLY this
 * constant and its use in `stream()` changed in this file for card ۵).
 * Default `0` ⇒ byte-for-byte identical timing to card ۴'s original
 * `stream()` — no delay, nothing observable differs. Set
 * `AI_HUB_FAKE_STREAM_DELAY_MS` to make a fake stream last long enough to
 * exercise: (a) a client disconnecting mid-stream (`timeout 2 curl …`) and
 * (b) the route-۱ concurrency lock being held for the FULL stream, not just
 * until the first byte — both need a stream slow enough to interleave a
 * second request against. `generate()` (the non-streaming path) is
 * untouched; the delay only applies between `stream()`'s own chunks.
 */
/**
 * 🔴 Read lazily inside `stream()`, NOT as a module-level `const` — a
 * module-level read executes at `require()` time, which (via the compiled
 * `import { AppModule } from './app.module'` at the very top of `main.js`)
 * happens BEFORE `bootstrap()`'s call to `loadEnvironmentVariables()` has
 * run. A module-level constant here would therefore always read `0`
 * regardless of what `.env` says — measured while building this card: the
 * stream ran with no delay at all until this was made a function. Same
 * reasoning `shouldRegisterFakeAdapter()` already relies on, just not
 * written down there since it isn't a module-level binding to begin with.
 */
function getFakeStreamDelayMs(): number {
  return Number(process.env['AI_HUB_FAKE_STREAM_DELAY_MS'] ?? 0);
}

/** Delay that honours `signal` promptly — resolves early on abort instead
 * of always waiting out the full `ms`, so an aborted stream stops producing
 * right away rather than lagging behind the client's disconnect by up to
 * one full delay interval. */
function delay(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0 || signal.aborted) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Deterministic echo/fake adapter — a DELIVERABLE, not test scaffolding
 * (card ۴). Every acceptance test in waves ۱–۷ runs against this, with no
 * internet and no API key, because open question ۵ (which Anthropic
 * account, and how `api.anthropic.com` egress works from this host) is
 * still unanswered. It echoes the last `user` message, deterministically,
 * so a test can assert on the echoed text to prove the request body
 * actually survived `ValidationPipe({ whitelist: true })`.
 */
export class FakeAdapter implements AiHubAdapter {
  readonly name = FAKE_ADAPTER_NAME;

  async generate(req: AiHubGenerateRequest): Promise<AiHubGenerateResult> {
    return {
      text: this.echoText(req),
      usage: { inputTokens: FAKE_INPUT_TOKENS, outputTokens: FAKE_OUTPUT_TOKENS, cachedTokens: 0 },
      raw: { adapter: this.name, echoedFrom: 'last user message' },
    };
  }

  async *stream(req: AiHubGenerateRequest, signal: AbortSignal): AsyncIterable<AiHubEvent> {
    const text = this.echoText(req);
    for (let i = 0; i < text.length; i += STREAM_CHUNK_SIZE) {
      if (signal.aborted) {
        // Honour `signal`: stop producing events and end the stream
        // cleanly rather than throwing, so a `for await` consumer's loop
        // just ends — card ۴'s explicit abort requirement.
        yield { type: 'error', message: 'aborted', code: 'aborted' };
        return;
      }
      yield { type: 'text_delta', text: text.slice(i, i + STREAM_CHUNK_SIZE) };
      await delay(getFakeStreamDelayMs(), signal);
    }
    if (signal.aborted) {
      yield { type: 'error', message: 'aborted', code: 'aborted' };
      return;
    }
    yield { type: 'usage', usage: { inputTokens: FAKE_INPUT_TOKENS, outputTokens: FAKE_OUTPUT_TOKENS, cachedTokens: 0 } };
    yield { type: 'done' };
  }

  private echoText(req: AiHubGenerateRequest): string {
    const lastUser = [...req.messages].reverse().find((m) => m.role === 'user');
    return `[fake-adapter echo] ${lastUser?.content ?? ''}`;
  }
}
