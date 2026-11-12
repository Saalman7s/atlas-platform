import { randomUUID } from 'node:crypto';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AiRoute, UsageRecord } from '@prisma/ai-print-client';
import { PrismaService } from '../../prisma/prisma.service';
import { MeteringService } from '../../metering/metering.service';
import { AuthTenant } from '../../auth/current-tenant.decorator';
import { RouteResolverService } from '../routing/route-resolver.service';
import { AiHubAdapter, AiHubAdapterRegistry, AiHubGenerateRequest, AiHubGenerateResult } from '../adapters/contract';
import { GenerateDto } from './dto/generate.dto';
import {
  OwnerRouteConcurrencyException,
  ProviderErrorException,
  QuotaExceededException,
} from './generate.exceptions';
import {
  ROUTE_DEFAULT_MODEL,
  ROUTE_DEFAULT_PROVIDER,
  serializeOwnerDailyCap,
  serializeRialQuota,
} from './generate-response.util';
import { DEFAULT_STATION_ID, isStationAwareAdapter, OwnerRouteLockService } from './owner-route-lock.service';
import { StationPoolService } from '../stations/station-pool.service';
import { POOL_STATION_SELECTOR } from '../stations/station-registry';
import {
  AdapterStreamOutcome,
  consumeAdapterStreamAttempt,
  isRetryableStationQuotaFailure,
} from '../stations/consume-adapter-stream';
import { resolveCooldownUntil } from '../stations/cooldown';
import { AllStationsExhaustedException } from '../stations/station-pool.exceptions';

export interface GenerateContext {
  tenant: AuthTenant;
  subjectRef: string | null;
  idempotencyKey: string | null;
  body: GenerateDto;
}

/**
 * `POST /v1/generate` business logic (card ۴). The controller is a thin
 * HTTP shell around this — everything that has to be provably correct
 * (idempotency, quota enforcement, the route ۱ concurrency lock) lives
 * here so it can be reasoned about without the HTTP layer in the way.
 */
