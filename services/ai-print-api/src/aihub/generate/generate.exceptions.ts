import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * 402 — the documented quota_exceeded body, exact shape (card ۴): never a
 * 500. Covers both the Rial cap (route ۲) and the owner daily-call cap
 * (route ۱) — the `quota` payload's shape differs between the two
 * (RialQuotaStatus vs OwnerDailyCapStatus, both pre-serialized to plain
 * JSON-safe values by the caller before this is thrown), but the
 * `{ error: 'quota_exceeded', quota, requestId }` envelope is identical so
 * the app only has one shape to translate to a Persian message.
 */
export class QuotaExceededException extends HttpException {
  constructor(payload: { quota: unknown; requestId: string }) {
    super(
      { error: 'quota_exceeded', quota: payload.quota, requestId: payload.requestId },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}

/**
 * 429 — a second concurrent `CLAUDE_CODE_OWNER` call while one is already
 * in flight. "Refused", the option the card's 🔴 concurrency-۱ bullet
 * explicitly allows alongside "queued" — chosen over queueing so a second
 * caller gets an immediate, honest answer instead of an HTTP connection
 * (and a reserved DB pool connection on the FIRST call) hanging for however
 * long the provider call takes.
 */
export class OwnerRouteConcurrencyException extends HttpException {
  constructor(requestId: string) {
    super(
      {
        error: 'route_concurrency_limit',
        reason: 'CLAUDE_CODE_OWNER allows exactly one call in flight at a time; another call is running.',
        requestId,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

/**
 * 502 — the adapter/provider call itself failed. Distinct from
 * quota_exceeded's 402: "an upstream provider outage is force majeure, not
 * an SLA breach" (card's sales-contract rule), so this is a 5xx — but
 * never the generic unhandled-exception 500, so the app can tell "the
 * model service is down" apart from "our gateway has a bug".
 */
export class ProviderErrorException extends HttpException {
  constructor(payload: { message: string; requestId: string }) {
    super(
      { error: 'provider_error', message: payload.message, requestId: payload.requestId },
      HttpStatus.BAD_GATEWAY,
    );
  }
}
