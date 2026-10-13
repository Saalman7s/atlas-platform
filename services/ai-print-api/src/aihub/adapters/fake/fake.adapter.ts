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
