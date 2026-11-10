// Persian digits (U+06F0–U+06F9) — display-only conversion.
// Never pass the output back to a numeric parser; `toLatinDigits` (this package) is the reverse.
//
// Companion to `to-latin-digits.ts` in this package — same style, opposite direction.
// Only ASCII digits 0-9 are replaced; whitespace, hyphens, and all other characters
// pass through unchanged, so e.g. `toPersianDigits('1405-08')` → `'۱۴۰۵-۰۸'`.

/** Replaces every ASCII digit 0–9 with its Persian (Extended Arabic-Indic) counterpart. */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}
