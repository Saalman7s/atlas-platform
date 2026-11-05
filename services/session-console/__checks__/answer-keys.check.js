#!/usr/bin/env node
'use strict';

// __checks__/answer-keys.check.js — SMO-M29 (6A) · SMO-M33/9+10 rewrite.
//
// Proves `computeAnswerKeys` (lib/answer.js) produces the exact key-token
// sequences measured live against the real CLI TUI (SMO-M33/9's own
// measurements, plus SMO-M33/10's five further disposable `claude --bg`
// sessions — see that function's own docstring for the session-by-session
// detail). The pre-SMO-M33/10 version of this check tested the OLD, buggy
// sequence (an unconditional `tab` after every question, and a second
// `tab`+`enter` pair whenever any question used free text) — this file
// replaces those expectations with the measured-correct ones; it does not
// just add cases alongside the old wrong ones.
//
//   node services/session-console/__checks__/answer-keys.check.js

const { computeAnswerKeys } = require('../lib/answer');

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

function throws(label, fn) {
  try {
    fn();
    console.error(`FAIL — ${label} (did not throw)`);
    failed++;
  } catch {
    console.log(`PASS — ${label}`);
    passed++;
  }
}

// ── case 1: single question, not multiSelect — no tab bar at all ──────────
// Card: "تک‌پرسش: ↓×index و بعد Enter."

check(
  'single question, index 0 → just enter (no downs, no tab bar)',
  computeAnswerKeys({ questions: [{ multiSelect: false }], answers: [[0]] }),
  ['enter'],
);

check(
  'single question, index 2 → two downs then enter',
  computeAnswerKeys({ questions: [{ multiSelect: false }], answers: [[2]] }),
  ['down', 'down', 'enter'],
);

// ── case 2: multiSelect followed by single-select ──────────────────────────
// multiSelect question (3 options, select indices 0 and 2), then a
// single-select question (index 0). SMO-M33/10 live-measured correction:
// the single-select's own Enter auto-advances — no `tab` before it, and no
// second `tab`+`enter` pair at the very end (the OLD sequence here was
// exactly the "rejected answer" overshoot bug: an extra `tab` moved the
// Review screen's cursor from "1. Submit answers" onto "2. Cancel").
check(
  'multiSelect (idx 0,2) + single-select (idx 0) → no overshoot tab, one final Enter',
  computeAnswerKeys({
    questions: [{ multiSelect: true }, { multiSelect: false }],
    answers: [[0, 2], [0]],
  }),
  ['enter', 'down', 'down', 'enter', 'tab', 'enter', 'enter'],
);

// A single multiSelect question (no second question) still gets a tab bar
// — just one question tab, then Submit. Live-measured (SMO-M33/10,
// disposable session, plain multiSelect alone): `tab,enter` — the final
// Enter is the SAME key this function always pushes; there is no separate
// "Review" screen to skip for N=1 without free text, this already is the
// whole of it.
check(
  'single multiSelect question (idx 1) → tab bar with just the question + submit',
  computeAnswerKeys({ questions: [{ multiSelect: true }], answers: [[1]] }),
  ['down', 'enter', 'tab', 'enter'],
);

// Unsorted multiSelect indices must still toggle ascending (cursor only
// moves forward within a question): [2,0] must produce the same keys as
// [0,2].
check(
  'multiSelect answers given out of order [2,0] toggle ascending, same as [0,2]',
  computeAnswerKeys({ questions: [{ multiSelect: true }], answers: [[2, 0]] }),
  ['enter', 'down', 'down', 'enter', 'tab', 'enter'],
);
check(
  'multiSelect [0,2] (already ascending) matches the same sequence',
  computeAnswerKeys({ questions: [{ multiSelect: true }], answers: [[0, 2]] }),
  ['enter', 'down', 'down', 'enter', 'tab', 'enter'],
);

// ── "multi-only": two multiSelect questions back to back ───────────────────
// SMO-M33/10's own card item (d). Both questions need their own explicit
// `tab` (Enter only toggles for multiSelect); only the very last `enter` is
// the shared, unconditional Review-submit key — never a second one.
check(
  'two multiSelect questions (idx 0 then idx 1) → tab after each, one final Enter',
  computeAnswerKeys({
    questions: [{ multiSelect: true }, { multiSelect: true }],
    answers: [[0], [1]],
  }),
  ['enter', 'tab', 'down', 'enter', 'tab', 'enter'],
);

// Single-select ending a question set also live-measured without
// multiSelect at all anywhere in the flow (SMO-M33/10, disposable session,
// two plain single-selects): the Review screen still appears and still
// needs exactly one Enter, even with no multiSelect/free-text involved.
check(
  'single-only, N=2 (idx 0 then idx 1) → no tabs anywhere, one final Enter',
  computeAnswerKeys({
    questions: [{ multiSelect: false }, { multiSelect: false }],
    answers: [[0], [1]],
  }),
  ['enter', 'down', 'enter', 'enter'],
);

