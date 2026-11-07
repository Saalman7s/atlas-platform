#!/usr/bin/env node
'use strict';

// __checks__/question-shape.check.js — SMO-M31/10e
//
// Proves `resolveQuestionShapes` (lib/answer.js) never guesses `multiSelect`
// for a question the transcript lookup (`findPendingAskUserQuestion`) has
// not caught up with yet — the measured bug: a freshly-opened AskUserQuestion
// can sit blocking in `state.json`'s `block` for 70+ seconds with ZERO
// matching lines in the transcript (live-measured, session 1cd43c85,
// SMO-M31/10e's own report), and the previous code defaulted
// `multiSelect: false` in exactly that window.
//
//   node services/session-console/__checks__/question-shape.check.js

const { resolveQuestionShapes } = require('../lib/answer');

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

// ── pending has the full, correctly-typed array → ok:true, shaped questions ──

check(
  'single question, pending has multiSelect:true + 3 options → ok with optionCount',
  resolveQuestionShapes({
    blockQuestions: [{ question: 'q', options: [{ label: 'a' }, { label: 'b' }, { label: 'c' }] }],
    pending: [{ multiSelect: true, header: 'h' }],
  }),
  { ok: true, questions: [{ multiSelect: true, optionCount: 3 }] },
);

check(
  'two questions, both resolved (one multiSelect, one not) → ok',
  resolveQuestionShapes({
    blockQuestions: [{ question: 'q1', options: [{ label: 'a' }] }, { question: 'q2', options: [] }],
    pending: [{ multiSelect: true }, { multiSelect: false }],
  }),
  { ok: true, questions: [{ multiSelect: true, optionCount: 1 }, { multiSelect: false, optionCount: 0 }] },
);

// ── pending missing entirely (transcript lookup found nothing / errored) ──
// — the exact race measured live: never guess `false`.

check(
  'pending is null (transcript not caught up yet) → ok:false, no guess',
  resolveQuestionShapes({ blockQuestions: [{ question: 'q', options: [] }], pending: null }),
  { ok: false },
);

// ── pending shorter than blockQuestions (only some questions caught up) ──

check(
  'pending has question 0 but not question 1 → ok:false for the WHOLE request',
  resolveQuestionShapes({
    blockQuestions: [{ question: 'q1', options: [] }, { question: 'q2', options: [] }],
    pending: [{ multiSelect: false }],
  }),
  { ok: false },
);

// ── multiSelect present but not a real boolean (malformed/partial parse) ──

check(
  'pending[i].multiSelect is not a boolean (undefined) → ok:false',
  resolveQuestionShapes({
    blockQuestions: [{ question: 'q', options: [] }],
    pending: [{ header: 'h' }],
  }),
  { ok: false },
);

check(
  'pending[i].multiSelect is null → ok:false (null is not a known boolean)',
  resolveQuestionShapes({
    blockQuestions: [{ question: 'q', options: [] }],
    pending: [{ multiSelect: null }],
  }),
  { ok: false },
);

// ── blockQuestions itself malformed → ok:false, never throws ──

check(
  'blockQuestions is not an array → ok:false',
  resolveQuestionShapes({ blockQuestions: undefined, pending: null }),
  { ok: false },
);

// ── question with no `options` array → optionCount 0, still resolved ──

check(
  'question with missing options array → optionCount 0',
  resolveQuestionShapes({
    blockQuestions: [{ question: 'q' }],
    pending: [{ multiSelect: false }],
  }),
  { ok: true, questions: [{ multiSelect: false, optionCount: 0 }] },
);

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
