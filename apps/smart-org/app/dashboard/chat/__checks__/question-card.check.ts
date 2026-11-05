/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/question-card.check.ts
 *
 * Verifies resolveIsMulti(), isShapeUnknown(), parse409ErrorCode(), and
 * snapshotUnchanged() from question-card.ts.
 * Exits 1 on any failure, 0 on all pass.
 */
import { resolveIsMulti, isShapeUnknown, parse409ErrorCode, snapshotUnchanged } from '../question-card'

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

// ── resolveIsMulti ────────────────────────────────────────────────────────────

// true → checkboxes (confirmed multi-select)
check('resolveIsMulti(true) → true',
  resolveIsMulti(true), true)

// false → radio (confirmed single-select)
check('resolveIsMulti(false) → false',
  resolveIsMulti(false), false)

// null → radio (shape unresolved; safe default is never multi)
check('resolveIsMulti(null) → false',
  resolveIsMulti(null), false)

// undefined → radio (same as null)
check('resolveIsMulti(undefined) → false',
  resolveIsMulti(undefined), false)

// ── isShapeUnknown ────────────────────────────────────────────────────────────

check('isShapeUnknown(null) → true',
  isShapeUnknown(null), true)

check('isShapeUnknown(undefined) → true',
  isShapeUnknown(undefined), true)

check('isShapeUnknown(true) → false',
  isShapeUnknown(true), false)

check('isShapeUnknown(false) → false',
  isShapeUnknown(false), false)

// ── parse409ErrorCode ─────────────────────────────────────────────────────────

// Known upstream codes pass through verbatim
check('parse409ErrorCode — question_changed',
  parse409ErrorCode({ error: 'question_changed' }), 'question_changed')

check('parse409ErrorCode — question_shape_unknown',
  parse409ErrorCode({ error: 'question_shape_unknown' }), 'question_shape_unknown')

check('parse409ErrorCode — answer_in_progress',
  parse409ErrorCode({ error: 'answer_in_progress' }), 'answer_in_progress')

// Future unknown codes also pass through (questionAnswerErrorFor handles fallback)
check('parse409ErrorCode — unknown future code',
  parse409ErrorCode({ error: 'some_new_code' }), 'some_new_code')

// Missing / null body → safe fallback
check('parse409ErrorCode — null body',
  parse409ErrorCode(null), 'question_changed')

check('parse409ErrorCode — empty object',
  parse409ErrorCode({}), 'question_changed')

// Empty-string error → fallback (not a valid code)
check('parse409ErrorCode — empty string error',
  parse409ErrorCode({ error: '' }), 'question_changed')

// Non-string error → fallback
check('parse409ErrorCode — numeric error',
  parse409ErrorCode({ error: 42 }), 'question_changed')

// ── snapshotUnchanged ─────────────────────────────────────────────────────────

check('snapshotUnchanged — same hash → keep',
  snapshotUnchanged('abc123', 'abc123'), true)

check('snapshotUnchanged — different hash → reset',
  snapshotUnchanged('abc123', 'def456'), false)

check('snapshotUnchanged — both empty → keep',
  snapshotUnchanged('', ''), true)

check('snapshotUnchanged — one empty → reset',
  snapshotUnchanged('abc123', ''), false)

// ── done ─────────────────────────────────────────────────────────────────────

if (failures === 0) {
  process.stdout.write(`\nAll checks passed.\n`)
  process.exit(0)
} else {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
}
