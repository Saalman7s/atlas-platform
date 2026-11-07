import { Injectable, Logger } from '@nestjs/common';
import { AiRoute, Prisma } from '@prisma/ai-print-client';
import { PrismaService } from '../../prisma/prisma.service';
import { parseStationPool, PoolStationConfig } from './station-registry';
import { StationStatusDto } from './station-pool.types';

/**
 * The station pool (card ۳۵, station-pool/DESIGN.md §۳). Lives in the
 * SERVICE layer, not any adapter — decision ۱ of the design doc, sensed
 * from `ClaudeRunnerAdapter`'s own comment ("never falls back to a
 * different station's URL", left untouched by this card): station
 * SELECTION is a decision one layer above the adapter, which only ever
 * knows how to talk to the one station it was told to use.
 *
 * Every method here is a plain, cheap DB read/write — `pick()` does NOT
 * hold any lock itself (that is `OwnerRouteLockService`'s job, called
 * separately by `chat.service.ts`/`generate.service.ts` once a candidate
 * is chosen) and NEVER mutates `StationAvailability` on its own; only
 * `markCooldown`/`markUsed` do, both called explicitly by the caller once
 * an attempt's real outcome is known.
 */
@Injectable()
export class StationPoolService {
  private readonly logger = new Logger(StationPoolService.name);

  constructor(private readonly prisma: PrismaService) {}

  private getRouteForStation(stationId: string): AiRoute | null {
    const pool = parseStationPool();
    return pool.find((s) => s.id === stationId)?.route ?? null;
  }

  /** All pool entries registered for `route`, in registry (env) order —
   * callers that need availability-aware ordering use `pick()` instead. */
  listForRoute(route: AiRoute): PoolStationConfig[] {
    return parseStationPool().filter((s) => s.route === route);
  }

  /** Every pool entry across every route — `GET /v1/stations`'s source list. */
  listAll(): PoolStationConfig[] {
    return parseStationPool();
  }

  /**
   * Picks the best candidate for `route`, excluding `excluded` ids and any
   * station currently in cooldown (`unavailableUntil` in the future).
   * Ordered by LEAST-RECENTLY-USED (`lastUsedAt` ascending, a station never
   * used — `null` — sorts first) — card ۳۵'s 🔴 anti-starvation rule:
   * "همیشه اولی" would mean the first-listed station always burns first.
   * `null` (no usable candidate at all) is the caller's cue to treat this
   * as either "all busy" or "all exhausted" depending on what IT observed
   * while trying earlier candidates — this method has no notion of a
   * Postgres advisory lock, so it can never make that distinction itself.
   */
  async pick(route: AiRoute, excluded: string[] = []): Promise<PoolStationConfig | null> {
    const candidates = this.listForRoute(route).filter((s) => !excluded.includes(s.id));
    if (candidates.length === 0) return null;

    const rows = await this.prisma.stationAvailability.findMany({
      where: { station: { in: candidates.map((c) => c.id) } },
    });
    const byId = new Map(rows.map((r) => [r.station, r]));
    const now = Date.now();

    const usable = candidates.filter((c) => {
      const until = byId.get(c.id)?.unavailableUntil;
      return !until || until.getTime() <= now;
    });
    if (usable.length === 0) return null;

    usable.sort((a, b) => {
      const at = byId.get(a.id)?.lastUsedAt?.getTime() ?? 0;
      const bt = byId.get(b.id)?.lastUsedAt?.getTime() ?? 0;
      return at - bt;
    });

    const selected = usable[0];
    const skipped = candidates.filter((c) => !usable.includes(c)).map((c) => {
      const until = byId.get(c.id)?.unavailableUntil;
      const reason = until && until.getTime() > now ? `cooldown until ${until.toISOString()}` : 'busy';
      return { id: c.id, reason };
    });

    this.logger.log(
      JSON.stringify({
        event: 'pick',
        station: selected.id,
        route: selected.route,
        skipped,
      }),
    );

    return selected;
  }

  /** Puts `station` in cooldown until `unavailableUntil` — called the
   * moment a LIVE `station_quota_exhausted` is detected (card ۳۵'s
   * normalised reset time — see `cooldown.ts`), persisted so a gateway
   * restart does not immediately re-try it (DESIGN.md §۱ decision ۴). */
  async markCooldown(station: string, unavailableUntil: Date, reason: string): Promise<void> {
    const now = new Date();
    await this.prisma.stationAvailability.upsert({
      where: { station },
      create: { station, unavailableUntil, reason, lastErrorAt: now },
      update: { unavailableUntil, reason, lastErrorAt: now },
    });

    const route = this.getRouteForStation(station);
    this.logger.log(
      JSON.stringify({
        event: 'failover',
        station,
        route,
        errorCode: reason,
        unavailableUntil: unavailableUntil.toISOString(),
      }),
    );
  }