// ── case 3: cancel — always Esc, regardless of questions/answers ──────────
// Card: "لغو: Esc."

check('cancel → esc alone', computeAnswerKeys({ cancel: true }), ['esc']);
check(
  'cancel wins even if questions/answers are also present',
  computeAnswerKeys({ cancel: true, questions: [{ multiSelect: false }], answers: [[0]] }),
  ['esc'],
);

// ── guard rails ─────────────────────────────────────────────────────────────

throws('empty questions array throws', () => computeAnswerKeys({ questions: [], answers: [] }));
throws('answers length mismatch throws', () =>
  computeAnswerKeys({ questions: [{ multiSelect: false }, { multiSelect: false }], answers: [[0]] }),
);
throws('single-select question given 2 answer indices throws', () =>
  computeAnswerKeys({
    questions: [{ multiSelect: false }, { multiSelect: false }],
    answers: [[0, 1], [0]],
  }),
);
throws('negative index throws', () => computeAnswerKeys({ questions: [{ multiSelect: false }], answers: [[-1]] }));

// ── SMO-M33/10's own measured example: [single, multi, single+freetext,
// single], answers [1],[0,2],[],[1], free text on Q3 ──────────────────────
check(
  'the card\'s own measured 4-question sequence',
  computeAnswerKeys({
    questions: [
      { multiSelect: false },
      { multiSelect: true },
      { multiSelect: false, optionCount: 3 },
      { multiSelect: false },
    ],
    answers: [[1], [0, 2], [], [1]],
    freeTexts: [null, null, 'FT', null],
  }),
  [
    'down', 'enter',
    'enter', 'down', 'down', 'enter', 'tab',
    'down', 'down', 'down', '__ft:2__', 'tab', 'enter',
    'down', 'enter',
    'enter',
  ],
);

// ── "دیگر" free-text option (SMO-M31/10b) ───────────────────────────────────
// Card's own measured sequences, documented in computeAnswerKeys's own
// docstring in lib/answer.js.

check(
  'single question (no tab bar), "دیگر" chosen → down×optionCount, __ft:0__, enter',
  computeAnswerKeys({
    questions: [{ multiSelect: false, optionCount: 3 }],
    answers: [[]],
    freeTexts: ['متن آزاد'],
  }),
  ['down', 'down', 'down', '__ft:0__', 'enter'],
);

// SMO-M33/10 live-measured correction: q0's own free-text row is
// `down,down,__ft:0__,tab,enter` — the `tab` only commits the typed text
// (cursor stays on q0's own tab); the `enter` right after it is what
// SELECTS that row and auto-advances to q1, same as rule #1 — the OLD
// sequence here was missing this `enter` entirely and had an extra `tab`
// before q1's own pick instead (the same overshoot shape as case 2 above).
check(
  'two questions, tab bar: q0 single-select "دیگر" then q1 regular index 1',
  computeAnswerKeys({
    questions: [{ multiSelect: false, optionCount: 2 }, { multiSelect: false }],
    answers: [[], [1]],
    freeTexts: ['x', null],
  }),
  ['down', 'down', '__ft:0__', 'tab', 'enter', 'down', 'enter', 'enter'],
);

// SMO-M33/10 card item (d): free text specifically in the LAST question —
// q0 is a plain pick, q1 (last) uses "دیگر". q1's own `tab,enter` already
// auto-advances straight to the Review screen (single-select rule), so
// only ONE more `enter` — not two — finishes it.
check(
  'free text in the LAST question (q1) after a plain pick on q0',
  computeAnswerKeys({
    questions: [{ multiSelect: false }, { multiSelect: false, optionCount: 2 }],
    answers: [[0], []],
    freeTexts: [null, 'y'],
  }),
  ['enter', 'down', 'down', '__ft:1__', 'tab', 'enter', 'enter'],
);

check(
  'single multiSelect question: checkbox at idx 1 ticked, then "دیگر" from the cursor\'s own position',
  computeAnswerKeys({
    questions: [{ multiSelect: true, optionCount: 3 }],
    answers: [[1]],
    freeTexts: ['x'],
  }),
  ['down', 'enter', 'down', 'down', '__ft:0__', 'tab', 'enter', 'enter'],
);

check(
  'multiSelect question with ONLY "دیگر" chosen (no checkboxes) → empty answers array is valid',
  computeAnswerKeys({
    questions: [{ multiSelect: true, optionCount: 2 }],
    answers: [[]],
    freeTexts: ['x'],
  }),
  ['down', 'down', '__ft:0__', 'tab', 'enter', 'enter'],
);

throws('"دیگر" without optionCount on the question throws (no tab bar)', () =>
  computeAnswerKeys({ questions: [{ multiSelect: false }], answers: [[]], freeTexts: ['x'] }),
);
throws('"دیگر" without optionCount on a tab-bar question throws', () =>
  computeAnswerKeys({
    questions: [{ multiSelect: true }],
    answers: [[]],
    freeTexts: ['x'],
  }),
);

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
