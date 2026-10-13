import { randomUUID } from 'node:crypto';
import type { Socket } from 'node:net';
import { Injectable, Logger } from '@nestjs/common';
import { Observable, ReplaySubject } from 'rxjs';
import { map } from 'rxjs/operators';
import { MessageEvent } from '@nestjs/common';
import { AiRoute, UsageRecord } from '@prisma/ai-print-client';
import { PrismaService } from '../../prisma/prisma.service';
import { MeteringService } from '../../metering/metering.service';
import { AuthTenant } from '../../auth/current-tenant.decorator';
import { RouteResolverService } from '../routing/route-resolver.service';
import {
  AiHubAdapter,
  AiHubAdapterRegistry,
  AiHubEvent,
  AiHubGenerateRequest,
} from '../adapters/contract';
import { ChatDto } from './dto/chat.dto';
import {
  OwnerRouteConcurrencyException,
  ProviderErrorException,
  QuotaExceededException,
} from '../generate/generate.exceptions';
import {
  ROUTE_DEFAULT_MODEL,
  ROUTE_DEFAULT_PROVIDER,
  serializeOwnerDailyCap,
  serializeRialQuota,
} from '../generate/generate-response.util';
import { OwnerRouteLockService } from '../generate/owner-route-lock.service';

export interface ChatContext {
  tenant: AuthTenant;
  subjectRef: string | null;
  idempotencyKey: string | null;
  body: ChatDto;
  /** The raw request's TCP socket — see `chat.controller.ts`'s doc comment
   * for why this (not Nest's own SSE-observable teardown) is the reliable
   * client-disconnect signal in this app. */
  socket: Socket;
}

/**
 * Per-stream token/outcome bookkeeping, accumulated as `AiHubEvent`s arrive
 * and finalised into exactly one `UsageRecord` once the stream ends — see
 * the card ۵ 🔴 rule: the aborted case is NOT a reason to skip the record.
 */
interface StreamAccumulator {
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  outputText: string;
  usageSeenFromAdapter: boolean;
  nominalCostUsd?: number;
  aborted: boolean;
  /** Set only for a genuine provider failure — NOT for a client-initiated abort. */
  providerErrorMessage: string | null;
}

/**
 * `POST /v1/chat` business logic (card ۵). Same composition as
 * `GenerateService` (card ۴) — same injected services, same pre-checks,
 * same 402/403/502 exception shapes — copied and adapted for SSE streaming
 * rather than retyped from scratch, per `CHAT_GATEWAY_PLAN.md` §۱ and the
 * worker contract's "copy, don't retype" rule.
 *
 * Everything that must happen BEFORE any byte of the SSE response is sent
 * (idempotent replay of a failed call, route resolution, quota/cap
 * pre-checks, adapter lookup, and — for route ۱ — the concurrency-۱ lock
 * accept/reject decision) runs to completion and either throws a plain
 * `HttpException` or returns the `Observable<MessageEvent>` — never both.
 * Nest's SSE machinery (`RouterResponseController.sse()`) only commits
 * `Content-Type: text/event-stream` once it has an Observable to subscribe
 * to, so a thrown exception before that point is handled by the normal
 * exception filter as plain JSON — exactly the card's "402/403 are plain
 * JSON, not SSE" rule, with no reliance on timing inside Nest's SSE writer.
 */
