#!/usr/bin/env node
'use strict';

// __checks__/answer-timeout.check.js — SMO-M34/D
//
// Proves `computeAnswerSubmitTimeoutMs` (lib/answer.js) scales correctly
// with both question count AND free-text length.
//
//   node services/session-console/__checks__/answer-timeout.check.js

const { computeAnswerSubmitTimeoutMs } = require('../lib/answer');

let passed = 0;
let failed = 0;

function check(label, actual, expected) {
  const ok = actual === expected;
  if (ok) {
    console.log(`PASS — ${label}`);
    passed++;
  } else {
    console.error(`FAIL — ${label} (got ${actual}, want ${expected})`);
    failed++;
  }
}

// Minimal config stub — mirrors config.js's own answerSubprocessTimeoutMsFor
// and the new answerFreeTextTimeoutPerKbMs, without importing config.js
// (keeps the check self-contained).
const stubConfig = {
  answerSubprocessTimeoutMs: 20_000,
  answerSubprocessTimeoutPerQuestionMs: 4_000,
  answerFreeTextTimeoutPerKbMs: 2_000,
  answerSubprocessTimeoutMsFor(n) {
    const q = Number.isInteger(n) && n > 0 ? n : 1;
    return this.answerSubprocessTimeoutMs + this.answerSubprocessTimeoutPerQuestionMs * (q - 1);
  },
};

// N=1, no free text → base 20_000
check(
  'N=1, no freeTexts → base 20_000',
  computeAnswerSubmitTimeoutMs({ questionCount: 1, freeTexts: null }, stubConfig),
  20_000,
);

// N=1, freeTexts present but all null → base 20_000
check(
  'N=1, freeTexts=[null] → base 20_000',
  computeAnswerSubmitTimeoutMs({ questionCount: 1, freeTexts: [null] }, stubConfig),
  20_000,
);

// N=2, no free text → 20_000 + 4_000 = 24_000
check(
  'N=2, no freeTexts → 24_000',
  computeAnswerSubmitTimeoutMs({ questionCount: 2, freeTexts: null }, stubConfig),
  24_000,
);

// N=1, free text 500 chars (≤1 KB → ceil(500/1000)=1 → +2_000)
check(
  'N=1, 500-char free text → 20_000 + 2_000 = 22_000',
  computeAnswerSubmitTimeoutMs({ questionCount: 1, freeTexts: ['x'.repeat(500)] }, stubConfig),
  22_000,
);

// N=1, free text 4000 chars (ceil(4000/1000)=4 → +8_000)
check(
  'N=1, 4000-char free text (new max) → 20_000 + 8_000 = 28_000',
  computeAnswerSubmitTimeoutMs({ questionCount: 1, freeTexts: ['x'.repeat(4000)] }, stubConfig),
  28_000,
);

// N=2, free text 4000 chars → 24_000 + 8_000 = 32_000
check(
  'N=2, 4000-char free text → 24_000 + 8_000 = 32_000',
  computeAnswerSubmitTimeoutMs({ questionCount: 2, freeTexts: [null, 'x'.repeat(4000)] }, stubConfig),
  32_000,
);

// N=1, two texts summing 1001 chars → ceil(1001/1000)=2 → +4_000
check(
  'N=1, two texts summing 1001 chars → 20_000 + 4_000 = 24_000',
  computeAnswerSubmitTimeoutMs({ questionCount: 1, freeTexts: ['x'.repeat(1000), 'y'] }, stubConfig),
  24_000,
);

// invalid questionCount (0) → treated as 1 → base 20_000
check(
  'questionCount=0 (invalid) → treated as 1, no freeTexts → 20_000',
  computeAnswerSubmitTimeoutMs({ questionCount: 0, freeTexts: null }, stubConfig),
  20_000,
);

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
