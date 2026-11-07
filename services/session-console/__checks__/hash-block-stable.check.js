#!/usr/bin/env node
'use strict';

// __checks__/hash-block-stable.check.js — SMO-M33/2.
//
// Root-cause check for Saeed's prod report (session 2f2d0d69): the real
// `claude` CLI daemon writes `state.json`'s `block` — this repo never
// constructs that object itself, so nothing guarantees its key order is
// identical between two writes of the SAME semantic AskUserQuestion. Before
// this card, `handleAnswer`/`GET .../question` hashed `JSON.stringify(block)`
// directly — key-order-sensitive — so a block re-serialized with reordered
// keys (same questions, same options, same text) hashed DIFFERENTLY and
// `handleAnswer` reported `question_changed` on a question that, from the
// user's own point of view, never changed at all. Reproduced here with the
// real 4-question payload from the prod transcript (session 2f2d0d69,
// 2026-11-05T13:23:44Z), its keys shuffled.
//
//   node services/session-console/__checks__/hash-block-stable.check.js

const { hashQuestionBlock } = require('../lib/answer');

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

// The real 4-question block from session 2f2d0d69 (trimmed to 2 questions
// here; full text is Persian and not load-bearing for the hash check).
const block = {
  questions: [
    {
      question: 'CLD-M11 و KPX-M9 به سقف خوردند. با این دو چه کنم؟',
      options: [
        { label: 'CLD ادامه، KPX ببند', description: 'توضیح ۱' },
        { label: 'هر دو ادامه', description: 'توضیح ۲' },
      ],
    },
    {
      question: 'CORE-M59 منتظر رکورد A است. با آن چه کنم؟',
      options: [{ label: 'ببند', description: 'توضیح ۳' }],
    },
  ],
};

// Same semantic content, keys reordered within every object — exactly what
// a different code path in the external CLI writing `state.json` on a
// heartbeat/re-render could produce.
const reordered = {
  questions: block.questions.map((q) => ({
    options: q.options.map((o) => ({ description: o.description, label: o.label })),
    question: q.question,
  })),
};

check(
  'same questions/options, keys reordered → SAME hash (no false question_changed)',
  hashQuestionBlock(block),
  hashQuestionBlock(reordered),
);

const genuinelyDifferent = {
  questions: [{ question: 'یک سؤال کاملاً دیگر', options: [{ label: 'x' }] }],
};

check(
  'genuinely different questions → DIFFERENT hash',
  hashQuestionBlock(block) !== hashQuestionBlock(genuinelyDifferent),
  true,
);

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
