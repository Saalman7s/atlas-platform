#!/usr/bin/env node
'use strict';

// __checks__/message-route.check.js — SMO-M31/9c
//
// Proves `lib/wake.js`'s `decideNotRunningRoute(targetState, hasOpenQuestion,
// wakeableStates)` — the pure decision `server.js`'s `handleMessageViaAttach`
// now reduces its "no live pid" branch to, so the fix (a real secretary
// session with `state=blocked`, no pid, no open question, stuck forever
// behind a flat `409 session_blocked_needs_wake`) can be proven without a
// fake pty/session:
//
//   1. `hasOpenQuestion: true` (any state) -> always 'reject'/'question_open'
//      — typing must never fall through to a wake, question or not.
//   2. `hasOpenQuestion: false`, `targetState` in the wakeable set
//      (including 'blocked', the measured bug) -> 'wake'.
//   3. `hasOpenQuestion: false`, `targetState` NOT in the wakeable set
//      (e.g. 'working' — should never reach this function in practice,
//      since the caller only calls it when `!running`, but the pure
//      function must still fail closed) -> 'reject'/'not_wakeable'.
//
//   node services/session-console/__checks__/message-route.check.js

const { decideNotRunningRoute } = require('../lib/wake');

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

const WAKEABLE = new Set(['stopped', 'done', 'blocked', 'failed']);

// --- the measured bug's own fix ---------------------------------------------

check(
  "'blocked', no open question -> wake (the measured bug: this used to be a flat 409)",
  decideNotRunningRoute('blocked', false, WAKEABLE),
  { route: 'wake' },
);

check(
  "'blocked', OPEN question -> reject/question_open, never wake (never type into an open question)",
  decideNotRunningRoute('blocked', true, WAKEABLE),
  { route: 'reject', error: 'question_open' },
);

// --- open question wins regardless of state ---------------------------------

check(
  "'stopped', open question -> reject/question_open (hasOpenQuestion checked FIRST, before the wakeable-set check)",
  decideNotRunningRoute('stopped', true, WAKEABLE),
  { route: 'reject', error: 'question_open' },
);

// --- the other three wakeable states, unaffected by this card --------------

for (const state of ['stopped', 'done', 'failed']) {
  check(`'${state}', no open question -> wake (unchanged behaviour)`, decideNotRunningRoute(state, false, WAKEABLE), {
    route: 'wake',
  });
}

// --- not in the wakeable set at all -----------------------------------------

check(
  "'idle', no open question -> reject/not_wakeable (fails closed, never guessed)",
  decideNotRunningRoute('idle', false, WAKEABLE),
  { route: 'reject', error: 'not_wakeable' },
);

check(
  "'working', no open question -> reject/not_wakeable (defensive: this function must stay correct even called out of the caller's intended order)",
  decideNotRunningRoute('working', false, WAKEABLE),
  { route: 'reject', error: 'not_wakeable' },
);

console.log(`\n${passed} checks: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
