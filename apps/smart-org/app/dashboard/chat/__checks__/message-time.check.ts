/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/message-time.check.ts
 *
 * Verifies formatMessageTimeFa() from message-time.ts: today / yesterday /
 * older-same-year / older-different-year, with a fixed `now` so it never
 * depends on the real system clock.
 */
import { formatMessageTimeFa } from '../message-time'

let failures = 0

function check(label: string, got: unknown, want: unknown) {
  if (got === want) {
    process.stdout.write(`ok   ${label}\n`)
  } else {
    process.stderr.write(`FAIL ${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}\n`)
    failures++
  }
}

// Fixed "now": 2026-11-05 14:35 Tehran time (UTC+3:30) → 11:05 UTC.
const NOW = new Date('2026-11-05T11:05:00.000Z')

check('today, earlier same day → امروز + time',
  formatMessageTimeFa('2026-11-05T07:00:00.000Z', NOW), 'امروز ۱۰:۳۰')

check('today, exact now → امروز + time',
  formatMessageTimeFa(NOW.toISOString(), NOW), 'امروز ۱۴:۳۵')

check('yesterday (Tehran calendar day before) → دیروز + time',
  formatMessageTimeFa('2026-11-04T20:00:00.000Z', NOW), 'دیروز ۲۳:۳۰')

check('two days ago, same Jalali year → day + month + time, no year',
  formatMessageTimeFa('2026-11-03T11:05:00.000Z', NOW), '۱۲ آبان، ۱۴:۳۵')

// Roughly a year earlier — different Jalali year → year appended.
check('older, different Jalali year → day + month + year + time',
  formatMessageTimeFa('2025-08-20T11:05:00.000Z', NOW), '۲۹ مرداد ۱۴۰۴، ۱۴:۳۵')

check('invalid input → em dash fallback',
  formatMessageTimeFa('not-a-date', NOW), '—')

check('future timestamp (clock skew) falls back to "امروز"',
  formatMessageTimeFa('2026-11-06T11:05:00.000Z', NOW), 'امروز ۱۴:۳۵')

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
} else {
  process.stdout.write(`\nAll checks passed.\n`)
}
