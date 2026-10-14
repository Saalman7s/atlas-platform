import { randomUUID } from 'node:crypto';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AiRoute, UsageRecord } from '@prisma/ai-print-client';
import { PrismaService } from '../../prisma/prisma.service';
import { MeteringService } from '../../metering/metering.service';
import { AuthTenant } from '../../auth/current-tenant.decorator';
import { RouteResolverService } from '../routing/route-resolver.service';
import { AiHubAdapterRegistry, AiHubGenerateRequest, AiHubGenerateResult } from '../adapters/contract';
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
    const model =
      route === AiRoute.CLAUDE_CODE_OWNER && body.model ? body.model : (resolved.model ?? ROUTE_DEFAULT_MODEL[route]);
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
    modelTier: string;
    unit: string | null;
    feature: string;
    adapterRequest: AiHubGenerateRequest;
    idempotencyKey: string | null;
    requestId: string;
  }): Promise<Record<string, unknown>> {
    const { tenant, subjectRef, route, provider, model, modelTier, unit, feature, adapterRequest, idempotencyKey, requestId } =
      args;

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
    // — same guard as `chat.service.ts`, see its doc comment.
    const station = route === AiRoute.CLAUDE_CODE_OWNER ? (model || DEFAULT_STATION_ID) : null;
    if (station && isStationAwareAdapter(adapter) && !adapter.isKnownStation(station)) {
      throw new HttpException(
        { error: 'unknown_station', message: `unknown Claude Code station "${station}"`, requestId },
        HttpStatus.BAD_REQUEST,
      );
    }

    const startedAt = Date.now();
    let result: AiHubGenerateResult;
    try {
      if (route === AiRoute.CLAUDE_CODE_OWNER) {
        // 🔴 Concurrency ۱, held for the full duration of this call —
        // card ۴'s own requirement, handed over from card ۳. Per-station
        // scope (card ۱۸): `station` is non-null whenever route is
        // CLAUDE_CODE_OWNER (computed above), so the `!` is safe.
        const outcome = await this.ownerLock.runExclusive(station!, () => adapter.generate(adapterRequest));
        if (!outcome.acquired) {
          await this.metering.recordFailure({
            tenantId: tenant.id,
            subjectRef,
            route,
            feature,
            unit,
            provider,
            model,
            modelTier,
            status: 'REJECTED',
            errorCode: 'route_concurrency_limit',
            idempotencyKey,
          });
          throw new OwnerRouteConcurrencyException(requestId);
        }
        result = outcome.result;
      } else {
        result = await adapter.generate(adapterRequest);
      }
    } catch (error) {
      if (error instanceof OwnerRouteConcurrencyException) {
        throw error; // already recorded above
      }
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
      model,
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
        model,
      },
      quota: quotaPayload,
      route,
    };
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
