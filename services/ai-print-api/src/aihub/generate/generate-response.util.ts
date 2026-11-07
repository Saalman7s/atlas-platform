import { AiRoute } from '@prisma/ai-print-client';
import { OwnerDailyCapStatus, RialQuotaStatus } from '../../metering/metering.types';

/**
 * Server-side default `provider`/`model` per route, used when the resolved
 * `AiRouteGrant.model` is null. Not caller-supplied: the chat module "sees
 * no model key" (CHAT_GATEWAY_PLAN.md §۱) — selection is entirely
 * server-side, driven by the resolved route plus these defaults.
 *
 * `provider` here is the UsageRecord/billing label for the route family —
 * NOT necessarily the literal upstream SDK name card ۷/۱۱/۱۲ end up calling
 * (route ۱ goes through a spawned `claude` CLI, not a direct Anthropic API
 * call, but it is still billed/reported against "anthropic" pricing-wise
 * in spirit; card ۱۱ may refine this when the real adapter lands — it does
 * not change this card's shape, only the literal string, which is data).
 */
export const ROUTE_DEFAULT_PROVIDER: Record<AiRoute, string> = {
  [AiRoute.CLAUDE_CODE_OWNER]: 'claude-code',
  [AiRoute.ANTHROPIC_API]: 'anthropic',
  [AiRoute.OLLAMA]: 'ollama',
};

export const ROUTE_DEFAULT_MODEL: Record<AiRoute, string> = {
  [AiRoute.CLAUDE_CODE_OWNER]: process.env['AI_HUB_OWNER_MODEL'] ?? 'claude-code-cli',
  [AiRoute.ANTHROPIC_API]: process.env['AI_HUB_DEFAULT_ANTHROPIC_MODEL'] ?? 'claude-3-5-sonnet-20241022',
  // 🟢 SMO-M11: the brief's done-criterion names qwen3:8b as the model
  // (measured on the office-server host: `/api/tags` ⇒ qwen3:8b + gemma3:4b).
  // AI_HUB_DEFAULT_OLLAMA_MODEL still overrides when set.
  [AiRoute.OLLAMA]: process.env['AI_HUB_DEFAULT_OLLAMA_MODEL'] ?? 'qwen3:8b',
};

/** `priceRial` is `BigInt` (card ۴'s explicit trap) — `JSON.stringify`
 * throws on a raw `bigint`, so every Rial amount is converted to a string
 * before it leaves this module. */
export function serializeRialQuota(status: RialQuotaStatus): Record<string, unknown> {
  return {
    period: status.period,
    periodStart: status.periodStart.toISOString(),
    periodEnd: status.periodEnd.toISOString(),
    resetsAt: status.periodEnd.toISOString(),
    limitRial: status.limitRial === null ? null : status.limitRial.toString(),
    usedRial: status.usedRial.toString(),
    remainingRial: status.remainingRial === null ? null : status.remainingRial.toString(),
    warnAtPercent: status.warnAtPercent,
    warn: status.warn,
    hardStop: status.hardStop,
    allowed: status.allowed,
  };
}

export function serializeOwnerDailyCap(status: OwnerDailyCapStatus): Record<string, unknown> {
  return {
    periodStart: status.periodStart.toISOString(),
    periodEnd: status.periodEnd.toISOString(),
    resetsAt: status.periodEnd.toISOString(),
    limit: status.limit,
    used: status.used,
    allowed: status.allowed,
  };
}
