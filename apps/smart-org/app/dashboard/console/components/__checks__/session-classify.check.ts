/**
 * Plain check script — run with:
 *   npx tsx apps/smart-org/app/dashboard/console/components/__checks__/session-classify.check.ts
 *
 * Verifies all four colour-class branches of classifySession.
 * Exits 1 on any failure, 0 on all pass.
 */
import { classifySession } from '../session-classify'
import type { ConsoleSessionRow } from '../../types'

function base(overrides: Partial<ConsoleSessionRow>): ConsoleSessionRow {
  return { station: 'test', ...overrides }
}

let failures = 0

function check(label: string, got: string, want: string) {
  if (got === want) {
    process.stdout.write(`ok   ${label}\n`)
  } else {
    process.stderr.write(`FAIL ${label}: got "${got}", want "${want}"\n`)
    failures++
  }
}

// ── four colour cases ──────────────────────────────────────────────────────

// YELLOW: blocked + live process
check('blocked + pid  → question',
  classifySession(base({ state: 'blocked', pid: 1234 })), 'question')

// RED: failed
check('failed         → disconnected',
  classifySession(base({ state: 'failed' })), 'disconnected')

// YELLOW too: blocked without process (exited while waiting for a human)
check('blocked no pid → question',
  classifySession(base({ state: 'blocked' })), 'question')
check('blocked + limit detail → disconnected',
  classifySession(base({ state: 'blocked', detail: 'You hit your limit' })), 'disconnected')

// RED: limit phrase in detail (idle state but detail reveals limit)
check('session limit detail → disconnected',
  classifySession(base({ state: 'idle', detail: 'session limit reached' })), 'disconnected')

check('hit your limit detail → disconnected',
  classifySession(base({ state: 'idle', detail: 'You have hit your limit for this week.' })), 'disconnected')

check('low memory detail → disconnected',
  classifySession(base({ state: 'idle', detail: 'retired due to low memory' })), 'disconnected')

// YELLOW: AskUserQuestion pending — CLI sets state='working', status='waiting'
// (SMO-M29/7 fix: before this fix 'working' + 'waiting' mapped to 'active')
check('working + status waiting → question',
  classifySession(base({ state: 'working', status: 'waiting' })), 'question')

// GREEN: working without a pending question
check('working        → active',
  classifySession(base({ state: 'working' })), 'active')

// GREY: calm states
check('idle           → calm',
  classifySession(base({ state: 'idle' })), 'calm')

check('done           → calm',
  classifySession(base({ state: 'done' })), 'calm')

check('stopped        → calm',
  classifySession(base({ state: 'stopped' })), 'calm')

check('unknown state  → calm',
  classifySession(base({ state: 'some-future-state' })), 'calm')

// ── summary ────────────────────────────────────────────────────────────────

if (failures > 0) {
  process.stderr.write(`\n${failures} check(s) failed\n`)
  process.exit(1)
}
process.stdout.write('\nall checks passed\n')
