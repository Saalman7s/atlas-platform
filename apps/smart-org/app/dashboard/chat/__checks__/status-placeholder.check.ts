/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/status-placeholder.check.ts
 *
 * Verifies statusPlaceholder() from status-placeholder.ts.
 * Exits 1 on any failure, 0 on all pass.
 */
import { statusPlaceholder } from '../status-placeholder'

let failures = 0

function check(label: string, got: unknown, want: unknown) {
  const gotStr = JSON.stringify(got)
  const wantStr = JSON.stringify(want)
  if (gotStr === wantStr) {
    process.stdout.write(`ok   ${label}\n`)
  } else {
    process.stderr.write(`FAIL ${label}: got ${gotStr}, want ${wantStr}\n`)
    failures++
  }
}

// ── no detail ─────────────────────────────────────────────────────────────────

check('null row → plain default',
  statusPlaceholder(null),
  'منتظر پیام شما…')

check('undefined row → plain default',
  statusPlaceholder(undefined),
  'منتظر پیام شما…')

check('row with no detail → plain default',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345' }),
  'منتظر پیام شما…')

check('row with empty-string detail → plain default',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: '' }),
  'منتظر پیام شما…')

// ── Persian detail (rule 1) ────────────────────────────────────────────────────

check('Persian detail from agent → "منتظر پیام شما — <detail>"',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'SMO-M33/1 روی 3019؛ منتظر تأیید smo-prod-10 برای prod' }),
  'منتظر پیام شما — SMO-M33/1 روی 3019؛ منتظر تأیید smo-prod-10 برای prod')

check('pure-Persian detail → appended',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'در حال بررسی' }),
  'منتظر پیام شما — در حال بررسی')

// ── known English CLI strings (rule 2) ────────────────────────────────────────

check('"You hit your limit" → Persian limit message',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'You hit your limit' }),
  'منتظر پیام شما — سقف مصرف سشن پر شده است')

check('"You have hit your limit for this week." → Persian limit message',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'You have hit your limit for this week.' }),
  'منتظر پیام شما — سقف مصرف سشن پر شده است')

check('"session limit reached" → Persian limit message',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'session limit reached' }),
  'منتظر پیام شما — سقف مصرف سشن پر شده است')

check('"retired due to low memory" → Persian memory message',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'retired due to low memory' }),
  'منتظر پیام شما — حافظه‌ی دستگاه کم بود')

check('"low memory" → Persian memory message',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'low memory' }),
  'منتظر پیام شما — حافظه‌ی دستگاه کم بود')

// ── unknown English (rule 3) ───────────────────────────────────────────────────

check('unknown English detail → plain default (no raw ASCII on screen)',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'waiting for approval from smo-prod-10' }),
  'منتظر پیام شما…')

check('mixed English detail not matching patterns → plain default',
  statusPlaceholder({ station: 'zeynali', name: 'x', sessionId: 'abc12345', detail: 'some unknown cli status' }),
  'منتظر پیام شما…')

// ── result ────────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
} else {
  process.stdout.write(`\nAll checks passed.\n`)
}
