import { Logger } from '@nestjs/common';
import { AiRoute } from '@prisma/ai-print-client';

const logger = new Logger('StationRegistry');

/**
 * One entry of `AI_HUB_STATION_POOL` (card ۳۵, station-pool/DESIGN.md §۳):
 * `id:route[:model]`. `id` is the pool's own identifier — for
 * `CLAUDE_CODE_OWNER` this IS the station id `chat.service.ts`/
 * `generate.service.ts` already overload onto the `model` request field
 * (card ۱۸); for every other route it is just an attribution label, and
 * `model` (when present) is the REAL model name sent to that route's
 * adapter (e.g. `ollama-qwen:OLLAMA:qwen3:8b`) — `model` absent on a
 * CLAUDE_CODE_OWNER entry is normal (route ۱ has no per-model pricing, the
 * station id alone is enough), but is otherwise expected to be provided so
 * `TokenPricingService` has a real model to price against.
 */
export interface PoolStationConfig {
  id: string;
  route: AiRoute;
  model?: string;
}

const ROUTE_NAME_TO_ENUM: Record<string, AiRoute> = {
  CLAUDE_CODE_OWNER: AiRoute.CLAUDE_CODE_OWNER,
  ANTHROPIC_API: AiRoute.ANTHROPIC_API,
  OLLAMA: AiRoute.OLLAMA,
};

/**
 * Parses `AI_HUB_STATION_POOL` — never a module-level `const` (same reason
 * every other env-gated reader in this directory tree is a function, e.g.
 * `claude-runner-adapter.module.ts`'s `readClaudeRunnerConfig`): a
 * module-level binding would be evaluated at `require()` time, before
 * `main.ts` loads `.env`, and would always see `undefined`.
 *
 * Malformed entries (no `id`, no `:route`, or an unrecognised route name)
 * are skipped with a warning — never crashing the whole parse over one bad
 * entry, and never silently treating a typo'd route as a real one.
 * Duplicate ids across the WHOLE registry (even across different routes)
 * are rejected the same way: `StationAvailability` is keyed by `station`
 * alone (see the schema's own doc comment), so two entries sharing an id
 * would corrupt each other's cooldown/lastUsedAt bookkeeping.
 */
export function parseStationPool(): PoolStationConfig[] {
  const raw = process.env['AI_HUB_STATION_POOL'];
  if (!raw) return [];

  const entries: PoolStationConfig[] = [];
  const seenIds = new Set<string>();

  for (const rawEntry of raw.split(',')) {
    const trimmed = rawEntry.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(':').map((p) => p.trim());
    const [id, routeName, model] = parts;
    if (!id || !routeName) {
      logger.warn(`AI_HUB_STATION_POOL: skipping malformed entry "${trimmed}" (expected "id:route[:model]")`);
      continue;
    }
    const route = ROUTE_NAME_TO_ENUM[routeName.toUpperCase()];
    if (!route) {
      logger.warn(`AI_HUB_STATION_POOL: skipping entry "${trimmed}" — unrecognised route "${routeName}"`);
      continue;
    }
    if (seenIds.has(id)) {
      logger.warn(`AI_HUB_STATION_POOL: skipping duplicate station id "${id}" (ids must be unique across the whole registry)`);
      continue;
    }
    seenIds.add(id);
    entries.push(model ? { id, route, model } : { id, route });
  }

  return entries;
}

/** The reserved station-selector value — see `StationPoolService`'s doc
 * comment for the full "pool vs explicit" rule (card ۳۵'s `must:`). Never a
 * real station id, and never injected into `isKnownStation()`. */
export const POOL_STATION_SELECTOR = 'pool';
