import type { AiHubEvent } from '../contract';

/**
 * One line of Ollama's native `/api/chat` NDJSON stream
 * (https://github.com/ollama/ollama/blob/main/docs/api.md#chat-request-streaming).
 * Every intermediate line carries `message.content` (the visible answer,
 * possibly empty); a `qwen3`-family model additionally carries
 * `message.thinking` whenever `think: true` was requested (card ۱۲,
 * `SMO-M11`) — see `mapOllamaLine`'s doc comment for why that field is
 * read but never turned into a `text_delta`. The final line sets
 * `done: true` and adds the token counts this adapter bills on.
 */
export interface OllamaChatLine {
  message?: { role?: string; content?: string; thinking?: string };
  done?: boolean;
  done_reason?: string;
  /** Present instead of a normal line when the model/request itself is
   * rejected (e.g. an unknown model name) — can arrive as the FIRST and
   * ONLY line of an otherwise-200 stream, not just as an HTTP error. */
  error?: string;
  prompt_eval_count?: number;
  eval_count?: number;
}

/**
 * Maps one parsed NDJSON line to zero or more `AiHubEvent`s.
 *
 * 🔴 `message.thinking` is read but deliberately never emitted as
 * `text_delta` — `contract.ts` (not this card's path) has no "thinking"
 * event, and showing raw reasoning as if it were the answer is exactly the
 * failure mode the card warns about ("never show raw `<think>` tags as
 * text"). The simplest correct choice given the contract's current shape:
 * drop the reasoning, keep the answer, which `message.content` carries
 * regardless of `think:true/false` — so a caller that explicitly turns
 * `OLLAMA_THINK` back on still gets a normal-looking stream, only slower to
 * start (reasoning runs before any `content` token exists).
 */
export function mapOllamaLine(parsed: unknown): AiHubEvent[] {
  if (!parsed || typeof parsed !== 'object') return [];
  const line = parsed as OllamaChatLine;

  if (typeof line.error === 'string' && line.error) {
    return [{ type: 'error', message: `ollama: ${line.error}`, code: 'provider_error' }];
  }

  const events: AiHubEvent[] = [];
  const content = line.message?.content;
  if (content) {
    events.push({ type: 'text_delta', text: content });
  }

  if (line.done) {
    events.push({
      type: 'usage',
      usage: {
        // 0 is an honest "the final line didn't carry a count" (never
        // observed in practice against 0.40.3, but not fabricated either
        // way) — matches `stream-json.ts`'s mapResult doc comment on the
        // same choice for route ۱.
        inputTokens: line.prompt_eval_count ?? 0,
        outputTokens: line.eval_count ?? 0,
      },
    });
    events.push({ type: 'done' });
  }

  return events;
}

/** Matches `stream-json.ts`'s definition exactly (same contract, same
 * reader loop shape in `ollama.adapter.ts`) — a terminal event is `done`
 * or `error`, nothing else ends the stream. */
export function isTerminalEvent(event: AiHubEvent): boolean {
  return event.type === 'done' || event.type === 'error';
}
