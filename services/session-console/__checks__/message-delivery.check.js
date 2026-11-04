#!/usr/bin/env node
'use strict';

// __checks__/message-delivery.check.js — SMO-M31/9b
//
// Proves the two pure helpers `lib/messenger.js` pulled out of
// `pollForDeliveryEvidence` (and, one layer up, out of server.js's own
// `handleMessageViaAttach`) so the "is this actually delivered" decision
// can be checked without a fake pty/session:
//
//   1. `decideDeliveryOutcome(signal, queuedCount)` — the measured bug
//      this card fixes was `state === 'working'` being accepted as
//      evidence even when it was ALREADY true before the message existed
//      (the target was mid-turn on its OWN unrelated work). The fix makes
//      the caller disable that signal in that case (`pollForDeliveryEvidence`
//      never even passes 'state_working' when `wasAlreadyWorking`), so this
//      function only needs to prove its OWN three branches are honest:
//      'state_working'/'message_matched' -> delivered true; anything else
//      ('timeout') -> delivered false, with `queued` reflecting the
//      target's current `inFlight.queued` so the caller can tell "still
//      queued, not lost" apart from "nothing happened at all".
//   2. `normalizeForDeliveryMatch(text)` — mirrors `lib/attach_send.py`'s
//      own `normalize_newlines` + `guard_leading_slash` (same order), so a
//      sent message can be compared against what `lib/transcript.js`'s
//      `tailMessages` actually extracted from the target's transcript.
//
//   node services/session-console/__checks__/message-delivery.check.js

const { decideDeliveryOutcome, normalizeForDeliveryMatch } = require('../lib/messenger');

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

// --- decideDeliveryOutcome --------------------------------------------------

check(
  "'state_working' signal -> delivered true, no 'queued' key",
  decideDeliveryOutcome('state_working', null),
  { delivered: true, evidence: 'state_working' },
);

check(
  "'message_matched' signal -> delivered true, no 'queued' key (the measured-bug fix's own evidence)",
  decideDeliveryOutcome('message_matched', 3),
  { delivered: true, evidence: 'message_matched' },
);

check(
  "'timeout' with queuedCount > 0 -> delivered false, queued true (honest 'still queued, not lost')",
  decideDeliveryOutcome('timeout', 1),
  { delivered: false, evidence: 'no_evidence_within_timeout', queued: true },
);

check(
  "'timeout' with queuedCount 0 -> delivered false, queued false",
  decideDeliveryOutcome('timeout', 0),
  { delivered: false, evidence: 'no_evidence_within_timeout', queued: false },
);

check(
  "'timeout' with queuedCount null (state.json unreadable at the deadline) -> queued false, not a throw",
  decideDeliveryOutcome('timeout', null),
  { delivered: false, evidence: 'no_evidence_within_timeout', queued: false },
);

// --- normalizeForDeliveryMatch ----------------------------------------------

check(
  'plain text, no transform needed',
  normalizeForDeliveryMatch('hello there'),
  'hello there',
);

check(
  'CRLF normalised to LF (mirrors attach_send.py normalize_newlines)',
  normalizeForDeliveryMatch('line one\r\nline two'),
  'line one\nline two',
);

check(
  'leading slash gets one leading space then both ends trimmed (mirrors guard_leading_slash)',
  normalizeForDeliveryMatch('/home/saeed/data/x.txt please check'),
  '/home/saeed/data/x.txt please check',
);

check(
  'trailing/leading whitespace trimmed, matching tailMessages’ own text.trim()',
  normalizeForDeliveryMatch('  hello world  \n'),
  'hello world',
);

console.log(`\n${passed} checks: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
