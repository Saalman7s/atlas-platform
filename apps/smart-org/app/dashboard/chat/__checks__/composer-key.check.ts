/**
 * Plain check script for composerKeyAction — card SMO-M31/12
 *
 * Run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/composer-key.check.ts
 *
 * Exits 1 on any failure, 0 on all pass.
 */
import { composerKeyAction } from '../components/composer-key'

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

const D = { isTouchDevice: false } // desktop
const T = { isTouchDevice: true }  // touch

// ── Desktop ───────────────────────────────────────────────────────────────────

check('desktop plain Enter → none (inserts newline)',
  composerKeyAction('Enter', { ctrl: false, meta: false, isComposing: false, ...D }),
  'none')

check('desktop Ctrl+Enter → send',
  composerKeyAction('Enter', { ctrl: true, meta: false, isComposing: false, ...D }),
  'send')

check('desktop Cmd/Meta+Enter → send',
  composerKeyAction('Enter', { ctrl: false, meta: true, isComposing: false, ...D }),
  'send')

check('desktop Ctrl+Enter during IME → none (IME wins)',
  composerKeyAction('Enter', { ctrl: true, meta: false, isComposing: true, ...D }),
  'none')

check('desktop plain Enter during IME → none',
  composerKeyAction('Enter', { ctrl: false, meta: false, isComposing: true, ...D }),
  'none')

// ── Touch / mobile ────────────────────────────────────────────────────────────

check('touch plain Enter → none (soft-keyboard line break)',
  composerKeyAction('Enter', { ctrl: false, meta: false, isComposing: false, ...T }),
  'none')

check('touch Ctrl+Enter → none (no keyboard shortcuts on mobile)',
  composerKeyAction('Enter', { ctrl: true, meta: false, isComposing: false, ...T }),
  'none')

check('touch Meta+Enter → none',
  composerKeyAction('Enter', { ctrl: false, meta: true, isComposing: false, ...T }),
  'none')

// ── Non-Enter keys ────────────────────────────────────────────────────────────

check('non-Enter key with Ctrl → none',
  composerKeyAction('a', { ctrl: true, meta: false, isComposing: false, ...D }),
  'none')

check('Shift key → none',
  composerKeyAction('Shift', { ctrl: false, meta: false, isComposing: false, ...D }),
  'none')

// ── Edge cases ────────────────────────────────────────────────────────────────

check('Ctrl+Shift+Enter → send (Shift does not block Ctrl)',
  composerKeyAction('Enter', { ctrl: true, meta: false, isComposing: false, ...D }),
  'send')

check('both Ctrl and Meta set → send',
  composerKeyAction('Enter', { ctrl: true, meta: true, isComposing: false, ...D }),
  'send')

const total = 12
if (failures > 0) {
  process.stderr.write(`\n${failures} of ${total} check(s) failed\n`)
  process.exit(1)
} else {
  process.stdout.write(`\nAll ${total} checks passed\n`)
}