@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly metering: MeteringService,
    private readonly routeResolver: RouteResolverService,
    private readonly adapters: AiHubAdapterRegistry,
    private readonly ownerLock: OwnerRouteLockService,
  ) {}

  async chat(ctx: ChatContext): Promise<Observable<MessageEvent>> {
    const requestId = randomUUID();
    const { tenant, subjectRef, idempotencyKey, body, socket } = ctx;

    // ── idempotent replay, BEFORE route resolution or any quota read — same
    // reasoning as GenerateService: a retry of an ORIGINALLY-successful (or
    // originally-failed) call must reproduce that outcome, not re-evaluate
    // quota as it stands now.
    if (idempotencyKey) {
      const existing = await this.prisma.usageRecord.findUnique({
        where: { tenantId_idempotencyKey: { tenantId: tenant.id, idempotencyKey } },
      });
      if (existing) {
        return this.replayExisting(existing, requestId);
      }
    }

    const resolved = await this.routeResolver.resolveRoute({ tenantId: tenant.id, subjectRef });
    const route = resolved.route;
    const provider = ROUTE_DEFAULT_PROVIDER[route];
    const model = resolved.model ?? ROUTE_DEFAULT_MODEL[route];
    const unit = body.unit ?? null;
    const modelTier = body.modelTier ?? 'standard';
    const feature = body.feature;

    const baseAdapterRequest: AiHubGenerateRequest = {
      tenantId: tenant.id,
      subjectRef,
      feature,
      unit,
      modelTier,
      model,
      messages: body.input.messages.map((m) => ({ role: m.role, content: m.content })),
      maxOutputTokens: body.maxOutputTokens,
    };
    // `providerSessionId` is not part of `contract.ts`'s `AiHubGenerateRequest`
    // (card ۴ shipped before this card needed it) — attached as an additive,
    // duck-typed property instead of editing that file. See `chat.dto.ts`'s
    // doc comment and this card's report.
    const adapterRequest: AiHubGenerateRequest & { providerSessionId?: string } = {
      ...baseAdapterRequest,
      providerSessionId: body.providerSessionId,
    };

    // ── pre-checks, BEFORE any provider call or SSE header commit — same
    // ordering and same failure recording as GenerateService.handleRealCall.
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

    const meterArgs = { tenantId: tenant.id, subjectRef, route, feature, unit, provider, model, modelTier, idempotencyKey };

    if (route === AiRoute.CLAUDE_CODE_OWNER) {
      return this.streamOwnerRoute({ adapter, adapterRequest, requestId, meterArgs, socket });
    }

    return this.streamUnlockedRoute({ adapter, adapterRequest, route, requestId, meterArgs, socket });
  }

  // ───────────────────────────────────────── route ۱ — concurrency-۱ lock

  /**
   * 🔴 Holds the route-۱ advisory lock (`OwnerRouteLockService`) for the
   * WHOLE stream, not just until the first byte — card ۵'s explicit
   * requirement. `task` (per the card's own hint) IS the full adapter-stream
   * consumption; the transaction backing the lock stays open for exactly as
   * long as that consumption runs, releasing only when the stream ends
   * (done, error, or abort).
   *
   * Accept/reject has to be known BEFORE any Observable is returned (so a
   * rejection is plain JSON `429`, not an SSE event) — but `runExclusive()`
   * only resolves once `task` finishes, which for a stream is "whenever the
   * whole conversation ends", far too late to gate the HTTP response. The
   * fix: `task`'s FIRST action, as soon as it starts running (i.e. the lock
   * is already held), signals a small side-channel promise — that signal
   * alone tells the caller "acquired", without waiting for the stream to
   * finish. If the lock was NOT acquired, `task` never runs at all and
   * `runExclusive()` itself resolves to `{ acquired: false }` almost
   * immediately, which is what the `Promise.race` below picks up instead.
   */
  private async streamOwnerRoute(args: {
    adapter: AiHubAdapter;
    adapterRequest: AiHubGenerateRequest;
    requestId: string;
    meterArgs: MeterArgs;
    socket: Socket;
  }): Promise<Observable<MessageEvent>> {
    const { adapter, adapterRequest, requestId, meterArgs, socket } = args;

    const subject = new ReplaySubject<AiHubEvent>();
    const abortController = new AbortController();

    let signalAcquired: () => void = () => {};
    const acquiredSignal = new Promise<void>((resolve) => {
      signalAcquired = resolve;
    });

    const lockResultPromise = this.ownerLock.runExclusive(async () => {
      signalAcquired();
      return this.consumeStream({ adapter, adapterRequest, signal: abortController.signal, subject, requestId });
    });

    const acquired = await Promise.race([
      acquiredSignal.then(() => true),
      lockResultPromise.then(
        (outcome) => outcome.acquired,
        () => false,
      ),
    ]);

    if (!acquired) {
      await this.metering.recordFailure({ ...meterArgs, status: 'REJECTED', errorCode: 'route_concurrency_limit' });
      throw new OwnerRouteConcurrencyException(requestId);
    }

    // Acquired: the lock-holding transaction is open and `consumeStream` is
    // already running, pushing events into `subject`. Finalise the
    // UsageRecord once it (and the lock) finishes — fire-and-forget from
    // this method's point of view, the Observable below does not wait on it.
    void lockResultPromise
      .then(async (outcome) => {
        if (outcome.acquired) {
          await this.finalizeUsage(outcome.result, meterArgs);
        }
      })
      .catch((error) => {
        this.logger.error(`chat: owner-route stream finalisation failed requestId=${requestId}`, error as Error);
      });

    return this.toSseObservable(subject, abortController, requestId, socket);
  }

  // ───────────────────────────────────────────────── routes ۲/۳ — no lock

  private async streamUnlockedRoute(args: {
    adapter: AiHubAdapter;
    adapterRequest: AiHubGenerateRequest;
    route: AiRoute;
    requestId: string;
    meterArgs: MeterArgs;
    socket: Socket;
  }): Promise<Observable<MessageEvent>> {
    const { adapter, adapterRequest, requestId, meterArgs, socket } = args;

    const subject = new ReplaySubject<AiHubEvent>();
    const abortController = new AbortController();

    void this.consumeStream({ adapter, adapterRequest, signal: abortController.signal, subject, requestId })
      .then((result) => this.finalizeUsage(result, meterArgs))
      .catch((error) => {
        this.logger.error(`chat: stream finalisation failed requestId=${requestId}`, error as Error);
      });

    return this.toSseObservable(subject, abortController, requestId, socket);
  }

  /**
   * 🔴 Disconnect detection is wired TWICE, deliberately — measured while
   * building this card that only one of the two actually fires in this app.
   *
   * (a) `socket.once('close', ...)` — the PRIMARY signal. Node's own
   * guidance is to prefer the raw socket's `'close'` over
   * `IncomingMessage#close`/`#aborted` for exactly this reason: in this
   * app's Express + Nest + `ValidationPipe` stack, `request.on('close')`
   * (what `@nestjs/core`'s `RouterResponseController.sse()` wires
   * internally to unsubscribe the Observable) never fired on an actual
   * client disconnect — confirmed with a temporary diagnostic log: the
   * stream ran to full natural completion every time regardless of the
   * client being killed seconds earlier. A raw `http.createServer`
   * reproduction with NOTHING else in front of it fired `req.on('close')`
   * in ~2ms, so this is specific to something in this app's middleware
   * chain, not a general Node limitation — `socket.once('close')` sidesteps
   * whatever that is by listening one layer lower, directly on the TCP
   * connection.
   * (b) The RxJS teardown (`events$.subscribe` ending) — kept as a SECOND,
   * independent path for the environment where the Observable's own
   * unsubscribe DOES fire (e.g. a future Nest/Express version, or a
   * non-HTTP test harness driving this Observable directly). Both call
   * `abortController.abort()`, which is idempotent, so whichever fires
   * first is harmless to the other. `subject.isStopped` (true only once
   * `.complete()`/`.error()` actually ran — NOT `subject.closed`, which
   * `Subject.complete()` never touches at all; that was this card's first,
   * wrong attempt, caught by a log line firing on every ordinary request)
   * guards the teardown path so a NATURAL completion is never misreported
   * as a disconnect.
   */
  private toSseObservable(
    subject: ReplaySubject<AiHubEvent>,
    abortController: AbortController,
    requestId: string,
    socket: Socket,
  ): Observable<MessageEvent> {
    const events$ = subject.pipe(map((event): MessageEvent => ({ data: event })));
    return new Observable<MessageEvent>((subscriber) => {
      const onSocketClose = () => {
        if (!subject.isStopped && !abortController.signal.aborted) {
          this.logger.warn(`chat: client disconnected mid-stream (socket close), aborting adapter — requestId=${requestId}`);
          abortController.abort();
        }
      };
      socket.once('close', onSocketClose);

      const inner = events$.subscribe(subscriber);
      return () => {
        socket.removeListener('close', onSocketClose);
        inner.unsubscribe();
        if (!subject.isStopped && !abortController.signal.aborted) {
          this.logger.warn(`chat: client disconnected mid-stream (subscription teardown), aborting adapter — requestId=${requestId}`);
          abortController.abort();
        }
      };
    });
  }

  // ───────────────────────────────────────── stream consumption (shared)

  /**
   * Consumes `adapter.stream()` to completion (done / error / abort),
   * forwarding every event to `subject` as it arrives, while buffering the
   * token counts for the eventual `UsageRecord` — card ۵'s "buffer the
   * token counts as events arrive" rule. Never throws: any adapter failure
   * is captured into the returned accumulator instead, so the caller can
   * always write exactly one record.
   */
  private async consumeStream(args: {
    adapter: AiHubAdapter;
    adapterRequest: AiHubGenerateRequest;
    signal: AbortSignal;
    subject: ReplaySubject<AiHubEvent>;
    requestId: string;
  }): Promise<StreamAccumulator> {
    const { adapter, adapterRequest, signal, subject, requestId } = args;

    const inputText = adapterRequest.messages.map((m) => m.content).join('\n');
    const accumulator: StreamAccumulator = {
      // Fallback estimate, overridden the moment the adapter reports its own
      // authoritative `usage` event. Needed because the adapter contract
      // only guarantees a `usage` event at the END of a clean stream — a
      // stream aborted (client disconnect) or failed before then would
      // otherwise record zero tokens, even though the request text and any
      // partial output are real, billable-in-spirit consumption. ~4
      // chars/token is the same rough ratio used elsewhere for English/
      // Persian mixed text when no real tokenizer is available.
      inputTokens: estimateTokens(inputText),
      outputTokens: 0,
      cachedTokens: 0,
      outputText: '',
      usageSeenFromAdapter: false,
      aborted: false,
      providerErrorMessage: null,
    };

    try {
      for await (const event of adapter.stream(adapterRequest, signal)) {
        subject.next(event);
        switch (event.type) {
          case 'text_delta':
            accumulator.outputText += event.text;
            if (!accumulator.usageSeenFromAdapter) {
              accumulator.outputTokens = estimateTokens(accumulator.outputText);
            }
            break;
          case 'usage':
            accumulator.usageSeenFromAdapter = true;
            accumulator.inputTokens = event.usage.inputTokens;
            accumulator.outputTokens = event.usage.outputTokens;
            accumulator.cachedTokens = event.usage.cachedTokens ?? 0;
            accumulator.nominalCostUsd = event.usage.costUsd;
            break;
          case 'error':
            if (event.code === 'aborted') {
              accumulator.aborted = true;
              this.logger.log(
                `chat: adapter acknowledged abort and stopped producing — requestId=${requestId}`,
              );
            } else {
              accumulator.providerErrorMessage = event.message;
            }
            break;
          case 'tool_event':
          case 'done':
            break;
        }
        if (event.type === 'done' || event.type === 'error') {
          break;
        }
      }
    } catch (error) {
      accumulator.providerErrorMessage = error instanceof Error ? error.message : String(error);
      subject.next({ type: 'error', message: accumulator.providerErrorMessage, code: 'provider_error' });
    } finally {
      subject.complete();
    }

    return accumulator;
  }

  private async finalizeUsage(result: StreamAccumulator, meterArgs: MeterArgs): Promise<void> {
    // A client-initiated abort still consumed tokens — card ۵'s explicit
    // rule — so it is charged OK, not treated as a failure. Only a genuine
    // adapter/provider error (never reported as `aborted`) is PROVIDER_ERROR.
    if (result.providerErrorMessage && !result.aborted) {
      await this.metering.recordFailure({
        ...meterArgs,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        cachedTokens: result.cachedTokens,
        status: 'PROVIDER_ERROR',
        errorCode: 'provider_error',
      });
      return;
    }

    await this.metering.chargeSuccess({
      ...meterArgs,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      cachedTokens: result.cachedTokens,
      nominalCostUsd: meterArgs.route === AiRoute.CLAUDE_CODE_OWNER ? result.nominalCostUsd : undefined,
    });
  }

  // ───────────────────────────────────────────────────── idempotent replay

  /**
   * Same replay semantics as `GenerateService.respondFromExisting` — a
   * retry with the same `Idempotency-Key` reproduces the ORIGINAL outcome
   * and never re-touches the provider or a counter. For a stream there is
   * no original `output.text` to replay either (same reason: `UsageRecord`
   * has no column for it) — an OK replay emits the original token totals as
   * a single `usage` event followed by `done`, with no `text_delta` at all.
   * card ۷/۹/۱۰'s app layer should treat a chat reply with zero `text_delta`
   * events as "this was a replay, not a fresh answer" rather than an error.
   */
  private replayExisting(record: UsageRecord, requestId: string): Observable<MessageEvent> {
    switch (record.status) {
      case 'OK': {
        const usageEvent: AiHubEvent = {
          type: 'usage',
          usage: {
            inputTokens: record.inputTokens,
            outputTokens: record.outputTokens,
            cachedTokens: record.cachedTokens,
          },
        };
        const doneEvent: AiHubEvent = { type: 'done' };
        return new Observable<MessageEvent>((subscriber) => {
          subscriber.next({ data: usageEvent });
          subscriber.next({ data: doneEvent });
          subscriber.complete();
          return () => {};
        });
      }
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

interface MeterArgs {
  tenantId: string;
  subjectRef: string | null;
  route: AiRoute;
  feature: string;
  unit: string | null;
  provider: string;
  model: string;
  modelTier: string;
  idempotencyKey: string | null;
}

/** Rough, tokenizer-free fallback estimate — see `consumeStream`'s doc comment. */
function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}
