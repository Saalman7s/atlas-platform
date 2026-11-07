import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  AiRoute,
  Prisma,
  QuotaPeriod,
  UsageRecord,
} from '@prisma/ai-print-client';
import { PrismaService } from '../prisma/prisma.service';
import { isOwnerRouteAllowed } from '../aihub/routing/route-resolver.service';
import { getQuotaPeriodBoundary } from './period-boundary';
import { TokenPricingService } from './token-pricing.service';
import {
  EstimateInput,
  EstimateOutput,
  MeterChargeInput,
  MeterChargeResult,
  MeterFailureInput,
  OwnerDailyCapStatus,
  RialQuotaStatus,
} from './metering.types';

const DEFAULT_OWNER_DAILY_CALL_CAP = Number(process.env['AI_HUB_OWNER_DAILY_CALL_CAP'] ?? 300);

interface RawCounterRow {
  usedRial: bigint | string;
  usedTokens: bigint | string;
  callCount: number;
  periodStart: Date;
  periodEnd: Date;
}

/**
 * ai-hub metering engine. One `UsageRecord` row per call — successful or
 * not — and a single atomic counter per (tenant, quota period) that caps
 * only route 2 (ANTHROPIC_API) in Rial.
 *
 * Three entry points, deliberately separate so a caller (card ۴'s
 * generate()) cannot blur them:
 *   - `estimate()`     — price only, no DB write, no counter movement.
 *   - `chargeSuccess()` — a call that completed; writes exactly one
 *                         UsageRecord(status=OK) and atomically advances
 *                         the relevant counter, idempotency-safe.
 *   - `recordFailure()` — a call that did NOT complete (provider error,
 *                         pre-flight rejection, quota already exceeded);
 *                         writes exactly one UsageRecord(status≠OK) and
 *                         touches NO counter — nothing was consumed.
 *
 * Enforcement shape (CHAT_GATEWAY_PLAN.md §۲ + data-model-extraction.md
 * §۸-۴): `precheckRialQuota()` is the single-row read taken BEFORE a route 2
 * call is made, so the caller can reject up front with recordFailure(status:
 * QUOTA_EXCEEDED) instead of spending a provider call it will throw away.
 * `chargeSuccess()`'s atomic increment happens AFTER, using the call's real
 * token usage. 🔴 Known, accepted consequence of that ordering: the one
 * response that pushes `usedRial` past the cap is never rejected in
 * advance — only the NEXT call is. Avoiding that needs reserving budget by
 * `maxOutputTokens` before the call, which this card deliberately does not
 * build (that is a later decision, not a silent gap).
 *
 * Per-route metering (CHAT_GATEWAY_PLAN.md §۲):
 *   - route 1 (CLAUDE_CODE_OWNER): priceRial is always 0 and OUTSIDE the
 *     Rial cap. Bounded instead by a daily call count (`precheckOwnerDailyCap`
 *     / the `ownerDailyCap` counter, period=DAILY) — see `AI_HUB_OWNER_DAILY_CALL_CAP`.
 *     Concurrency-1 is NOT enforced here: it has to be held across the
 *     actual provider call's full duration, which is card ۴'s
 *     generate()/adapter layer, not this record-before-or-after engine. The
 *     bazaar precedent the card cites (`pg_advisory_xact_lock`) is the right
 *     primitive for that — card ۴ should wrap its own call with one, keyed
 *     on `hashtext(tenantId)` the same way, for the duration of the call.
 *   - route 2 (ANTHROPIC_API): the full token-price path (`TokenPricingService`),
 *     Rial-capped via `AiQuotaCounter`/`AiQuota`.
 *   - route 3 (OLLAMA): costUsd=0, priceRial=0, record only — no counter at all.
 */
