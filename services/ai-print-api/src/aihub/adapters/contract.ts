import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { AiRoute } from '@prisma/ai-print-client';

/**
 * Provider-agnostic adapter contract for ai-hub (`SMO-M4` chat pack, card ۴).
 *
 * This is the ONE file every future provider adapter (card ۷'s claude-runner,
 * card ۱۱'s Anthropic, card ۱۲'s Ollama) reads and never edits — the card
 * pack's own rule ("cards ۷, ۱۱ and ۱۲ follow it and must not need to touch
 * your files"). Everything below is written to survive that: no adapter
 * module imports anything from `generate/**`, only from here.
 */

// ───────────────────────────────────────────────────────────── data shapes

export interface AiHubUsage {
  inputTokens: number;
  outputTokens: number;
  cachedTokens?: number;
  /** Raw provider cost in USD, when the provider reports one directly
   * (route ۱'s `result` event does; a token-priced route normally doesn't
   * need this — TokenPricingService derives cost from token counts instead). */
  costUsd?: number;
}

export type AiHubChatRole = 'user' | 'assistant' | 'system';

export interface AiHubChatMessage {
  role: AiHubChatRole;
  content: string;
}

export interface AiHubGenerateRequest {
  tenantId: string;
  subjectRef: string | null;
  feature: string;
  unit: string | null;
  modelTier: string;
  model: string | null;
  messages: AiHubChatMessage[];
  maxOutputTokens?: number;
  /**
   * Opaque provider-side conversation handle (card ۷ — the claude-runner
   * adapter's `claude --resume <sessionId>`). The gateway itself is
   * stateless (`CHAT_GATEWAY_PLAN.md` §۱) and never reads or validates
   * this beyond "is a string" — it is accepted on `ChatDto`/`GenerateDto`
   * and passed straight through to whichever adapter resolves for the
   * route. Added here by card ۷, formalising what card ۵ shipped as a
   * duck-typed property on this same interface (see that card's report and
   * `chat.service.ts`'s history) — a provider that has no notion of a
   * resumable session (the fake adapter, Anthropic's stateless API,
   * Ollama) simply ignores it.
   */
  providerSessionId?: string;
}

export interface AiHubGenerateResult {
  text: string;
  usage: AiHubUsage;
  /** Provider's own raw response, kept for debugging only — never sent to
   * the caller, never persisted (UsageRecord has no column for it). */
  raw?: unknown;
}

/**
 * Streaming event union. Card ۵ (chat, SSE) is the first real consumer —
 * `stream()` ships now, on every adapter, from day one. Adding it later
 * would mean rewriting this contract after cards ۵/۷/۱۱/۱۲ already depend
 * on `generate()` alone, which is strictly more expensive than shipping an
 * unused method for three waves.
 */
export type AiHubEvent =
  | { type: 'text_delta'; text: string }
  | { type: 'tool_event'; name: string; data?: unknown }
  | {
      type: 'usage';
      usage: AiHubUsage;
      /** Round-tripped provider session handle (card ۷'s claude-runner) —
       * populated the moment the adapter itself knows it, which is BEFORE
       * the stream ends (the runner's `result` event carries both
       * `total_cost_usd` and `session_id` together). Absent for every
       * other route/adapter. */
      providerSessionId?: string;
    }
  | { type: 'error'; message: string; code?: string }
  | {
      type: 'done';
      /** `UsageRecord.id` for the call this stream just finished (card
       * ۷). Only knowable AFTER `MeteringService.chargeSuccess()`
       * actually writes the row — which happens AFTER the adapter's own
       * terminal event, never before — so unlike `providerSessionId`
       * above this cannot ride on `usage`; `done` is the one event every
       * successful stream ends with, so it is the vehicle. Absent on an
       * aborted stream (no client left to read it) or when billing itself
       * failed (see `chat.service.ts`'s `consumeStream`). */
      usageRecordId?: string;
      /**
       * Card ۴۲ (verify ی ۳۶'s finding): the STATION that actually produced
       * this answer — for the station pool (card ۳۵), that is only knowable
       * here, AFTER a possible failover, never at the request's start (the
       * first pick is not necessarily who answers). Populated by
       * `chat.service.ts`/`generate.service.ts` from their own `MeterArgs.
       * model` (route ۱ overloads that field with the station id — see
       * that file's doc comment), never by an adapter itself: the adapter
       * has no notion of "pool", only of the one station URL it was told to
       * call. Absent for every route/call that isn't route ۱
       * (`CLAUDE_CODE_OWNER`) — route ۲/۳'s `model` is a real model name,
       * not a station, and must never be mistaken for one here. Card ۳۶'s
       * "no disclosure in the UI, disclosure in the data" rule: this field
       * exists so `ChatMessage.events` can answer "which station replied"
       * for troubleshooting, while the chat UI itself never reads it.
       */
      station?: string;
    };

