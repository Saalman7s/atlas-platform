// scripts/erpnext/lab-seed/jalali.mjs
//
// Gregorian -> Jalali (Solar Hijri) display conversion for remarks/shar h
// text. Node's built-in Intl Persian calendar does the actual conversion —
// verified against the two fixed points the card gives:
//   2026-03-21 => ۱۴۰۵/۰۱/۰۱   (fiscal year 1405 starts)
//   2026-11-24 => ۱۴۰۵/۰۹/۰۳   (default --until)
// Storage stays Gregorian everywhere (ERPNext date fields); this is display
// only, used inside Persian remarks/descriptions.

const FA_TO_EN_DIGITS = { '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };

const jalaliFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// '2026-11-24' -> '۱۴۰۵/۰۹/۰۳' (Persian digits, as shown in the ERPNext UI's
// own fa-IR locale and as the card's examples are written).
export function toJalaliDisplay(isoDate) {
  const d = new Date(`${isoDate}T12:00:00Z`); // noon UTC avoids DST/timezone day-shift
  return jalaliFormatter.format(d);
}

// Same conversion but with plain ASCII digits, e.g. '1405/09/03' — useful
// for building other ASCII-keyed strings (idempotency keys must stay ASCII).
export function toJalaliAscii(isoDate) {
  return toJalaliDisplay(isoDate).replace(/[۰-۹]/g, (ch) => FA_TO_EN_DIGITS[ch]);
}

export function faDigitsToEn(str) {
  return String(str).replace(/[۰-۹]/g, (ch) => FA_TO_EN_DIGITS[ch]);
}

// Fixed fiscal year 1405 window, used by every section to clamp dates.
export const FY_LABEL = '1405';
export const FY_START = '2026-03-21';
export const FY_END = '2027-03-20';
export const DEFAULT_UNTIL = '2026-11-24';

export function isoAddDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Inclusive list of the first-of-month ISO dates between FY_START and
// `untilIso` (capped at FY_END) — used to spread recurring Journal Entries
// across the elapsed fiscal months regardless of how far --until reaches.
export function fiscalMonthsElapsed(untilIso = DEFAULT_UNTIL) {
  const until = untilIso > FY_END ? FY_END : untilIso;
  const months = [];
  let cursor = FY_START;
  while (cursor <= until) {
    months.push(cursor);
    const d = new Date(`${cursor}T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + 1);
    cursor = d.toISOString().slice(0, 10);
  }
  return months;
}
