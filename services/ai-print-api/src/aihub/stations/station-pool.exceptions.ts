import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * 503 — every station for this route is either in cooldown or was just
 * live-exhausted by this very request, with NO lock-busy station among the
 * excluded ones (see `station-pool.service.ts`'s doc comment on
 * `exhaustedDueToBusy` for why that distinction matters: a busy station
 * frees up any second, so that case gets `OwnerRouteConcurrencyException`
 * instead — the existing 429 — not this). `unavailableUntil` is the
 * NEAREST time any pool station is known to free up, so the app can say
 * something more useful than "try again later" — `null` when no station
 * carries a known reset time at all (e.g. a weekly-limit cooldown that
 * fell back to the default window has one too, so this is realistically
 * always set once at least one station has actually failed; `null` only
 * covers the edge case of an empty pool).
 */
export class AllStationsExhaustedException extends HttpException {
  constructor(payload: { unavailableUntil: Date | null; requestId: string }) {
    super(
      {
        error: 'all_stations_exhausted',
        unavailableUntil: payload.unavailableUntil ? payload.unavailableUntil.toISOString() : null,
        requestId: payload.requestId,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}