export interface AiHubAdapter {
  /** Stable identifier used by `AiHubAdapterRegistry` and by
   * `ROUTE_ADAPTER_NAMES` below — e.g. `'fake'`, `'claude-runner'`,
   * `'anthropic'`, `'ollama'`. Must be unique across every registered adapter. */
  readonly name: string;
  generate(req: AiHubGenerateRequest): Promise<AiHubGenerateResult>;
  /** MUST honour `signal`: stop producing events (and release any
   * underlying resource — a process, a socket) promptly once it fires,
   * ideally yielding a final `{ type: 'error', code: 'aborted' }` rather
   * than throwing, so a consumer's `for await` loop ends cleanly. */
  stream(req: AiHubGenerateRequest, signal: AbortSignal): AsyncIterable<AiHubEvent>;
}

/**
 * Which adapter `name` the gateway reaches for by default when resolving a
 * given `AiRoute`, absent the `AI_HUB_FAKE_ADAPTER` override (see
 * `AiHubAdapterRegistry.resolveForRoute` below). Card ۷/۱۱/۱۲ each register
 * their adapter under the matching value here — this is the one piece of
 * "naming convention" those cards need from this file, so it is written
 * down once instead of being guessed per card.
 */
export const ROUTE_ADAPTER_NAMES: Record<AiRoute, string> = {
  [AiRoute.CLAUDE_CODE_OWNER]: 'claude-runner',
  [AiRoute.ANTHROPIC_API]: 'anthropic',
  [AiRoute.OLLAMA]: 'ollama',
};

/** Reserved name for the deterministic fake/echo adapter (card ۴). Never
 * reuse this string for a real provider adapter. */
export const FAKE_ADAPTER_NAME = 'fake';

// ──────────────────────────────────────────────────────── runtime registry

/**
 * How adapters self-register, and why this is a small runtime registry
 * instead of a literal NestJS "multi-provider" token.
 *
 * NestJS does NOT have a general `multi: true` DI mechanism (that is
 * Angular's). `APP_GUARD`/`APP_INTERCEPTOR`/`APP_FILTER`/`APP_PIPE` look
 * like multi-providers but are hard-coded special cases inside
 * `@nestjs/core`'s bootstrap, not a facility available to a custom token —
 * two sibling modules providing the *same* arbitrary token do not
 * accumulate into an array; whichever one the DI graph resolves last
 * simply shadows the other, silently. Discovering that at card ۷ or ۱۱,
 * three cards deep into "contributes to AI_HUB_ADAPTERS", would be an
 * expensive place to find out.
 *
 * So: `AiHubAdapterRegistry` is a plain singleton service. Every adapter
 * module calls `registry.register(adapter)` once, from its own
 * `onModuleInit()`. The registry becomes reachable from ANY module in the
 * app, with no further `imports:` wiring, because `AiHubAdapterRegistryModule`
 * below is `@Global()` and is imported exactly once — by `GenerateModule`
 * (card ۴, `src/aihub/generate/generate.module.ts`), which `aihub.module.ts`
 * imports. A new adapter card adds exactly one import line to
 * `aihub.module.ts` (its own module) and nothing else.
 */
@Injectable()
export class AiHubAdapterRegistry {
  private readonly logger = new Logger(AiHubAdapterRegistry.name);
  private readonly adapters = new Map<string, AiHubAdapter>();

  register(adapter: AiHubAdapter): void {
    if (this.adapters.has(adapter.name)) {
      throw new Error(
        `AiHubAdapterRegistry: an adapter named "${adapter.name}" is already registered — ` +
          'two adapter modules are claiming the same name, which is always a bug (check ROUTE_ADAPTER_NAMES / FAKE_ADAPTER_NAME).',
      );
    }
    this.adapters.set(adapter.name, adapter);
    this.logger.log(`ai-hub adapter registered: "${adapter.name}"`);
  }

  get(name: string): AiHubAdapter | undefined {
    return this.adapters.get(name);
  }

  list(): AiHubAdapter[] {
    return [...this.adapters.values()];
  }

  /**
   * Resolution rule used by `GenerateService`: the fake adapter, when
   * registered at all (i.e. `AI_HUB_FAKE_ADAPTER=1` was honoured — see
   * `fake/fake-adapter.module.ts`), overrides EVERY route, not just one —
   * that is the whole point of "every acceptance test in waves ۱–۷ must
   * pass with no internet and no API key" (card ۴). Once a real adapter
   * for a route is registered (cards ۷/۱۱/۱۲), it is reached by
   * `ROUTE_ADAPTER_NAMES[route]` as long as the fake adapter is not forced on.
   */
  resolveForRoute(route: AiRoute): AiHubAdapter | undefined {
    const fake = this.adapters.get(FAKE_ADAPTER_NAME);
    if (fake) {
      return fake;
    }
    return this.adapters.get(ROUTE_ADAPTER_NAMES[route]);
  }
}

/**
 * `@Global()` so any adapter module anywhere in the app can
 * constructor-inject `AiHubAdapterRegistry` with zero `imports:` of its
 * own, as long as this module is imported somewhere in the graph — which
 * `GenerateModule` does once. Deliberately just this one provider: no
 * controllers, no other services, so importing it can never pull in
 * anything unrelated.
 */
@Global()
@Module({
  providers: [AiHubAdapterRegistry],
  exports: [AiHubAdapterRegistry],
})
export class AiHubAdapterRegistryModule {}
