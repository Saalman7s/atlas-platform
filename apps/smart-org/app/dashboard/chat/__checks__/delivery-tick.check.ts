/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/delivery-tick.check.ts
 *
 * Verifies outcomeToTickStatus() from delivery-tick.ts.
 * Exits 1 on any failure, 0 on all pass.
 */
import { outcomeToTickStatus } from '../delivery-tick'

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

// ── message_matched → delivered ───────────────────────────────────────────────

check('message_matched: delivered=true → delivered',
  outcomeToTickStatus({ delivered: true, evidence: 'message_matched' }),
  'delivered')

check('message_matched: delivered=false (unexpected) → still delivered (evidence wins)',
  outcomeToTickStatus({ delivered: false, evidence: 'message_matched' }),
  'delivered')

// ── state_working → sent (1 tick, wait for transcript) ───────────────────────

check('state_working: delivered=true → sent',
  outcomeToTickStatus({ delivered: true, evidence: 'state_working' }),
  'sent')

// delivered=true with unrecognised evidence → sent (safe fallback)
check('delivered=true, unknown evidence → sent',
  outcomeToTickStatus({ delivered: true, evidence: 'some_future_signal' }),
  'sent')

// ── no_evidence_within_timeout ────────────────────────────────────────────────

check('no_evidence, queued=true → queued',
  outcomeToTickStatus({ delivered: false, evidence: 'no_evidence_within_timeout', queued: true }),
  'queued')

check('no_evidence, queued=false → error',
  outcomeToTickStatus({ delivered: false, evidence: 'no_evidence_within_timeout', queued: false }),
  'error')

check('no_evidence, queued absent → error',
  outcomeToTickStatus({ delivered: false, evidence: 'no_evidence_within_timeout' }),
  'error')

// ── other non-delivered → error ───────────────────────────────────────────────

check('delivered=false, evidence=null → error',
  outcomeToTickStatus({ delivered: false, evidence: null }),
  'error')

check('delivered=false, evidence=null, queued absent → error',
  outcomeToTickStatus({ delivered: false, evidence: null }),
  'error')

// ── result ────────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
} else {
  process.stdout.write(`\nAll checks passed.\n`)
}
