#!/usr/bin/env node
'use strict';

// __checks__/answer-keys.check.js — SMO-M29 (6A)
//
// Proves `computeAnswerKeys` (lib/answer.js) produces the exact key-token
// sequences the card's spike measured for its three named cases: a plain
// single question, a multiSelect question followed by a single-select
// question (the card's own worked example — apple+grape from 3 options,
// then "tea"), and cancel.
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

// ── case 2: the card's own worked example ──────────────────────────────────
// multiSelect question (3 options, select indices 0 and 2 — apple, grape),
// then a single-select question (index 0 — "tea"). Card's recorded
// sequence: Enter,↓,↓,Enter,Tab,Enter,Tab,Enter.

check(
  'multiSelect (idx 0,2) + single-select (idx 0) → card\'s own recorded sequence',
  computeAnswerKeys({
    questions: [{ multiSelect: true }, { multiSelect: false }],
    answers: [[0, 2], [0]],
  }),
  ['enter', 'down', 'down', 'enter', 'tab', 'enter', 'tab', 'enter'],
);

// A single multiSelect question (no second question) still gets a tab bar
// per the card ("یا multiSelect: نوار تب دارد") — just one question tab,
// then Submit.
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

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