@Injectable()
export class GenerateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metering: MeteringService,
    private readonly routeResolver: RouteResolverService,
    private readonly adapters: AiHubAdapterRegistry,
    private readonly ownerLock: OwnerRouteLockService,
    private readonly stationPool: StationPoolService,
  ) {}

  async generate(ctx: GenerateContext): Promise<Record<string, unknown>> {
    const requestId = randomUUID();
    const { tenant, subjectRef, idempotencyKey, body } = ctx;

    // ── idempotent replay, checked BEFORE route resolution or any quota
    // read — a retry of an ORIGINALLY-successful call must still return
    // 200 even if the tenant is over quota *now* (the quota moved on only
    // because of calls that happened after the original one). Skipped
    // entirely for estimateOnly: an estimate never writes a UsageRecord in
    // the first place, so there is nothing to replay.
    if (idempotencyKey && !body.estimateOnly) {
      const existing = await this.prisma.usageRecord.findUnique({
        where: { tenantId_idempotencyKey: { tenantId: tenant.id, idempotencyKey } },
      });
      if (existing) {
        return this.respondFromExisting(existing, requestId);
      }
    }

    // Card ۲۶b: `body.route` is the app's explicit selection — see
    // `chat.service.ts`'s identical call for the full reasoning.
    const resolved = await this.routeResolver.resolveRoute({
      tenantId: tenant.id,
      subjectRef,
      requestedRoute: body.route,
    });
    const route = resolved.route;
    const provider = ROUTE_DEFAULT_PROVIDER[route];
    // 🔴 Card ۱۸: same station overload as `ChatDto.model` — see that
    // field's doc comment on `chat/dto/chat.dto.ts`.
    //
    // 🔴 Card ۳۵: same "pool vs explicit" rule as `chat.service.ts` — see
    // that file's identical block for the full reasoning. `model` here is
    // a placeholder for pool mode, overwritten per-attempt in
    // `runOwnerRouteCall` once a real station is known.
    let isPoolMode = false;
    let explicitStation: string | null = null;
    let model: string;
    if (route === AiRoute.CLAUDE_CODE_OWNER) {
      const requested = body.model || null;
      const poolConfigured = this.stationPool.listForRoute(route).length > 0;
      if (poolConfigured && (!requested || requested === POOL_STATION_SELECTOR)) {
        isPoolMode = true;
        model = ROUTE_DEFAULT_MODEL[route];
      } else {
        explicitStation = requested ?? DEFAULT_STATION_ID;
        model = explicitStation;
      }
    } else if (route === AiRoute.OLLAMA && body.model) {
      // SMO-M57: route ۳ honours the model the app picked
      // (`<station>/<model>`, e.g. `bonyad1/gemma3:latest` — see
      // `ollama-adapter.module.ts`), else the grant's / route default.
      model = body.model;
    } else {
      model = resolved.model ?? ROUTE_DEFAULT_MODEL[route];
    }
    const unit = body.unit ?? null;
    const modelTier = body.modelTier ?? 'standard';

    const adapterRequest: AiHubGenerateRequest = {
      tenantId: tenant.id,
      subjectRef,
      feature: body.feature,
      unit,
      modelTier,
      model,
      messages: body.input.messages.map((m) => ({ role: m.role, content: m.content })),
      maxOutputTokens: body.maxOutputTokens,
    };

    if (body.estimateOnly) {
      return this.handleEstimate({ tenant, route, provider, model, adapterRequest, requestId });
    }

    return this.handleRealCall({
      tenant,
      subjectRef,
      route,
      provider,
      model,
      isPoolMode,
      explicitStation,
      modelTier,
      unit,
      feature: body.feature,
      adapterRequest,
      idempotencyKey,
      requestId,
    });
  }

  // ─────────────────────────────────────────────────────────── estimateOnly

  private async handleEstimate(args: {
    tenant: AuthTenant;
    route: AiRoute;
    provider: string;
    model: string;
    adapterRequest: AiHubGenerateRequest;
    requestId: string;
  }): Promise<Record<string, unknown>> {
    const { tenant, route, provider, model, adapterRequest, requestId } = args;

    // Route ۱ is never Rial-priced and has no meaningful price estimate —
    // and actually invoking the real Claude Code CLI just to produce one
    // would itself be the "consumption" estimateOnly promises not to do.
    if (route === AiRoute.CLAUDE_CODE_OWNER) {
      const estimate = await this.metering.estimate({ tenantId: tenant.id, route, provider, model });
      return {
        requestId,
        output: { text: null },
        usage: {
          inputTokens: 0,
          outputTokens: 0,
          cachedTokens: 0,
          costUsd: estimate.costUsd,
          priceRial: estimate.priceRial.toString(),
          provider,
          model,
        },
        quota: null,
        route,
      };
    }

    const result = await this.callAdapterForEstimate(route, adapterRequest, requestId);
    const estimate = await this.metering.estimate({
      tenantId: tenant.id,
      route,
      provider,
      model,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      cachedTokens: result.usage.cachedTokens,
    });

    const quota =
      route === AiRoute.ANTHROPIC_API
        ? serializeRialQuota(await this.metering.precheckRialQuota(tenant.id))
        : null;

    return {
      requestId,
      output: { text: result.text },
      usage: {
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        cachedTokens: result.usage.cachedTokens ?? 0,
        costUsd: estimate.costUsd,
        priceRial: estimate.priceRial.toString(),
        provider,
        model,
      },
      quota,
      route,
    };
  }

  private async callAdapterForEstimate(
    route: AiRoute,
    req: AiHubGenerateRequest,
    requestId: string,
  ): Promise<AiHubGenerateResult> {
    const adapter = this.adapters.resolveForRoute(route);
    if (!adapter) {
      throw new ProviderErrorException({ message: `no ai-hub adapter registered for route ${route}`, requestId });
    }
    try {
      return await adapter.generate(req);
    } catch (error) {
      throw new ProviderErrorException({
        message: error instanceof Error ? error.message : String(error),
        requestId,
      });
    }
  }

  // ───────────────────────────────────────────────────────────── real call

  private async handleRealCall(args: {
    tenant: AuthTenant;
    subjectRef: string | null;
    route: AiRoute;
    provider: string;
    model: string;
    /** Card ۳۵: pool/explicit station selection — see `generate()`'s doc
     * comment on the shared block that computes these. */
    isPoolMode: boolean;
    explicitStation: string | null;
    modelTier: string;
    unit: string | null;
    feature: string;
    adapterRequest: AiHubGenerateRequest;
    idempotencyKey: string | null;
    requestId: string;
  }): Promise<Record<string, unknown>> {
    const {
      tenant,
      subjectRef,
      route,
      provider,
      model,
      isPoolMode,
      explicitStation,
      modelTier,
      unit,
      feature,
      adapterRequest,
      idempotencyKey,
      requestId,
    } = args;

    // ── pre-checks, BEFORE any provider call — reject up front instead of
    // spending a call that would just be thrown away (MeteringService's
    // own documented design intent).
    if (route === AiRoute.ANTHROPIC_API) {
      const quota = await this.metering.precheckRialQuota(tenant.id);
      if (!quota.allowed) {
        await this.metering.recordFailure({
          tenantId: tenant.id,
          subjectRef,
          route,
          feature,
          unit,
          provider,
          model,
          modelTier,
          status: 'QUOTA_EXCEEDED',
          errorCode: 'quota_exceeded',
          idempotencyKey,
        });
        throw new QuotaExceededException({ quota: serializeRialQuota(quota), requestId });
      }
    } else if (route === AiRoute.CLAUDE_CODE_OWNER) {
      const cap = await this.metering.precheckOwnerDailyCap(tenant.id);
      if (!cap.allowed) {
        await this.metering.recordFailure({
          tenantId: tenant.id,
          subjectRef,
          route,
          feature,
          unit,
          provider,
          model,
          modelTier,
          status: 'QUOTA_EXCEEDED',
          errorCode: 'owner_daily_cap_exceeded',
          idempotencyKey,
        });
        throw new QuotaExceededException({ quota: serializeOwnerDailyCap(cap), requestId });
      }
    }

    const adapter = this.adapters.resolveForRoute(route);
    if (!adapter) {
      await this.metering.recordFailure({
        tenantId: tenant.id,
        subjectRef,
        route,
        feature,
        unit,
        provider,
        model,
        modelTier,
        status: 'PROVIDER_ERROR',
        errorCode: 'no_adapter_registered',
        idempotencyKey,
      });
      throw new ProviderErrorException({ message: `no ai-hub adapter registered for route ${route}`, requestId });
    }

    // 🔴 Card ۱۸: unknown station ⇒ typed 400 before any lock/provider call
    // — same guard as `chat.service.ts`, see its doc comment. Card ۳۵:
    // skipped in pool mode, same "never inject 'pool' into isKnownStation"
    // rule as `chat.service.ts`.
    if (explicitStation && isStationAwareAdapter(adapter) && !adapter.isKnownStation(explicitStation)) {
      throw new HttpException(
        { error: 'unknown_station', message: `unknown Claude Code station "${explicitStation}"`, requestId },
        HttpStatus.BAD_REQUEST,
      );
    }

    const startedAt = Date.now();
    let result: AiHubGenerateResult;
    let effectiveModel = model;
    try {
      if (route === AiRoute.CLAUDE_CODE_OWNER) {
        // Card ۳۵: moved off `adapter.generate()` — that convenience method
        // (`ClaudeRunnerAdapter.generate()`) discards the structured error
        // `code` a `station_quota_exhausted` failure needs to be
        // detectable at all, collapsing it into a bare `Error(message)`.
        // `runOwnerRouteCall` consumes `adapter.stream()` directly instead
        // (same contract every adapter already implements), buffering text
        // internally exactly like `generate()` did — nothing partial is
        // ever exposed here (this endpoint is not SSE), so pool failover
        // is always safe regardless of how much text a failed attempt
        // produced before erroring.
        const owner = await this.runOwnerRouteCall({
          adapter,
          adapterRequestBase: adapterRequest,
          isPoolMode,
          explicitStation,
          meterArgsBase: { tenantId: tenant.id, subjectRef, route, feature, unit, provider, modelTier, idempotencyKey },
          requestId,
        });
        result = owner.result;
        effectiveModel = owner.model;
      } else {
        result = await adapter.generate(adapterRequest);
      }
    } catch (error) {
      if (error instanceof OwnerRouteConcurrencyException || error instanceof AllStationsExhaustedException) {
        throw error; // already recorded above
      }
      await this.metering.recordFailure({
        tenantId: tenant.id,
        subjectRef,
        route,
        feature,
        unit,
        provider,
        model: effectiveModel,
        modelTier,
        status: 'PROVIDER_ERROR',
        errorCode: 'provider_error',
        idempotencyKey,
      });
      throw new ProviderErrorException({
        message: error instanceof Error ? error.message : String(error),
        requestId,
      });
    }
    const latencyMs = Date.now() - startedAt;

    const charge = await this.metering.chargeSuccess({
      tenantId: tenant.id,
      subjectRef,
      route,
      feature,
      unit,
      provider,
      model: effectiveModel,
      modelTier,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      cachedTokens: result.usage.cachedTokens,
      nominalCostUsd: route === AiRoute.CLAUDE_CODE_OWNER ? result.usage.costUsd : undefined,
      idempotencyKey,
      latencyMs,
    });

    const quotaPayload = charge.quota
      ? serializeRialQuota(charge.quota)
      : charge.ownerDailyCap
        ? serializeOwnerDailyCap(charge.ownerDailyCap)
        : null;

    return {
      requestId,
      output: { text: result.text },
      usage: {
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        cachedTokens: result.usage.cachedTokens ?? 0,
        costUsd: charge.usageRecord.costUsd,
        priceRial: charge.usageRecord.priceRial.toString(),
        provider,
        model: effectiveModel,
      },
      quota: quotaPayload,
      route,
    };
  }

  // ───────────────────────────────────────── route ۱ — station pool (card ۳۵)

  /**
   * Explicit-station OR pool-mode owner-route call, non-streaming. Returns
   * the ACTUAL station used (`model`) alongside the result, because card
   * ۳۵'s exactly-one-`UsageRecord` rule means the caller's eventual
   * `chargeSuccess` must name whichever station REALLY answered, not the
   * placeholder computed in `generate()` before any attempt ran.
   *
   * Throws `OwnerRouteConcurrencyException`/`AllStationsExhaustedException`
   * for the two typed non-success outcomes (already `recordFailure`d here,
   * same as `chat.service.ts`'s identical pool chain); any OTHER adapter
   * failure is a plain `Error` (the exact shape `adapter.generate()` used
   * to throw), left for `handleRealCall`'s existing catch block to record
   * and wrap as `ProviderErrorException` — unchanged by this card.
   */
  private async runOwnerRouteCall(args: {
    adapter: AiHubAdapter;
    adapterRequestBase: AiHubGenerateRequest;
    isPoolMode: boolean;
    explicitStation: string | null;
    meterArgsBase: {
      tenantId: string;
      subjectRef: string | null;
      route: AiRoute;
      feature: string;
      unit: string | null;
      provider: string;
      modelTier: string;
      idempotencyKey: string | null;
    };
    requestId: string;
  }): Promise<{ model: string; result: AiHubGenerateResult }> {
    const { adapter, adapterRequestBase, isPoolMode, explicitStation, meterArgsBase, requestId } = args;

    if (!isPoolMode) {
      // Explicit station (or the single-station default) — exactly one
      // attempt, no failover, same as today's behaviour byte-for-byte in
      // outcome (only the internal mechanism — stream vs generate() —
      // changed, see this method's doc comment).
      const station = explicitStation ?? DEFAULT_STATION_ID;
      const lockOutcome = await this.ownerLock.runExclusive(station, () =>
        consumeAdapterStreamAttempt({
          adapter,
          adapterRequest: { ...adapterRequestBase, model: station },
          signal: new AbortController().signal,
        }),
      );
      if (!lockOutcome.acquired) {
        await this.metering.recordFailure({ ...meterArgsBase, model: station, status: 'REJECTED', errorCode: 'route_concurrency_limit' });
        throw new OwnerRouteConcurrencyException(requestId);
      }
      const outcome = lockOutcome.result;
      if (outcome.errorCode && outcome.errorCode !== 'aborted') {
        throw new Error(outcome.errorMessage ?? outcome.errorCode);
      }
      return { model: station, result: toGenerateResult(outcome) };
    }

    // Pool mode — pick/lock/retry exactly like `chat.service.ts`'s
    // `runPoolChain`, minus the SSE subject (nothing is streamed to a
    // caller here, so there is no "invisible to the user" concern at all —
    // every candidate's attempt is fully internal until this method
    // returns or throws).
    let excluded: string[] = [];
    let exhaustedDueToBusy = false;

    while (true) {
      const station = await this.stationPool.pick(meterArgsBase.route, excluded);
      if (!station) {
        if (exhaustedDueToBusy) {
          await this.metering.recordFailure({ ...meterArgsBase, model: 'pool', status: 'REJECTED', errorCode: 'route_concurrency_limit' });
          throw new OwnerRouteConcurrencyException(requestId);
        }
        const nearest = await this.stationPool.nearestUnavailableUntil(meterArgsBase.route);
        await this.metering.recordFailure({ ...meterArgsBase, model: 'pool', status: 'QUOTA_EXCEEDED', errorCode: 'all_stations_exhausted' });
        throw new AllStationsExhaustedException({ unavailableUntil: nearest, requestId });
      }

      const lockOutcome = await this.ownerLock.runExclusive(station.id, () =>
        consumeAdapterStreamAttempt({
          adapter,
          adapterRequest: { ...adapterRequestBase, model: station.id },
          signal: new AbortController().signal,
        }),
      );

      if (!lockOutcome.acquired) {
        exhaustedDueToBusy = true;
        excluded = [...excluded, station.id];
        continue;
      }

      const outcome = lockOutcome.result;
      if (isRetryableStationQuotaFailure(outcome)) {
        await this.stationPool.markCooldown(station.id, resolveCooldownUntil(outcome.errorMessage), 'quota_exhausted');
        excluded = [...excluded, station.id];
        continue;
      }

      await this.stationPool.markUsed(station.id);
      if (outcome.errorCode && outcome.errorCode !== 'aborted') {
        throw new Error(outcome.errorMessage ?? outcome.errorCode);
      }
      return { model: station.id, result: toGenerateResult(outcome) };
    }
  }

  // ───────────────────────────────────────────────────── idempotent replay

  /**
   * A retry with the same `Idempotency-Key` returns the ORIGINAL row's
   * numbers and never re-touches the provider or a counter — a true
   * zero-cost short-circuit, not "call the provider again and hope the
   * counters stay consistent". The one thing it cannot reconstruct is the
   * original `output.text`: `UsageRecord` deliberately has no column for
   * it (it is billing/audit data, not a chat transcript — that is
   * `ChatMessage.content` in the smart-org schema, card ۸/۵'s concern).
   */
  private respondFromExisting(record: UsageRecord, requestId: string): Record<string, unknown> {
    switch (record.status) {
      case 'OK':
        return {
          requestId,
          output: { text: null },
          usage: {
            inputTokens: record.inputTokens,
            outputTokens: record.outputTokens,
            cachedTokens: record.cachedTokens,
            costUsd: record.costUsd,
            priceRial: record.priceRial.toString(),
            provider: record.provider,
            model: record.model,
          },
          quota: null,
          route: record.route,
          idempotentReplay: true,
        };
      case 'QUOTA_EXCEEDED':
        throw new QuotaExceededException({ quota: null, requestId });
      case 'REJECTED':
        throw new OwnerRouteConcurrencyException(requestId);
      case 'PROVIDER_ERROR':
      default:
        throw new ProviderErrorException({
          message: `replay of a previously failed call (status=${record.status})`,
          requestId,
        });
    }
  }
}

/** `AdapterStreamOutcome` (card ۳۵'s shared stream-consumption utility) →
 * the `AiHubGenerateResult` shape this file's callers already expect —
 * `adapter.generate()`'s own return shape, for a successful/aborted
 * outcome (a non-retryable error is thrown by the caller before this is
 * ever reached — see `runOwnerRouteCall`'s doc comment). */
function toGenerateResult(outcome: AdapterStreamOutcome): AiHubGenerateResult {
  return {
    text: outcome.text,
    usage: {
      inputTokens: outcome.inputTokens,
      outputTokens: outcome.outputTokens,
      cachedTokens: outcome.cachedTokens,
      costUsd: outcome.nominalCostUsd,
    },
  };
}
