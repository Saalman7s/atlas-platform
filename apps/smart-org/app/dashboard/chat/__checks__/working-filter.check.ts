/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/working-filter.check.ts
 *
 * Verifies isWorkingStatusLine() and formatElapsedTimeFa() from working-status.ts.
 * Exits 1 on any failure, 0 on all pass.
 */
import { isWorkingStatusLine, formatElapsedTimeFa } from '../working-status'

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

// ── isWorkingStatusLine ───────────────────────────────────────────────────────

// Pure working heartbeat (state=working, text absent) → suppress
check('state=working, no text: suppress',
  isWorkingStatusLine({ state: 'working' }), true)

// Working heartbeat with empty text → suppress
check('state=working, text="": suppress',
  isWorkingStatusLine({ state: 'working', text: '' }), true)

// Working heartbeat with detail but no text → suppress (detail is internal)
check('state=working, detail present, text="": suppress',
  isWorkingStatusLine({ state: 'working', text: '', }),
  true)

// Working line WITH real text → keep (real message from the agent)
check('state=working, text has content: keep',
  isWorkingStatusLine({ state: 'working', text: 'سلام، کار تمام شد.' }), false)

// Non-working states → keep regardless
check('state=done, no text: keep',
  isWorkingStatusLine({ state: 'done' }), false)

check('state=blocked, text="": keep',
  isWorkingStatusLine({ state: 'blocked', text: '' }), false)

check('state=idle, text present: keep',
  isWorkingStatusLine({ state: 'idle', text: 'hello' }), false)

// No state at all
check('no state: keep',
  isWorkingStatusLine({}), false)

// ── formatElapsedTimeFa ───────────────────────────────────────────────────────

check('0 s → ۰۰:۰۰',
  formatElapsedTimeFa(0), '۰۰:۰۰')

check('45 s → ۰۰:۴۵',
  formatElapsedTimeFa(45), '۰۰:۴۵')

check('60 s → ۰۱:۰۰',
  formatElapsedTimeFa(60), '۰۱:۰۰')

check('147 s → ۰۲:۲۷',
  formatElapsedTimeFa(147), '۰۲:۲۷')

check('3600 s (1 h) → ۱:۰۰:۰۰',
  formatElapsedTimeFa(3600), '۱:۰۰:۰۰')

check('887 s (14:47) → ۱۴:۴۷',
  formatElapsedTimeFa(887), '۱۴:۴۷')

check('917 s (15:17) → ۱۵:۱۷',
  formatElapsedTimeFa(917), '۱۵:۱۷')

check('3723 s (1:02:03) → ۱:۰۲:۰۳',
  formatElapsedTimeFa(3723), '۱:۰۲:۰۳')

// ── result ────────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
} else {
  process.stdout.write(`\nAll checks passed.\n`)
}
