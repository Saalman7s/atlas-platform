#!/usr/bin/env node
'use strict';

// __checks__/question-shape-cache.check.js — SMO-M33/7.
//
// Proves `lib/question-shape-cache.js` (hit/miss/eviction-on-snapshot-
// mismatch) AND the per-session lock (`lib/answer.js`'s
// `tryAcquireAnswerLock`/`releaseAnswerLock`) that gates every cache fill
// — the mechanism `server.js`'s GET kickoff and POST peek both rely on to
// guarantee "a peek never races an answer attach" and "never start a
// second peek" (this card's own wording). The cache module itself has no
// lock of its own — it is a pure key/value store; the single-flight
// guarantee is the ANSWER lock, shared with `handleAnswer`, not a
// peek-specific one. Proving that shared lock here (rather than only in a
// server.js integration test) is the sturdier check: it is the SAME
// primitive a real concurrent GET-poll-vs-POST-answer race would hit.
//
//   node services/session-console/__checks__/question-shape-cache.check.js

const {
  getCachedQuestionShapes,
  setCachedQuestionShapes,
  clearCachedQuestionShapes,
} = require('../lib/question-shape-cache');
const { tryAcquireAnswerLock, releaseAnswerLock } = require('../lib/answer');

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

const station = 'zeynali';
const short = 'cache-check-short';
clearCachedQuestionShapes(station, short); // isolate from any other check's leftovers in this process

// ── hit ──────────────────────────────────────────────────────────────────

const questionsA = [{ multiSelect: false, optionCount: 2 }, { multiSelect: true, optionCount: 3 }];
setCachedQuestionShapes(station, short, 'snapA', questionsA);
check('set then get with the SAME snapshot → hit, same questions array', getCachedQuestionShapes(station, short, 'snapA'), questionsA);

// ── miss (never cached) ─────────────────────────────────────────────────

check(
  'different short, never cached → miss (null)',
  getCachedQuestionShapes(station, 'some-other-short', 'snapA'),
  null,
);

// ── eviction when the snapshot changes ──────────────────────────────────

check(
  'same station/short, DIFFERENT snapshot → miss (stale entry evicted, not served)',
  getCachedQuestionShapes(station, short, 'snapB'),
  null,
);
check(
  'eviction proof: a FOLLOW-UP get for the ORIGINAL snapshot is now ALSO a miss — the stale entry was actually removed, not just skipped once',
  getCachedQuestionShapes(station, short, 'snapA'),
  null,
);

// ── re-fill after eviction works (not permanently poisoned) ─────────────

const questionsB = [{ multiSelect: true, optionCount: 1 }];
setCachedQuestionShapes(station, short, 'snapB', questionsB);
check('re-set after eviction, get with the NEW snapshot → hit', getCachedQuestionShapes(station, short, 'snapB'), questionsB);

clearCachedQuestionShapes(station, short);

// ── one peek in flight — the shared per-session answer lock, SMO-M29/6A ──
// (`tryAcquireAnswerLock`/`releaseAnswerLock`), is what server.js's GET
// kickoff and handleAnswer's POST peek both acquire before running a peek
// or caching its result — the SAME lock, so a peek can never run
// concurrently with either a real answer attach OR a second peek for the
// same session.

const lockKey = `${station}/${short}`;
check('first acquire for a session with no in-flight peek/answer → succeeds', tryAcquireAnswerLock(lockKey), true);
check(
  'second acquire for the SAME session while the first is still held → fails (no second peek, no racing attach)',
  tryAcquireAnswerLock(lockKey),
  false,
);
releaseAnswerLock(lockKey);
check('acquire again after release → succeeds (not permanently stuck)', tryAcquireAnswerLock(lockKey), true);
releaseAnswerLock(lockKey);

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