  /** Records that `station` actually served a request (success, or a
   * genuine non-retryable failure that still legitimately USED the slot)
   * — the anti-starvation ordering key `pick()` sorts by. Never called for
   * a station that was merely excluded (busy, or pre-filtered by
   * cooldown) without ever running — that would reward a station for
   * doing nothing. */
  async markUsed(station: string): Promise<void> {
    const now = new Date();
    await this.prisma.stationAvailability.upsert({
      where: { station },
      create: { station, lastUsedAt: now },
      update: { lastUsedAt: now },
    });
  }

  /** Nearest known free-up time across every registered station of
   * `route`, for `AllStationsExhaustedException`'s payload — `null` when
   * no station of this route carries a recorded (future) `unavailableUntil`
   * at all (the empty-pool edge case; once at least one live quota
   * failure has happened, `markCooldown` always sets one, even the
   * default-window fallback, so this is realistically never null in the
   * exhaustion path that actually calls it). */
  async nearestUnavailableUntil(route: AiRoute): Promise<Date | null> {
    const ids = this.listForRoute(route).map((s) => s.id);
    if (ids.length === 0) return null;
    const rows = await this.prisma.stationAvailability.findMany({
      where: { station: { in: ids }, unavailableUntil: { not: null } },
    });
    const now = Date.now();
    const future = rows
      .map((r) => r.unavailableUntil?.getTime())
      .filter((t): t is number => typeof t === 'number' && t > now);
    if (future.length === 0) return null;

    const nearest = new Date(Math.min(...future));
    this.logger.log(
      JSON.stringify({
        event: 'all_stations_exhausted',
        route,
        nearestRecoveryTime: nearest.toISOString(),
      }),
    );

    return nearest;
  }

  /**
   * `GET /v1/stations` (card ۳۵'s `must:`). `busy` is determined by
   * PROBING the exact same Postgres advisory-lock key
   * `OwnerRouteLockService.runExclusive` uses (`ai_hub_owner_route_v1:
   * ${station}`, `hashtext(...)`) — session-level `pg_try_advisory_lock`/
   * `pg_advisory_unlock`, not the transaction-scoped `_xact_` variant that
   * service uses, because a transaction-scoped lock is released
   * automatically on commit and has no "ask without holding" form; Postgres
   * advisory locks of either scope share the SAME underlying lock table
   * keyed by the same two-int32/int8 value, so a session-level probe
   * correctly sees (and never disturbs) a transaction-scoped lock held by
   * a real in-flight call. Acquire-then-immediately-release, on the SAME
   * connection (`$transaction` pins one) — never actually holding it.
   */
  async listStatuses(): Promise<StationStatusDto[]> {
    const entries = this.listAll();
    if (entries.length === 0) return [];

    const rows = await this.prisma.stationAvailability.findMany({
      where: { station: { in: entries.map((e) => e.id) } },
    });
    const byId = new Map(rows.map((r) => [r.station, r]));
    const now = Date.now();

    const statuses: StationStatusDto[] = [];
    for (const entry of entries) {
      const row = byId.get(entry.id);
      const cooling = row?.unavailableUntil && row.unavailableUntil.getTime() > now;
      const state: StationStatusDto['state'] = cooling ? 'cooldown' : (await this.isLocked(entry.id)) ? 'busy' : 'available';
      statuses.push({
        id: entry.id,
        route: entry.route,
        state,
        unavailableUntil: cooling ? row!.unavailableUntil!.toISOString() : undefined,
        lastUsedAt: row?.lastUsedAt ? row.lastUsedAt.toISOString() : undefined,
      });
    }
    return statuses;
  }

  private async isLocked(station: string): Promise<boolean> {
    const lockKey = `ai_hub_owner_route_v1:${station}`;
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ locked: boolean }[]>(
        Prisma.sql`SELECT pg_try_advisory_lock(hashtext(${lockKey})) AS locked`,
      );
      const acquired = Boolean(rows[0]?.locked);
      if (acquired) {
        await tx.$queryRaw(Prisma.sql`SELECT pg_advisory_unlock(hashtext(${lockKey}))`);
        return false; // we were able to lock it ⇒ nobody else holds it right now
      }
      return true; // could not acquire ⇒ a real call is in flight
    });
  }
}
