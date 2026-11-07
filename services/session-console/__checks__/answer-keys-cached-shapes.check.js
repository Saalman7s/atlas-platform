#!/usr/bin/env node
'use strict';

// __checks__/answer-keys-cached-shapes.check.js — SMO-M33/7.
//
// Proves the exact fallback chain `handleAnswer` (POST .../answer,
// server.js) now runs when the transcript hasn't resolved `multiSelect`
// yet: `resolveQuestionShapes` (transcript) → `getCachedQuestionShapes`
// (cache) → `computeAnswerKeys`. Reproduced here WITHOUT server.js's HTTP
// plumbing or a live peek — `resolveQuestionShapes` is given a `pending`
// that deliberately can't resolve (mirrors a transcript still lagging
// behind an already-open question, SMO-M31/10e's own measured race), a
// shape cache pre-filled the same way `setCachedQuestionShapes` would be
// after an earlier peek, and asserts the keys `computeAnswerKeys` builds
// off the CACHED shapes are byte-for-byte identical to what it builds off
// the SAME shapes resolved directly from a transcript — the cache path is
// not a second, drifted implementation of "what a shape means".
//
//   node services/session-console/__checks__/answer-keys-cached-shapes.check.js

const { resolveQuestionShapes, computeAnswerKeys } = require('../lib/answer');
const { getCachedQuestionShapes, setCachedQuestionShapes, clearCachedQuestionShapes } = require('../lib/question-shape-cache');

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
const short = 'answer-cache-check-short';
const snapshot = 'deadbeef';
clearCachedQuestionShapes(station, short);

// 2 questions: multiSelect (apple+grape of 3 options), then single-select
// ("tea") — the card's own SMO-M29 worked example, reused here so the
// expected key sequence is already proven correct by answer-keys.check.js.
const blockQuestions = [
  { question: 'میوه؟', options: [{ label: 'سیب' }, { label: 'موز' }, { label: 'انگور' }] },
  { question: 'نوشیدنی؟', options: [{ label: 'چای' }, { label: 'قهوه' }] },
];
const answers = [[0, 2], [0]];

// ── transcript resolves it directly — the known-good baseline ───────────

const transcriptPending = [{ multiSelect: true, header: 'میوه' }, { multiSelect: false, header: 'نوشیدنی' }];
const shapesFromTranscript = resolveQuestionShapes({ blockQuestions, pending: transcriptPending });
check('baseline: transcript resolves both questions', shapesFromTranscript.ok, true);
const keysFromTranscript = computeAnswerKeys({ questions: shapesFromTranscript.questions, answers });

// ── transcript lagging (mirrors the measured 10e race) → falls to cache ──

const laggingPending = [null, null]; // nothing resolved yet, same as a brand-new question
const shapesFromLaggingTranscript = resolveQuestionShapes({ blockQuestions, pending: laggingPending });
check('transcript still lagging → resolveQuestionShapes reports ok:false (never guesses)', shapesFromLaggingTranscript.ok, false);

// Cache pre-filled by an earlier peek (same shape `peekQuestionShapes`
// would have cached: multiSelect + optionCount per question).
const cachedQuestions = [
  { multiSelect: true, optionCount: 3 },
  { multiSelect: false, optionCount: 2 },
];
setCachedQuestionShapes(station, short, snapshot, cachedQuestions);

// Same decision server.js's handleAnswer makes: transcript failed →
// try the cache for this exact snapshot.
let shapes = shapesFromLaggingTranscript;
if (!shapes.ok) {
  const cached = getCachedQuestionShapes(station, short, snapshot);
  if (Array.isArray(cached) && cached.length === blockQuestions.length) {
    shapes = { ok: true, questions: cached };
  }
}
check('transcript miss, cache hit → shapes.ok:true, no live peek needed', shapes.ok, true);

const keysFromCache = computeAnswerKeys({ questions: shapes.questions, answers });

check(
  'POST using CACHED shapes in computeAnswerKeys → IDENTICAL key sequence to the transcript-resolved path',
  keysFromCache,
  keysFromTranscript,
);

// ── a stale cache entry (wrong snapshot) must NOT be used — falls closed ─

check(
  'cache entry stamped with a DIFFERENT snapshot than the one being answered → miss, POST must fall to a live peek (or 409), never a stale cached shape',
  getCachedQuestionShapes(station, short, 'some-other-snapshot'),
  null,
);

clearCachedQuestionShapes(station, short);

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
