#!/usr/bin/env node
'use strict';

// __checks__/question-shape-screen.check.js — SMO-M31/10f
//
// Proves `parseQuestionShapeFromScreen` (lib/answer.js) against the REAL
// `claude attach` screens measured for this card: two disposable sessions
// (station zeynali, haiku), one asking a plain single-select question
// (short c885ddba) and one asking a multiSelect question (short 8d8749a5).
// Both fixtures under __checks__/fixtures/ are the UNEDITED, ANSI-cleaned
// text `attach_answer.py` itself would print as `stdout` (same regex,
// applied the same way, see that script's own `main()`).
//
//   node services/session-console/__checks__/question-shape-screen.check.js

const fs = require('node:fs');
const path = require('node:path');
const { parseQuestionShapeFromScreen } = require('../lib/answer');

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

const singleSelectScreen = fs.readFileSync(
  path.join(__dirname, 'fixtures', 'question-screen-single-select.txt'),
  'utf8',
);
const multiSelectScreen = fs.readFileSync(path.join(__dirname, 'fixtures', 'question-screen-multiselect.txt'), 'utf8');

// ── real single-select screen (header "رنگ", options "آبی"/"سبز") ─────────
// No `[]` checkbox glyph anywhere — plain radio-style selection.

check(
  'real single-select screen → multiSelect: false',
  parseQuestionShapeFromScreen(singleSelectScreen, 1),
  { ok: true, questions: [{ multiSelect: false }] },
);

// ── real multiSelect screen (header "میوه", options "سیب"/"موز"/"انگور") ──
// Literal `[]` before every option, including "Type something." — the tab
// bar's own "✔Submit" tab is further corroboration, not required by the
// function itself.

check(
  'real multiSelect screen → multiSelect: true',
  parseQuestionShapeFromScreen(multiSelectScreen, 1),
  { ok: true, questions: [{ multiSelect: true }] },
);

// ── guard rails — never guess ──────────────────────────────────────────────

check(
  'two questions on screen (unsupported — needs per-tab navigation) → ok:false even on a real multiSelect screen',
  parseQuestionShapeFromScreen(multiSelectScreen, 2),
  { ok: false },
);

check('questionCount 0 → ok:false', parseQuestionShapeFromScreen(singleSelectScreen, 0), { ok: false });

check(
  'empty/garbled capture (no footer at all) → ok:false, never guesses false',
  parseQuestionShapeFromScreen('', 1),
  { ok: false },
);

check(
  'non-string screenText → ok:false',
  parseQuestionShapeFromScreen(undefined, 1),
  { ok: false },
);

check(
  'text with the footer but no checkbox glyph and no "Submit" → multiSelect: false (same as the real single-select fixture, synthetic)',
  parseQuestionShapeFromScreen('کدام رنگ؟❯1.آبی2.سبزEnter to select · ↑/↓ to navigate · Esc to cancel', 1),
  { ok: true, questions: [{ multiSelect: false }] },
);

check(
  'text with the footer AND a checkbox glyph with a space ("[ ]") still reads as multiSelect: true',
  parseQuestionShapeFromScreen('کدام میوه؟❯1.[ ]سیبEnter to select · ↑/↓ to navigate · Esc to cancel', 1),
  { ok: true, questions: [{ multiSelect: true }] },
);

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
