#!/usr/bin/env node
'use strict';

// __checks__/submit-answer-retry.check.js — SMO-M31/10g
//
// Proves `submitAnswerWithRetry` (lib/answer.js) with FAKE `runAttachAnswer`/
// `pollUntilBlockCleared`/`readJobState` — the exact failure shape this
// card set out to reproduce live (a clean attach exit whose block never
// clears) is reproduced here deterministically instead of depending on a
// real pty's timing.
//
//   node services/session-console/__checks__/submit-answer-retry.check.js

const { submitAnswerWithRetry, hashQuestionBlock } = require('../lib/answer');

let passed = 0;
let failed = 0;

async function check(label, actualPromise, expected) {
  const actual = await actualPromise;
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    console.log(`PASS — ${label}`);
    passed++;
  } else {
    console.error(`FAIL — ${label} (got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)})`);
    failed++;
  }
}

const block = { questions: [{ question: 'q', options: [{ label: 'a' }] }] };
// SMO-M33/2: snapshot must be computed the SAME way `submitAnswerWithRetry`
// itself now does (`hashQuestionBlock` — canonical/sorted-key JSON), not a raw
// `JSON.stringify` — the whole point of that card's fix is that the two
// must agree regardless of a `block` object's own key order.
const snapshot = hashQuestionBlock(block);

function alwaysOkAttach() {
  return async () => ({ ok: true, stdout: '' });
}

function pollSequence(results) {
  let i = 0;
  return async () => results[Math.min(i++, results.length - 1)];
}

(async () => {
  // First attempt clears — no retry needed, attempts: 1.
  await check(
    'clears on the first attempt → ok:true, attempts:1, no second attach',
    submitAnswerWithRetry({
      runAttachAnswer: alwaysOkAttach(),
      pollUntilBlockCleared: pollSequence([true]),
      readJobState: () => ({ block }),
      claudeBin: '/bin/true',
      stationDir: '/tmp',
      short: 'abcd1234',
      keys: ['enter'],
      freeTexts: null,
      snapshotExpected: snapshot,
      submitTimeoutMs: 1000,
      pollTimeoutMs: 1000,
      pollIntervalMs: 10,
    }),
    { ok: true, attempts: 1 },
  );

  // First attempt's attach exits clean but doesn't clear; same question
  // still open on re-check → retries once, second attempt clears.
  await check(
    'clean exit, not cleared, SAME question still open on re-check → retries and clears, attempts:2',
    submitAnswerWithRetry({
      runAttachAnswer: alwaysOkAttach(),
      pollUntilBlockCleared: pollSequence([false, true]),
      readJobState: () => ({ block }),
      claudeBin: '/bin/true',
      stationDir: '/tmp',
      short: 'abcd1234',
      keys: ['enter'],
      freeTexts: null,
      snapshotExpected: snapshot,
      submitTimeoutMs: 1000,
      pollTimeoutMs: 1000,
      pollIntervalMs: 10,
    }),
    { ok: true, attempts: 2 },
  );

  // Both attempts fail to clear, question still open throughout → gives
  // up with block_not_cleared, never guesses success.
  await check(
    'clean exit, never clears, question stays open → ok:false, block_not_cleared',
    submitAnswerWithRetry({
      runAttachAnswer: alwaysOkAttach(),
      pollUntilBlockCleared: pollSequence([false, false]),
      readJobState: () => ({ block }),
      claudeBin: '/bin/true',
      stationDir: '/tmp',
      short: 'abcd1234',
      keys: ['enter'],
      freeTexts: null,
      snapshotExpected: snapshot,
      submitTimeoutMs: 1000,
      pollTimeoutMs: 1000,
      pollIntervalMs: 10,
    }),
    { ok: false, reason: 'block_not_cleared' },
  );

  // Not cleared, but re-check shows the block is now GONE (poll's own
  // window just missed it) → reports ok:true without resending keys.
  await check(
    'not cleared, but re-check shows block gone → ok:true without a second attach',
    submitAnswerWithRetry({
      runAttachAnswer: alwaysOkAttach(),
      pollUntilBlockCleared: pollSequence([false, true]),
      readJobState: () => ({ block: null }),
      claudeBin: '/bin/true',
      stationDir: '/tmp',
      short: 'abcd1234',
      keys: ['enter'],
      freeTexts: null,
      snapshotExpected: snapshot,
      submitTimeoutMs: 1000,
      pollTimeoutMs: 1000,
      pollIntervalMs: 10,
    }),
    { ok: true, attempts: 1 },
  );

  // Not cleared, and re-check shows a DIFFERENT question now open →
  // refuses to resend the stale keys, reports question_changed.
  const otherBlock = { questions: [{ question: 'different', options: [{ label: 'x' }] }] };
  await check(
    'not cleared, question CHANGED underneath → refuses to resend, question_changed',
    submitAnswerWithRetry({
      runAttachAnswer: alwaysOkAttach(),
      pollUntilBlockCleared: pollSequence([false, true]),
      readJobState: () => ({ block: otherBlock }),
      claudeBin: '/bin/true',
      stationDir: '/tmp',
      short: 'abcd1234',
      keys: ['enter'],
      freeTexts: null,
      snapshotExpected: snapshot,
      submitTimeoutMs: 1000,
      pollTimeoutMs: 1000,
      pollIntervalMs: 10,
    }),
    { ok: false, reason: 'question_changed' },
  );

  // The attach/pty itself fails outright → never retried, surfaced as-is.
  await check(
    'attach itself fails (pty error) → surfaced immediately, no retry',
    submitAnswerWithRetry({
      runAttachAnswer: async () => ({ ok: false, error: 'boom' }),
      pollUntilBlockCleared: pollSequence([true]),
      readJobState: () => ({ block }),
      claudeBin: '/bin/true',
      stationDir: '/tmp',
      short: 'abcd1234',
      keys: ['enter'],
      freeTexts: null,
      snapshotExpected: snapshot,
      submitTimeoutMs: 1000,
      pollTimeoutMs: 1000,
      pollIntervalMs: 10,
    }).then((r) => r),
    { ok: false, reason: 'boom' },
  );

  console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
})();
