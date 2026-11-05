/**
 * SMO-M33/4 (#4). One shared "under the message" timestamp formatter for
 * session-chat.tsx, built on `@atlas/persian-date` — replaces three
 * separate inline `toPersianDigits(new Date(x).toLocaleTimeString('fa-IR'))`
 * call sites that only ever showed the clock time, never the date, so an
 * old message read as if it had just arrived.
 *
 * Saeed's words: today → «امروز ۱۴:۳۵»; yesterday → «دیروز …»; older →
 * Jalali date + time, e.g. «۱۲ آبان، ۱۴:۳۵» (year appended only when it
 * isn't the current Jalali year). All digits/month names come from
 * `Intl`'s `fa-IR` locale (same approach `@atlas/persian-date`'s own
 * `toJalali`/`toJalaliDateTime` use) — Persian digits natively, no manual
 * digit-mapping. The current-year check reuses `getJalaliYear`, the one
 * piece `@atlas/persian-date` already exports for exactly this.
 *
 * Pure and side-effect-free (the optional `now` param exists so
 * `__checks__/message-time.check.ts` can test "today"/"yesterday"
 * deterministically without mocking the system clock).
 */
import { getJalaliYear } from '@atlas/persian-date'

const TEHRAN_TZ = 'Asia/Tehran'

/** Calendar-day difference (`now`'s day − `d`'s day) in the Tehran
 * timezone, using a Gregorian-calendar day count — Jalali and Gregorian
 * share the same midnight, so this is correct for both. */
function tehranDayDiff(now: Date, d: Date): number {
  const dayKey = (x: Date) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: TEHRAN_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(x)
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? NaN)
    return Date.UTC(get('year'), get('month') - 1, get('day'))
  }
  return Math.round((dayKey(now) - dayKey(d)) / 86_400_000)
}

/**
 * Formats a message timestamp the way a human reads it: «امروز ۱۴:۳۵»,
 * «دیروز ۰۹:۱۰», or «۱۲ آبان، ۱۴:۳۵» (+ year if not the current Jalali
 * year). Returns '—' for an unparseable input.
 */
export function formatMessageTimeFa(input: string | Date | number, now: Date = new Date()): string {
  const d = input instanceof Date ? input : new Date(input)
  if (isNaN(d.getTime())) return '—'

  const time = d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: TEHRAN_TZ })
  const diff = tehranDayDiff(now, d)

  if (diff <= 0) return `امروز ${time}`
  if (diff === 1) return `دیروز ${time}`

  const sameYear = getJalaliYear(d) === getJalaliYear(now)
  const dateLabel = d.toLocaleDateString('fa-IR', {
    day: 'numeric',
    month: 'long',
    timeZone: TEHRAN_TZ,
    ...(sameYear ? {} : { year: 'numeric' }),
  })
  return `${dateLabel}، ${time}`
}
