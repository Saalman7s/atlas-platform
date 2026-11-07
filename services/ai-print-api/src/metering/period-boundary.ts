import { QuotaPeriod } from '@prisma/ai-print-client';

/**
 * Computes [start, end) boundaries for an AiQuotaCounter period, in Tehran
 * local time, for DAILY / MONTHLY / YEARLY.
 *
 * 🔴 DELIBERATELY does NOT import `@atlas/persian-date` even though the card
 * that asked for this file named it. Surveyed first and found two problems
 * that make it the wrong tool for a NestJS backend:
 *   1. `@atlas/persian-date`'s `package.json` declares `react`,
 *      `react-date-object` and `react-multi-date-picker` as peerDependencies
 *      — it is a frontend date-picker package that happens to also export a
 *      few pure functions, not a backend-safe date library. Taking it as a
 *      dependency of `ai-print-api` (a NestJS service with no React) would be
 *      backwards, and with `node-linker=isolated` (verified in both
 *      `.npmrc`s) it would need those peers actually installed for its own
 *      `toGregorian()` to work at all.
 *   2. `toGregorian()` (packages/core/persian-date/src/format.ts) calls
 *      `require('react-date-object')` at runtime inside a try/catch whose
 *      `catch` branch returns `{ year: jYear + 621, month: jMonth, day: jDay }`
 *      — a crude approximation with no leap-year handling, and it fails
 *      *silently* (just a `console.error`), not by throwing. If that peer
 *      dependency were ever missing or broken in this service's isolated
 *      node_modules, every quota period boundary would be silently wrong by
 *      up to several days — far worse than not using the package.
 *
 * What this file does instead: the same underlying technique
 * `getJalaliYear`/`getJalaliMonth` in that package already use for the
 * *forward* (Gregorian → Jalali) direction — `Intl.DateTimeFormat` with the
 * `persian` calendar, which is ICU's own authoritative Jalali implementation,
 * already present in Node with no extra dependency. The *reverse* direction
 * (find the Gregorian moment a Jalali month/day/year starts) is done by
 * walking day-by-day from "now" instead of re-deriving the Jalali leap-year
 * rule — at most 31 steps for a month, 366 for a year, defers entirely to
 * ICU for correctness, and never silently falls back to a wrong answer.
 */

// Iran abolished DST in 1401 (2022) — same justification as
// apps/bazaar/lib/reports/date-range.ts's TEHRAN_OFFSET_MS. Fixed offset,
// no timezone library needed.
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const PERSIAN_CALENDAR = 'fa-IR-u-ca-persian';

function toPersianAsciiDigits(value: string): number {
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  return parseInt(value.replace(/[۰-۹]/g, (d) => persianDigits.indexOf(d).toString()), 10);
}

function startOfTehranDay(d: Date): Date {
  const shifted = new Date(d.getTime() + TEHRAN_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - TEHRAN_OFFSET_MS);
}

function jalaliPart(d: Date, part: 'day' | 'month' | 'year'): number {
  const formatted = new Intl.DateTimeFormat(PERSIAN_CALENDAR, {
    [part]: 'numeric',
    timeZone: 'Asia/Tehran',
  }).formatToParts(d);
  const raw = formatted.find((p) => p.type === part)?.value;
  if (!raw) {
    throw new Error(`period-boundary: could not read Jalali ${part} from Intl`);
  }
  return toPersianAsciiDigits(raw);
}

export interface PeriodBoundary {
  start: Date;
  end: Date;
}

/** DAILY: Tehran calendar day containing `at`. */
export function getDailyBoundary(at: Date): PeriodBoundary {
  const start = startOfTehranDay(at);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

/**
 * MONTHLY: the Jalali month containing `at`, as a Tehran-local [start, end).
 * `end` is the first instant of the next Jalali month (exclusive boundary).
 */
export function getJalaliMonthBoundary(at: Date): PeriodBoundary {
  const today = startOfTehranDay(at);
  const day = jalaliPart(today, 'day');
  const start = new Date(today.getTime() - (day - 1) * DAY_MS);

  const startMonth = jalaliPart(start, 'month');
  let cursor = start;
  for (let i = 0; i < 32; i++) {
    const next = new Date(cursor.getTime() + DAY_MS);
    if (jalaliPart(next, 'month') !== startMonth) {
      return { start, end: next };
    }
    cursor = next;
  }
  // Jalali months are 29–31 days; 32 iterations can never fail to find the
  // boundary. Reaching here means jalaliPart() itself is broken.
  throw new Error('period-boundary: Jalali month boundary did not resolve within 32 days');
}

/** YEARLY: the Jalali year containing `at`, as a Tehran-local [start, end). */
export function getJalaliYearBoundary(at: Date): PeriodBoundary {
  const today = startOfTehranDay(at);
  const day = jalaliPart(today, 'day');
  let start = new Date(today.getTime() - (day - 1) * DAY_MS);

  // Walk back day-by-day to Farvardin 1 (month 1, day 1) of the current
  // Jalali year — bounded at 366 steps, which covers even a 13-month walk
  // across a leap-year boundary.
  for (let i = 0; i < 366 && jalaliPart(start, 'month') !== 1; i++) {
    start = new Date(start.getTime() - DAY_MS);
  }
  // `start` may now be mid-month (stepped back by whole days, not months) —
  // re-anchor to that month's first day the same way getJalaliMonthBoundary does.
  const startDay = jalaliPart(start, 'day');
  start = new Date(start.getTime() - (startDay - 1) * DAY_MS);

  const startYear = jalaliPart(start, 'year');
  let cursor = start;
  for (let i = 0; i < 366; i++) {
    const next = new Date(cursor.getTime() + DAY_MS);
    if (jalaliPart(next, 'year') !== startYear) {
      return { start, end: next };
    }
    cursor = next;
  }
  throw new Error('period-boundary: Jalali year boundary did not resolve within 366 days');
}

export function getQuotaPeriodBoundary(period: QuotaPeriod, at: Date = new Date()): PeriodBoundary {
  switch (period) {
    case QuotaPeriod.DAILY:
      return getDailyBoundary(at);
    case QuotaPeriod.MONTHLY:
      return getJalaliMonthBoundary(at);
    case QuotaPeriod.YEARLY:
      return getJalaliYearBoundary(at);
    default: {
      const exhaustive: never = period;
      throw new Error(`period-boundary: unhandled QuotaPeriod ${String(exhaustive)}`);
    }
  }
}
