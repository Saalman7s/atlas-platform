#!/usr/bin/env node
'use strict';

// __checks__/question-shape-tabs.check.js — SMO-M33/7.
//
// Proves `parseQuestionShapesFromTabScreens` (lib/answer.js) against a
// faithful 4-question mix fixture (single/multi/single-with-«دیگر»/single)
// — the exact shape the card's own live test plan uses, built the same
// way as the real single-screen fixtures (`question-screen-*.txt`:
// Persian header/options, the literal "Enter to select" footer, a `[]`/
// `[ ]` checkbox glyph ONLY on the multiSelect tab) and the SAME
// `===CAPTURE i===\n<screen>` framing `lib/attach_peek_tabs.py` itself
// prints, one capture per question, 0-indexed, already in index order
// (see that script's own docstring for why the last tab is captured on
// the backward pass but still printed in its natural slot).
//
//   node services/session-console/__checks__/question-shape-tabs.check.js

const fs = require('node:fs');
const path = require('node:path');
const { parseQuestionShapesFromTabScreens } = require('../lib/answer');

let passed = 0;
let failed = 0;

function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    console.log(`PASS — ${label}`);
    passed++;
  } else {
    console.error(`FAIL — ${label} (got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)})`);
    failed++;
  }
}

const fourMix = fs.readFileSync(path.join(__dirname, 'fixtures', 'question-tabs-4-mix.txt'), 'utf8');

// ── faithful 4-question mix: single, multi, single+«دیگر», single ────────

check('4-question mix → resolves all 4, [] glyph only flips question 1', parseQuestionShapesFromTabScreens(fourMix, 4), {
  ok: true,
  questions: [{ multiSelect: false }, { multiSelect: true }, { multiSelect: false }, { multiSelect: false }],
});

// ── guard rails — never guess ──────────────────────────────────────────────

check('n=1 (no tab bar, out of scope for this parser) → ok:false', parseQuestionShapesFromTabScreens(fourMix, 1), {
  ok: false,
});

check('n=0 → ok:false', parseQuestionShapesFromTabScreens(fourMix, 0), { ok: false });

check('n larger than captures present (missing capture 4/5) → ok:false, never guesses', parseQuestionShapesFromTabScreens(fourMix, 6), {
  ok: false,
});

check('non-string screens → ok:false', parseQuestionShapesFromTabScreens(undefined, 4), { ok: false });

check('empty string → ok:false', parseQuestionShapesFromTabScreens('', 4), { ok: false });

const missingFooter =
  '===CAPTURE 0===\nکدام رنگ؟❯1.آبی2.سبز\n===CAPTURE 1===\nکدام میوه؟❯1.[]سیبEnter to select · ↑/↓ to navigate · Esc to cancel';
check(
  'one capture missing its own "Enter to select" footer → ok:false for the WHOLE result, not just that question',
  parseQuestionShapesFromTabScreens(missingFooter, 2),
  { ok: false },
);

const outOfOrderMarkers =
  '===CAPTURE 1===\nکدام میوه؟❯1.[]سیبEnter to select · ↑/↓ to navigate · Esc to cancel\n===CAPTURE 0===\nکدام رنگ؟❯1.آبی2.سبزEnter to select · ↑/↓ to navigate · Esc to cancel';
check(
  'captures printed out of order (defensive — script always prints in order, but the parser indexes by the marker number, not position) → resolves correctly',
  parseQuestionShapesFromTabScreens(outOfOrderMarkers, 2),
  { ok: true, questions: [{ multiSelect: false }, { multiSelect: true }] },
);

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
