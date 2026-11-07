/**
 * Plain check script — run with:
 *   /home/saeed/projects/atlas-platform/node_modules/.bin/tsx \
 *     apps/smart-org/app/dashboard/chat/__checks__/question-card.check.ts
 *
 * Verifies resolveIsMulti(), isShapeUnknown(), parse409ErrorCode(),
 * snapshotUnchanged(), isQuestionAnswered(), and clampStep() from
 * question-card.ts.
 * Exits 1 on any failure, 0 on all pass.
 */
import { resolveIsMulti, isShapeUnknown, parse409ErrorCode, snapshotUnchanged, isQuestionAnswered, clampStep } from '../question-card'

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

// ── isQuestionAnswered ────────────────────────────────────────────────────────

// Real option chosen → answered
check('isQuestionAnswered — real option chosen',
  isQuestionAnswered(0, new Map([[0, new Set([1])]]), new Set(), new Map()), true)

// No selection → not answered
check('isQuestionAnswered — no selection',
  isQuestionAnswered(0, new Map(), new Set(), new Map()), false)

// Empty Set → not answered
check('isQuestionAnswered — empty Set',
  isQuestionAnswered(0, new Map([[0, new Set()]]), new Set(), new Map()), false)

// «دیگر» chosen with non-empty text → answered
check('isQuestionAnswered — other chosen with text',
  isQuestionAnswered(0, new Map(), new Set([0]), new Map([[0, 'some text']])), true)

// «دیگر» chosen but empty text → not answered
check('isQuestionAnswered — other chosen empty text',
  isQuestionAnswered(0, new Map(), new Set([0]), new Map([[0, '']])), false)

// «دیگر» chosen whitespace-only text → not answered
check('isQuestionAnswered — other chosen whitespace text',
  isQuestionAnswered(0, new Map(), new Set([0]), new Map([[0, '   ']])), false)

// Different qi — real option on qi=1 does not answer qi=0
check('isQuestionAnswered — different qi',
  isQuestionAnswered(0, new Map([[1, new Set([0])]]), new Set(), new Map()), false)

// «دیگر» on qi=1 does not affect qi=0
check('isQuestionAnswered — other on different qi',
  isQuestionAnswered(0, new Map(), new Set([1]), new Map([[1, 'text']])), false)

// ── clampStep ─────────────────────────────────────────────────────────────────

// Step within range → unchanged
check('clampStep — in range', clampStep(1, 3), 1)

// Step at zero → unchanged
check('clampStep — at 0', clampStep(0, 3), 0)

// Step at last index → unchanged
check('clampStep — at last', clampStep(2, 3), 2)

// Step exceeds total → clamped to last
check('clampStep — over last', clampStep(5, 3), 2)

// Step negative → clamped to 0
check('clampStep — negative', clampStep(-1, 3), 0)

// Total zero → always 0
check('clampStep — total 0', clampStep(2, 0), 0)

// Total 1 → only valid step is 0
check('clampStep — total 1', clampStep(0, 1), 0)
check('clampStep — total 1 over', clampStep(3, 1), 0)

// ── done ─────────────────────────────────────────────────────────────────────

if (failures === 0) {
  process.stdout.write(`\nAll checks passed.\n`)
  process.exit(0)
} else {
  process.stderr.write(`\n${failures} check(s) failed.\n`)
  process.exit(1)
}
