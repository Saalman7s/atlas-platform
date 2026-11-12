import { randomUUID } from 'node:crypto';
import type { Socket } from 'node:net';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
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
import { DEFAULT_STATION_ID, isStationAwareAdapter, OwnerRouteLockService } from '../generate/owner-route-lock.service';
import { StationPoolService } from '../stations/station-pool.service';
import { POOL_STATION_SELECTOR } from '../stations/station-registry';
import {
  AdapterStreamOutcome,
  consumeAdapterStreamAttempt,
  isRetryableStationQuotaFailure,
} from '../stations/consume-adapter-stream';
import { resolveCooldownUntil } from '../stations/cooldown';
import { AllStationsExhaustedException } from '../stations/station-pool.exceptions';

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
    private readonly stationPool: StationPoolService,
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

    // Card ۲۶b: `body.route` is the app's explicit selection (e.g. the
    // owner picking `OLLAMA` from the panel's picker) — `undefined` when
    // absent, which `resolveRoute` already treats identically to "no
    // requestedRoute" (card ۴'s original behaviour).
    const resolved = await this.routeResolver.resolveRoute({
      tenantId: tenant.id,
      subjectRef,
      requestedRoute: body.route,
    });
    const route = resolved.route;
    const provider = ROUTE_DEFAULT_PROVIDER[route];
    // 🔴 Card ۱۸: for route ۱, `body.model` carries the STATION id the app
    // chose at conversation creation (`ChatConversation.model` — see
    // `ChatDto.model`'s doc comment). Every other route is unaffected —
    // `resolved.model`/`ROUTE_DEFAULT_MODEL` exactly as before.
    //
    // 🔴 Card ۳۵: `model === 'pool'` OR no station named at all ⇒ the
    // STATION POOL picks (DESIGN.md §۱ decision ۲) — but ONLY when a pool
    // is actually configured (`AI_HUB_STATION_POOL` has at least one entry
    // for this route); an unconfigured pool falls back to today's exact
    // behaviour (`DEFAULT_STATION_ID`), so this is additive, never a
    // behaviour change for a deployment that hasn't opted in. Naming a
    // station explicitly (anything else) still works exactly as before and
    // never enters the pool — never checked against cooldown either (test
    // ۷'s "no switch, even in cooldown").
    let isPoolMode = false;
    let explicitStation: string | null = null;
    let model: string;
    if (route === AiRoute.CLAUDE_CODE_OWNER) {
      const requested = body.model || null;
      const poolConfigured = this.stationPool.listForRoute(route).length > 0;
      if (poolConfigured && (!requested || requested === POOL_STATION_SELECTOR)) {
        isPoolMode = true;
        // Placeholder only — card ۳۵'s rule that exactly ONE UsageRecord is
        // written, for whichever station REALLY answered, means the real
        // value is decided per-attempt inside `streamPooledOwnerRoute`, not
        // here.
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
    const feature = body.feature;

    const adapterRequest: AiHubGenerateRequest = {
      tenantId: tenant.id,
      subjectRef,
      feature,
      unit,
      modelTier,
      model,
      messages: body.input.messages.map((m) => ({ role: m.role, content: m.content })),
      maxOutputTokens: body.maxOutputTokens,
      // Card ۷ formalised this onto `contract.ts`'s `AiHubGenerateRequest`
      // (card ۵ shipped it as a duck-typed property, before any adapter
      // needed it for real) — round-tripped verbatim to whichever adapter
      // resolves for the route; the fake adapter and route ۲/۳ ignore it.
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

    // 🔴 Card ۱۸: unknown station ⇒ a typed 400, BEFORE any lock/stream —
    // never a silent fallback to some other runner/account. Structural
    // check (`isStationAwareAdapter`), not an import of the claude-runner
    // adapter module — see that function's doc comment. Card ۳۵: skipped
    // entirely in pool mode — `'pool'` is never a real station and must
    // never be injected into `isKnownStation()` (that card's explicit rule).
    if (explicitStation && isStationAwareAdapter(adapter) && !adapter.isKnownStation(explicitStation)) {
      throw new HttpException(
        { error: 'unknown_station', message: `unknown Claude Code station "${explicitStation}"`, requestId },
        HttpStatus.BAD_REQUEST,
      );
    }

    const meterArgs = { tenantId: tenant.id, subjectRef, route, feature, unit, provider, model, modelTier, idempotencyKey };

    if (route === AiRoute.CLAUDE_CODE_OWNER) {
      if (isPoolMode) {
        return this.streamPooledOwnerRoute({ adapter, adapterRequest, requestId, meterArgs, socket });
      }
      return this.streamOwnerRoute({ adapter, adapterRequest, requestId, meterArgs, socket, station: explicitStation! });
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
    /** Card ۱۸: lock scope — `DEFAULT_STATION_ID` for the one-station setup,
     * the app's chosen station otherwise. Already validated by the caller. */
    station: string;
  }): Promise<Observable<MessageEvent>> {
    const { adapter, adapterRequest, requestId, meterArgs, socket, station } = args;

    const subject = new ReplaySubject<AiHubEvent>();
    const abortController = new AbortController();

    let signalAcquired: () => void = () => {};
    const acquiredSignal = new Promise<void>((resolve) => {
      signalAcquired = resolve;
    });

    // `consumeStream` now finalises its OWN `UsageRecord` (chargeSuccess/
    // recordFailure) before it returns — see that method's doc comment —
    // so it runs to completion entirely inside this lock's transaction:
    // the billing write is covered by the same concurrency-۱ guarantee as
    // the provider call itself, not a separate fire-and-forget step after
    // the lock already released.
    const lockResultPromise = this.ownerLock.runExclusive(station, async () => {
      signalAcquired();
      return this.consumeStream({ adapter, adapterRequest, signal: abortController.signal, subject, requestId, meterArgs });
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

    // Acquired: `consumeStream` is already running and will finalise its
    // own UsageRecord before the lock releases. Nothing left to await here
    // except surfacing a genuinely unexpected failure (consumeStream itself
    // never throws — see its doc comment — so this is defence in depth).
    void lockResultPromise.catch((error) => {
      this.logger.error(`chat: owner-route stream failed requestId=${requestId}`, error as Error);
    });

    return this.toSseObservable(subject, abortController, requestId, socket);
  }

  // ───────────────────────────────────────── route ۱ — station pool (card ۳۵)

  /**
   * Card ۳۵'s pool path — `model === 'pool'` or no station named at all.
   * Deliberately a SEPARATE method from `streamOwnerRoute` above rather
   * than a branch inside it: that method (and `consumeStream`) is left
   * byte-for-byte untouched for the explicit-station case, so cards ۴/۵/
   * ۱۸/۲۱'s existing acceptance tests have zero surface to regress against.
   *
   * Same "signal acquired, THEN return the Observable" trick as
   * `streamOwnerRoute`, generalised over MULTIPLE stations: a station that
   * is BUSY (lock not acquired) is skipped and the next candidate tried,
   * all before any Observable is returned — card ۳۵'s rule that "busy" only
   * ever reaches the user once EVERY candidate is busy. The very first lock
   * actually acquired is what "signals" (`signalStarted`); from that moment
   * on, every event is pushed through `subject`, so later retries (a LIVE
   * `station_quota_exhausted`, invisible to the client — see
   * `consumeAdapterStreamAttempt`'s doc comment) happen entirely behind an
   * already-open SSE stream, surfaced as a typed error EVENT (never a
   * second HTTP response) if they too run out of candidates.
   *
   * `runExclusive` calls here are SIBLINGS, never nested: each station's
   * lock is acquired, used for exactly that station's attempt, and
   * released (the transaction behind `runExclusive` commits when its task
   * returns) BEFORE the next station is even picked — so a failed/busy
   * station's lock is never held a moment longer than that station's own
   * attempt took.
   */
  private async streamPooledOwnerRoute(args: {
    adapter: AiHubAdapter;
    adapterRequest: AiHubGenerateRequest;
    requestId: string;
    meterArgs: MeterArgs;
    socket: Socket;
  }): Promise<Observable<MessageEvent>> {
    const { adapter, adapterRequest, requestId, meterArgs, socket } = args;

    const subject = new ReplaySubject<AiHubEvent>();
    const abortController = new AbortController();

    let signalStarted: () => void = () => {};
    const startedSignal = new Promise<void>((resolve) => {
      signalStarted = resolve;
    });

    const chainPromise = this.runPoolChain({
      adapter,
      adapterRequestBase: adapterRequest,
      signal: abortController.signal,
      subject,
      requestId,
      meterArgsBase: meterArgs,
      signalStarted,
    });

    const started = await Promise.race([
      startedSignal.then(() => true),
      chainPromise.then(
        () => false,
        () => false,
      ),
    ]);

    if (!started) {
      // The chain settled (necessarily by throwing — see `runPoolChain`'s
      // doc comment) without a single station ever starting: re-await so
      // the SAME rejection propagates as a plain HttpException, exactly
      // like `streamOwnerRoute`'s pre-stream 429 — no Observable, no SSE
      // commitment was ever made.
      await chainPromise;
      /* istanbul ignore next — chainPromise always rejects on this path */
      throw new Error('unreachable: runPoolChain settled without starting and without throwing');
    }

    void chainPromise.catch((error) => {
      this.logger.error(`chat: pooled owner-route stream failed requestId=${requestId}`, error as Error);
    });

    return this.toSseObservable(subject, abortController, requestId, socket);
  }

  /**
   * The actual pick → lock → attempt → (retry | finalise) loop, run OUTSIDE
   * of any single `runExclusive` scope (see `streamPooledOwnerRoute`'s doc
   * comment on why no nesting). Resolves once a terminal decision has been
   * reached for the WHOLE request:
   *   - thrown, if NO station ever started (`startedOnce` stays false) —
   *     the caller turns this into a pre-stream `HttpException`;
   *   - resolved normally otherwise — a typed error event or a `done` was
   *     already pushed to `subject`, and `subject.complete()` already ran.
   */
  private async runPoolChain(args: {
    adapter: AiHubAdapter;
    adapterRequestBase: AiHubGenerateRequest;
    signal: AbortSignal;
    subject: ReplaySubject<AiHubEvent>;
    requestId: string;
    meterArgsBase: MeterArgs;
    signalStarted: () => void;
  }): Promise<void> {
    const { adapter, adapterRequestBase, signal, subject, requestId, meterArgsBase, signalStarted } = args;
    const route = meterArgsBase.route;

    let excluded: string[] = [];
    let exhaustedDueToBusy = false;
    let startedOnce = false;

    while (true) {
      const station = await this.stationPool.pick(route, excluded);

      if (!station) {
        if (!startedOnce) {
          // Pre-stream: nothing has run yet, so this is still a plain
          // HttpException, same transport as today's 429.
          if (exhaustedDueToBusy) {
            await this.metering.recordFailure({ ...meterArgsBase, status: 'REJECTED', errorCode: 'route_concurrency_limit' });
            throw new OwnerRouteConcurrencyException(requestId);
          }
          const nearest = await this.stationPool.nearestUnavailableUntil(route);
          await this.metering.recordFailure({ ...meterArgsBase, status: 'QUOTA_EXCEEDED', errorCode: 'all_stations_exhausted' });
          throw new AllStationsExhaustedException({ unavailableUntil: nearest, requestId });
        }

        // Mid-stream: the Observable is already in the client's hands —
        // surface the SAME two outcomes as a typed SSE error event instead
        // of a second HTTP response, then finalise and complete.
        if (exhaustedDueToBusy) {
          await this.metering.recordFailure({ ...meterArgsBase, status: 'REJECTED', errorCode: 'route_concurrency_limit' });
          subject.next({ type: 'error', message: 'route_concurrency_limit', code: 'route_concurrency_limit' });
        } else {
          const nearest = await this.stationPool.nearestUnavailableUntil(route);
          await this.metering.recordFailure({ ...meterArgsBase, status: 'QUOTA_EXCEEDED', errorCode: 'all_stations_exhausted' });
          subject.next({
            type: 'error',
            message: nearest ? nearest.toISOString() : '',
            code: 'all_stations_exhausted',
          });
        }
        subject.complete();
        return;
      }

      const adapterRequest: AiHubGenerateRequest = { ...adapterRequestBase, model: station.id };

      const lockOutcome = await this.ownerLock.runExclusive(station.id, async () => {
        startedOnce = true;
        signalStarted();
        return consumeAdapterStreamAttempt({
          adapter,
          adapterRequest,
          signal,
          forwardEvent: (event) => subject.next(event),
        });
      });

      if (!lockOutcome.acquired) {
        exhaustedDueToBusy = true;
        excluded = [...excluded, station.id];
        continue;
      }

      const outcome = lockOutcome.result;

      if (isRetryableStationQuotaFailure(outcome)) {
        await this.stationPool.markCooldown(
          station.id,
          resolveCooldownUntil(outcome.errorMessage),
          'quota_exhausted',
        );
        excluded = [...excluded, station.id];
        continue;
      }

      // Terminal for the whole request — success, or a genuine
      // non-retryable error (an abort, a different provider error, or a
      // quota error that — against the normal case — leaked some text
      // first, which card ۳۵'s rule says must surface as-is, no switch).
      await this.stationPool.markUsed(station.id);
      await this.finalizePooledAttempt(outcome, { ...meterArgsBase, model: station.id }, subject, requestId);
      return;
    }
  }

  /**
   * Finalises ONE pooled attempt's `UsageRecord` and terminates `subject` —
   * the same charge/recordFailure + `done`/error + `complete()` shape as
   * `consumeStream`'s own tail (that method is left untouched; this is its
   * pool-mode sibling, operating on `AdapterStreamOutcome` instead of the
   * `StreamAccumulator` that method builds internally).
   */
  private async finalizePooledAttempt(
    outcome: AdapterStreamOutcome,
    meterArgs: MeterArgs,
    subject: ReplaySubject<AiHubEvent>,
    requestId: string,
  ): Promise<void> {
    try {
      if (outcome.errorCode && outcome.errorCode !== 'aborted') {
        await this.metering.recordFailure({
          ...meterArgs,
          inputTokens: outcome.inputTokens,
          outputTokens: outcome.outputTokens,
          cachedTokens: outcome.cachedTokens,
          status: 'PROVIDER_ERROR',
          errorCode: outcome.errorCode,
        });
      } else {
        const charge = await this.metering.chargeSuccess({
          ...meterArgs,
          inputTokens: outcome.inputTokens,
          outputTokens: outcome.outputTokens,
          cachedTokens: outcome.cachedTokens,
          nominalCostUsd: outcome.nominalCostUsd,
        });
        if (!outcome.aborted) {
          // Card ۴۲: `meterArgs.model` IS the station that actually
          // answered THIS attempt — `runPoolChain` passes
          // `{ ...meterArgsBase, model: station.id }` in, after any
          // failover already happened, never the first pick. Always
          // route ۱ here (this method only ever finalises a pooled
          // route-۱ attempt), so no ternary against `meterArgs.route` is
          // needed the way `consumeStream` below needs one.
          subject.next({ type: 'done', usageRecordId: charge.usageRecord.id, station: meterArgs.model });
        }
      }
    } catch (error) {
      this.logger.error(`chat: pooled usage finalisation failed requestId=${requestId}`, error as Error);
      if (!outcome.aborted && !outcome.errorCode) {
        subject.next({ type: 'done', station: meterArgs.model });
      }
    } finally {
      subject.complete();
    }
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

    // `consumeStream` finalises its own UsageRecord before it returns (see
    // its doc comment) — nothing left to chain here except surfacing a
    // genuinely unexpected failure.
    void this.consumeStream({ adapter, adapterRequest, signal: abortController.signal, subject, requestId, meterArgs }).catch(
      (error) => {
        this.logger.error(`chat: stream consumption failed requestId=${requestId}`, error as Error);
      },
    );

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
   * is captured into the accumulator instead, so exactly one record is
   * always written.
   *
   * 🔴 Card ۷ addition: finalises that `UsageRecord` itself, BEFORE
   * completing `subject` — not afterwards, as a separate fire-and-forget
   * step the way card ۵ left it. That reordering is what makes
   * `usageRecordId` (contract.ts's new optional field on the `done` event)
   * possible at all: the id does not exist until `MeteringService.
   * chargeSuccess()` actually writes the row, which is unavoidably AFTER
   * the adapter's own terminal event arrives — so the adapter's bare
   * `done` is deliberately NOT forwarded as-is; it is held, the charge (or
   * failure record) is written, and an enriched `done` carrying the real
   * `usageRecordId` is emitted in its place. For route ۱ this also means
   * the concurrency-۱ lock (`streamOwnerRoute`) now stays held across the
   * billing write too, not just the provider call — a strictly stronger
   * guarantee than before, not a behaviour change anything else depends on.
   */
  private async consumeStream(args: {
    adapter: AiHubAdapter;
    adapterRequest: AiHubGenerateRequest;
    signal: AbortSignal;
    subject: ReplaySubject<AiHubEvent>;
    requestId: string;
    meterArgs: MeterArgs;
  }): Promise<StreamAccumulator> {
    const { adapter, adapterRequest, signal, subject, requestId, meterArgs } = args;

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
        if (event.type === 'done') {
          // Held, not forwarded — see this method's doc comment. Finalised
          // below, after the loop, once the terminal state is fully known.
          break;
        }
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
            break;
        }
        if (event.type === 'error') {
          break;
        }
      }
    } catch (error) {
      accumulator.providerErrorMessage = error instanceof Error ? error.message : String(error);
      subject.next({ type: 'error', message: accumulator.providerErrorMessage, code: 'provider_error' });
    }

    // ── finalise the UsageRecord, THEN complete the subject — see this
    // method's doc comment for why the ordering matters. A client-initiated
    // abort still consumed tokens (card ۵'s explicit rule) so it is charged
    // OK, not treated as a failure; only a genuine adapter/provider error
    // (never reported as `aborted`) is PROVIDER_ERROR. Neither path's own
    // DB write can throw past this method — a failure here is logged and
    // swallowed, with a bare `done` emitted so the client is never left
    // hanging, rather than losing the whole request to an unhandled
    // rejection over a bookkeeping write that already happened in spirit
    // (the provider call itself completed either way).
    // Card ۴۲: `meterArgs.model` is only a real STATION id for route ۱
    // (card ۱۸'s overload of that field) — this method is also route ۲/۳'s
    // own `streamUnlockedRoute`, where `model` is a real model name
    // (`anthropic`/`ollama`'s), never a station. `undefined` there so the
    // field is simply absent, same as any adapter that never produces one.
    const station = meterArgs.route === AiRoute.CLAUDE_CODE_OWNER ? meterArgs.model : undefined;

    try {
      if (accumulator.providerErrorMessage && !accumulator.aborted) {
        await this.metering.recordFailure({
          ...meterArgs,
          inputTokens: accumulator.inputTokens,
          outputTokens: accumulator.outputTokens,
          cachedTokens: accumulator.cachedTokens,
          status: 'PROVIDER_ERROR',
          errorCode: 'provider_error',
        });
      } else {
        const charge = await this.metering.chargeSuccess({
          ...meterArgs,
          inputTokens: accumulator.inputTokens,
          outputTokens: accumulator.outputTokens,
          cachedTokens: accumulator.cachedTokens,
          nominalCostUsd: meterArgs.route === AiRoute.CLAUDE_CODE_OWNER ? accumulator.nominalCostUsd : undefined,
        });
        if (!accumulator.aborted) {
          // An aborted stream has no client left reading `subject` — still
          // correct to skip, not just harmless, so a disconnect never looks
          // like a second answer arrived.
          subject.next({ type: 'done', usageRecordId: charge.usageRecord.id, station });
        }
      }
    } catch (error) {
      this.logger.error(`chat: usage finalisation failed requestId=${requestId}`, error as Error);
      if (!accumulator.aborted && !accumulator.providerErrorMessage) {
        subject.next({ type: 'done', station });
      }
    } finally {
      subject.complete();
    }

    return accumulator;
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
        // Card ۷: a replay's `usageRecordId` is the ORIGINAL record (already
        // exists on disk — nothing new to write), so it rides on `done`
        // just as a fresh call's does, no special-casing needed by a
        // consumer (`sse.ts`/`route.ts`) that only looks at the event shape.
        // Card ۴۲: same reasoning for `station` — the original record's
        // own `model` IS the station that answered, for route ۱ only (see
        // `consumeStream`'s doc comment on why routes ۲/۳ never set this).
        const doneEvent: AiHubEvent = {
          type: 'done',
          usageRecordId: record.id,
          station: record.route === AiRoute.CLAUDE_CODE_OWNER ? record.model : undefined,
        };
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
