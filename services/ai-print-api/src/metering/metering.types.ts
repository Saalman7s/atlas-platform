import { AiRoute, QuotaPeriod, UsageStatus } from '@prisma/ai-print-client';

/** Input for a successful call being charged — `status` is always OK here. */
export interface MeterChargeInput {
  tenantId: string;
  subjectRef?: string | null;
  route: AiRoute;
  feature: string;
  unit?: string | null;
  provider: string;
  model: string;
  modelTier?: string;
  inputTokens?: number;
  outputTokens?: number;
  cachedTokens?: number;
  /**
   * Route 1 (CLAUDE_CODE_OWNER) only — the nominal USD cost reported by the
   * provider's own `result` event, recorded for reporting ONLY. Never
   * converted to `priceRial` for route 1 (CHAT_GATEWAY_PLAN.md §۲: "از سقف
   * ریالی بیرون").
   */
  nominalCostUsd?: number;
  idempotencyKey?: string | null;
  installationId?: string | null;
  latencyMs?: number | null;
}

/** Input for a call that did not succeed — `status` must not be OK. */
export interface MeterFailureInput {
  tenantId: string;
  subjectRef?: string | null;
  route: AiRoute;
  feature: string;
  unit?: string | null;
  provider: string;
  model: string;
  modelTier?: string;
  inputTokens?: number;
  outputTokens?: number;
  cachedTokens?: number;
  status: Exclude<UsageStatus, 'OK'>;
  errorCode?: string | null;
  idempotencyKey?: string | null;
  installationId?: string | null;
  latencyMs?: number | null;
}

export interface EstimateInput {
  tenantId: string;
  route: AiRoute;
  provider: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  cachedTokens?: number;
}

export interface EstimateOutput {
  costUsd: number;
  priceRial: bigint;
  usdToTomanRate: number;
  rateSource: string;
  marginPercent: number;
}

/** Rial-cap status for route 2 — the result of the single-row pre-check. */
export interface RialQuotaStatus {
  period: QuotaPeriod;
  periodStart: Date;
  periodEnd: Date;
  /** null = no AiQuota row configured for this tenant/period (uncapped). */
  limitRial: bigint | null;
  usedRial: bigint;
  remainingRial: bigint | null;
  warnAtPercent: number;
  warn: boolean;
  hardStop: boolean;
  /** false only when hardStop is true AND usedRial already reached the cap. */
  allowed: boolean;
}

export interface OwnerDailyCapStatus {
  periodStart: Date;
  periodEnd: Date;
  limit: number;
  used: number;
  allowed: boolean;
}

export interface MeterChargeResult<TRecord> {
  usageRecord: TRecord;
  /** Rial-cap status after this charge — only populated for route 2 (ANTHROPIC_API). */
  quota: RialQuotaStatus | null;
  /** Daily-call-count status after this charge — only populated for route 1 (CLAUDE_CODE_OWNER). */
  ownerDailyCap: OwnerDailyCapStatus | null;
  /** true = `idempotencyKey` matched an existing row; the row returned is the ORIGINAL, nothing new was written or counted. */
  deduped: boolean;
}