@Injectable()
export class MeteringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenPricing: TokenPricingService,
  ) {}

  // ───────────────────────────────────────────── estimate (no side effects)

  async estimate(input: EstimateInput): Promise<EstimateOutput> {
    if (input.route === AiRoute.ANTHROPIC_API) {
      const price = await this.tokenPricing.price({
        tenantId: input.tenantId,
        provider: input.provider,
        model: input.model,
        inputTokens: input.inputTokens ?? 0,
        outputTokens: input.outputTokens ?? 0,
        cachedTokens: input.cachedTokens,
      });
      return {
        costUsd: price.costUsd,
        priceRial: price.priceRial,
        usdToTomanRate: price.usdToTomanRate,
        rateSource: price.rateSource,
        marginPercent: price.marginPercent,
      };
    }

    // route 1 / route 3 are never Rial-priced.
    return { costUsd: 0, priceRial: 0n, usdToTomanRate: 0, rateSource: 'n/a', marginPercent: 0 };
  }

  // ───────────────────────────────────────── pre-checks (single-row reads)

  async precheckRialQuota(
    tenantId: string,
    period: QuotaPeriod = QuotaPeriod.MONTHLY,
    at: Date = new Date(),
  ): Promise<RialQuotaStatus> {
    const boundary = getQuotaPeriodBoundary(period, at);
    const [quota, counter] = await Promise.all([
      this.prisma.aiQuota.findUnique({ where: { tenantId_period: { tenantId, period } } }),
      this.prisma.aiQuotaCounter.findUnique({
        where: { tenantId_period_periodStart: { tenantId, period, periodStart: boundary.start } },
      }),
    ]);

    const usedRial = counter?.usedRial ?? 0n;
    const limitRial = quota?.isActive ? quota.limitRial : null;
    const hardStop = quota?.hardStop ?? false;
    const warnAtPercent = quota?.warnAtPercent ?? 80;
    const remainingRial = limitRial !== null ? limitRial - usedRial : null;
    const allowed = limitRial === null || !hardStop || usedRial < limitRial;
    const warn = limitRial !== null && limitRial > 0n ? Number((usedRial * 100n) / limitRial) >= warnAtPercent : false;

    return {
      period,
      periodStart: boundary.start,
      periodEnd: boundary.end,
      limitRial,
      usedRial,
      remainingRial,
      warnAtPercent,
      warn,
      hardStop,
      allowed,
    };
  }

  async precheckOwnerDailyCap(tenantId: string, at: Date = new Date()): Promise<OwnerDailyCapStatus> {
    const boundary = getQuotaPeriodBoundary(QuotaPeriod.DAILY, at);
    const counter = await this.prisma.aiQuotaCounter.findUnique({
      where: { tenantId_period_periodStart: { tenantId, period: QuotaPeriod.DAILY, periodStart: boundary.start } },
    });
    const used = counter?.callCount ?? 0;
    return {
      periodStart: boundary.start,
      periodEnd: boundary.end,
      limit: DEFAULT_OWNER_DAILY_CALL_CAP,
      used,
      allowed: used < DEFAULT_OWNER_DAILY_CALL_CAP,
    };
  }

  // ───────────────────────────────────────────────────── successful charge

  async chargeSuccess(input: MeterChargeInput): Promise<MeterChargeResult<UsageRecord>> {
    this.assertOwnerRouteSubject(input.route, input.subjectRef, input.tenantId);

    const now = new Date();
    const inputTokens = input.inputTokens ?? 0;
    const outputTokens = input.outputTokens ?? 0;
    const cachedTokens = input.cachedTokens ?? 0;

    let costUsd = 0;
    let priceRial = 0n;
    let usdRateUsed = 0;
    let countTowardRialCap = false;
    let countTowardOwnerDailyCap = false;

    if (input.route === AiRoute.ANTHROPIC_API) {
      const price = await this.tokenPricing.price({
        tenantId: input.tenantId,
        provider: input.provider,
        model: input.model,
        inputTokens,
        outputTokens,
        cachedTokens,
      });
      costUsd = price.costUsd;
      priceRial = price.priceRial;
      usdRateUsed = price.usdToTomanRate;
      countTowardRialCap = true;
    } else if (input.route === AiRoute.CLAUDE_CODE_OWNER) {
      // Nominal only — never charged in Rial (outside the cap by design).
      costUsd = input.nominalCostUsd ?? 0;
      priceRial = 0n;
      usdRateUsed = 0;
      countTowardOwnerDailyCap = true;
    } else {
      // OLLAMA (route 3): record only.
      costUsd = 0;
      priceRial = 0n;
      usdRateUsed = 0;
    }

    const rialBoundary = getQuotaPeriodBoundary(QuotaPeriod.MONTHLY, now);
    const ownerBoundary = getQuotaPeriodBoundary(QuotaPeriod.DAILY, now);

    try {
      return await this.prisma.$transaction(async (tx) => {
        let rialCounter: RawCounterRow | null = null;
        let ownerCounter: RawCounterRow | null = null;

        let rialQuotaRow: { limitRial: bigint; hardStop: boolean; warnAtPercent: number; isActive: boolean } | null = null;
        if (countTowardRialCap) {
          rialCounter = await this.incrementCounterAtomic(
            tx,
            input.tenantId,
            QuotaPeriod.MONTHLY,
            rialBoundary,
            priceRial,
            BigInt(inputTokens + outputTokens + cachedTokens),
          );
          rialQuotaRow = await tx.aiQuota.findUnique({
            where: { tenantId_period: { tenantId: input.tenantId, period: QuotaPeriod.MONTHLY } },
            select: { limitRial: true, hardStop: true, warnAtPercent: true, isActive: true },
          });
        }
        if (countTowardOwnerDailyCap) {
          ownerCounter = await this.incrementCounterAtomic(
            tx,
            input.tenantId,
            QuotaPeriod.DAILY,
            ownerBoundary,
            0n,
            BigInt(inputTokens + outputTokens),
          );
        }

        const usageRecord = await tx.usageRecord.create({
          data: {
            tenantId: input.tenantId,
            subjectRef: input.subjectRef ?? null,
            route: input.route,
            feature: input.feature,
            unit: input.unit ?? null,
            provider: input.provider,
            model: input.model,
            modelTier: input.modelTier ?? 'standard',
            inputTokens,
            outputTokens,
            cachedTokens,
            costUsd,
            priceRial,
            usdRateUsed,
            latencyMs: input.latencyMs ?? null,
            status: 'OK',
            idempotencyKey: input.idempotencyKey ?? null,
            installationId: input.installationId ?? null,
          },
        });

        return {
          usageRecord,
          quota: rialCounter
            ? this.toRialQuotaStatus(rialCounter, QuotaPeriod.MONTHLY, rialQuotaRow)
            : null,
          ownerDailyCap: ownerCounter
            ? {
                periodStart: ownerCounter.periodStart,
                periodEnd: ownerCounter.periodEnd,
                limit: DEFAULT_OWNER_DAILY_CALL_CAP,
                used: ownerCounter.callCount,
                allowed: ownerCounter.callCount < DEFAULT_OWNER_DAILY_CALL_CAP,
              }
            : null,
          deduped: false,
        };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        input.idempotencyKey
      ) {
        const existing = await this.prisma.usageRecord.findUnique({
          where: { tenantId_idempotencyKey: { tenantId: input.tenantId, idempotencyKey: input.idempotencyKey } },
        });
        if (existing) {
          return { usageRecord: existing, quota: null, ownerDailyCap: null, deduped: true };
        }
      }
      throw error;
    }
  }

  // ──────────────────────────────────────────────────────── failed / rejected

  /**
   * Writes exactly one UsageRecord for a call that did NOT succeed
   * (PROVIDER_ERROR, QUOTA_EXCEEDED, REJECTED). No counter is touched —
   * nothing was consumed. Idempotency-safe the same way chargeSuccess() is:
   * a retry with the same key returns the original row.
   */
  async recordFailure(input: MeterFailureInput): Promise<{ usageRecord: UsageRecord; deduped: boolean }> {
    this.assertOwnerRouteSubject(input.route, input.subjectRef, input.tenantId);

    try {
      const usageRecord = await this.prisma.usageRecord.create({
        data: {
          tenantId: input.tenantId,
          subjectRef: input.subjectRef ?? null,
          route: input.route,
          feature: input.feature,
          unit: input.unit ?? null,
          provider: input.provider,
          model: input.model,
          modelTier: input.modelTier ?? 'standard',
          inputTokens: input.inputTokens ?? 0,
          outputTokens: input.outputTokens ?? 0,
          cachedTokens: input.cachedTokens ?? 0,
          costUsd: 0,
          priceRial: 0n,
          usdRateUsed: 0,
          latencyMs: input.latencyMs ?? null,
          status: input.status,
          errorCode: input.errorCode ?? null,
          idempotencyKey: input.idempotencyKey ?? null,
          installationId: input.installationId ?? null,
        },
      });
      return { usageRecord, deduped: false };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        input.idempotencyKey
      ) {
        const existing = await this.prisma.usageRecord.findUnique({
          where: { tenantId_idempotencyKey: { tenantId: input.tenantId, idempotencyKey: input.idempotencyKey } },
        });
        if (existing) {
          return { usageRecord: existing, deduped: true };
        }
      }
      throw error;
    }
  }

  // ───────────────────────────────────────────────────────────── internals

  /**
   * 🔴 Owner-only enforcement, DEFENSE IN DEPTH. `RouteResolverService` is
   * the primary gate (it must never hand out CLAUDE_CODE_OWNER to the wrong
   * subject/tenant), but a bug that hands Saeed's personal Claude Code
   * subscription to a customer is expensive enough that metering checks
   * again at the point of charge, independently, rather than trusting the
   * caller did it right. Card ۳۳: calls the SAME `isOwnerRouteAllowed`
   * the resolver uses (one module, two consumers — not a re-implemented
   * copy that could drift), so a non-owner subject in Saeed's own org
   * (`AI_HUB_HOME_TENANT_IDS`) is charged here too, while every external
   * tenant keeps the unchanged owner-only `403`. Unset/empty envs mean
   * NOBODY passes, never "everybody passes".
   */
  private assertOwnerRouteSubject(route: AiRoute, subjectRef: string | null | undefined, tenantId: string): void {
    if (route !== AiRoute.CLAUDE_CODE_OWNER) {
      return;
    }
    if (!isOwnerRouteAllowed(subjectRef, tenantId)) {
      throw new Error(
        'MeteringService: refusing to charge CLAUDE_CODE_OWNER for a subject/tenant that is neither ' +
          'the owner nor a home tenant — this must have been caught by RouteResolverService already; ' +
          'treat this as a bug upstream.',
      );
    }
  }

  private async incrementCounterAtomic(
    tx: Prisma.TransactionClient,
    tenantId: string,
    period: QuotaPeriod,
    boundary: { start: Date; end: Date },
    priceRialDelta: bigint,
    tokensDelta: bigint,
  ): Promise<RawCounterRow> {
    // Single INSERT .. ON CONFLICT DO UPDATE: Postgres serializes concurrent
    // upserts on the same conflict target at the row level, so this is
    // atomic in one round trip — no separate read-modify-write, no
    // "max + 1" race (PLAN.md §۴ trap ۵). `id` is supplied here because
    // Prisma's `@default(cuid())` is a client-side default that raw SQL
    // doesn't get for free; a plain UUID is fine, the column has no format
    // constraint.
    const rows = await tx.$queryRaw<RawCounterRow[]>(Prisma.sql`
      INSERT INTO "AiQuotaCounter"
        ("id", "tenantId", "period", "periodStart", "periodEnd", "usedRial", "usedTokens", "callCount", "updatedAt")
      VALUES
        (${randomUUID()}, ${tenantId}, ${period}::"QuotaPeriod", ${boundary.start}, ${boundary.end}, ${priceRialDelta}, ${tokensDelta}, 1, now())
      ON CONFLICT ("tenantId", "period", "periodStart")
      DO UPDATE SET
        "usedRial" = "AiQuotaCounter"."usedRial" + EXCLUDED."usedRial",
        "usedTokens" = "AiQuotaCounter"."usedTokens" + EXCLUDED."usedTokens",
        "callCount" = "AiQuotaCounter"."callCount" + 1,
        "updatedAt" = now()
      RETURNING "usedRial", "usedTokens", "callCount", "periodStart", "periodEnd"
    `);
    const row = rows[0];
    return {
      usedRial: BigInt(row.usedRial),
      usedTokens: BigInt(row.usedTokens),
      callCount: row.callCount,
      periodStart: row.periodStart,
      periodEnd: row.periodEnd,
    };
  }

  private toRialQuotaStatus(
    counter: RawCounterRow,
    period: QuotaPeriod,
    quotaRow: { limitRial: bigint; hardStop: boolean; warnAtPercent: number; isActive: boolean } | null,
  ): RialQuotaStatus {
    const usedRial = BigInt(counter.usedRial);
    const limitRial = quotaRow?.isActive ? quotaRow.limitRial : null;
    const hardStop = quotaRow?.hardStop ?? false;
    const warnAtPercent = quotaRow?.warnAtPercent ?? 80;
    const remainingRial = limitRial !== null ? limitRial - usedRial : null;
    const allowed = limitRial === null || !hardStop || usedRial < limitRial;
    const warn = limitRial !== null && limitRial > 0n ? Number((usedRial * 100n) / limitRial) >= warnAtPercent : false;

    return { period, periodStart: counter.periodStart, periodEnd: counter.periodEnd, limitRial, usedRial, remainingRial, warnAtPercent, warn, hardStop, allowed };
  }
}
