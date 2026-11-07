#!/usr/bin/env node
'use strict';

// __checks__/transcript-system-injected.check.js — SMO-M34/E
//
// Proves that `tailMessages` sets `systemInjected` correctly on `type:'user'`
// turns:
//
//   1. A paste whose inner text contains a <task-notification> (the real shape
//      from transcript line 1085, ed8b85a2) ⇒ systemInjected: false.
//      This is the core bug fix: the pasted text happens to contain XML that
//      looks like a system tag, but the tag was inside a paste wrapper so it
//      is USER TEXT, not an injected system event.
//
//   2. A real task-notification at the root of a user turn (no paste wrapper)
//      ⇒ systemInjected: true.
//
//   3. Combined: paste (with task-notification inside) + real
//      cross-session-message outside the paste ⇒ systemInjected: true.
//
//   node services/session-console/__checks__/transcript-system-injected.check.js

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { tailMessages } = require('../lib/transcript');

let passed = 0;
let failed = 0;

function check(label, condition, detail) {
  if (condition) {
    console.log(`PASS — ${label}`);
    passed++;
  } else {
    console.error(`FAIL — ${label}${detail !== undefined ? ` (got: ${JSON.stringify(detail)})` : ''}`);
    failed++;
  }
}

function tmpNdjson(rows) {
  const p = path.join(
    os.tmpdir(),
    `smo-m34-e-check-${Date.now()}-${Math.random().toString(36).slice(2)}.jsonl`,
  );
  fs.writeFileSync(p, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  return p;
}

const ts = (n) => `2026-11-07T10:${String(n).padStart(2, '0')}:00.000Z`;

// --- Real shape from transcript line 1085 (ed8b85a2) -------------------------
//
// Saeed's message was delivered through the CLI's pty.  The terminal's
// bracketed-paste mode wrapped the whole message as:
//
//   <pasted_content id="441f">
//   …some text…
//   <task-notification>…</task-notification>
//   …more text…
//   </pasted_content id="441f">
//
// The important point: the <task-notification> inside the paste is USER TEXT
// (it was part of a copy-paste), NOT a real system-injected notification.
// systemInjected must be false.

const PASTE_WITH_TASK_NOTIF_INSIDE =
  '<pasted_content id="441f">\nاین پیام یک <task-notification>\n<status>completed</status>\n</task-notification>\n ندارد\n</pasted_content id="441f">';

// --- Real task-notification at root (actual system-injected user turn) -------

const REAL_TASK_NOTIF_AT_ROOT = `<task-notification>
<task-id>a284f9fedc5213642</task-id>
<tool-use-id>toolu_01FnD</tool-use-id>
<output-file>/tmp/claude-1000/tasks/a284f9fedc5213642.output</output-file>
<status>completed</status>
<summary>Agent "Foo" finished</summary>
<note></note>
<result>done</result>
<usage><subagent_tokens>100</subagent_tokens><tool_uses>5</tool_uses><duration_ms>1000</duration_ms></usage>
<worktree></worktree>
</task-notification>`;

// --- Combined: paste (with task-notification inside) + real CSM outside ------

const REAL_CSM = `<cross-session-message from="uds:/tmp/cc-socks/1234.sock" from-name="tmp-c6" from-mode="bypass">
سلام از کارت دیگر
</cross-session-message>`;

const COMBINED_PASTE_AND_CSM = `${PASTE_WITH_TASK_NOTIF_INSIDE}\n${REAL_CSM}`;

async function main() {
  // Case 1: paste wrapping text that happens to include a task-notification
  // → systemInjected: false (the tag is inside the paste = user text)
  const rows1 = [
    {
      type: 'user',
      timestamp: ts(1),
      isSidechain: false,
      message: { role: 'user', content: PASTE_WITH_TASK_NOTIF_INSIDE },
    },
  ];
  const p1 = tmpNdjson(rows1);
  try {
    const kept1 = await tailMessages(p1, 20);
    check(
      'case 1: paste keeps 1 turn (not dropped)',
      kept1.length === 1,
      kept1.length,
    );
    const turn1 = kept1[0];
    check(
      'case 1: systemInjected is false (task-notification was inside paste)',
      turn1 && turn1.systemInjected === false,
      turn1 && turn1.systemInjected,
    );
    // The text should be stripped (paste wrapper removed), leaving the inner text
    check(
      'case 1: paste wrapper stripped from text',
      !!(turn1 && turn1.text && !turn1.text.includes('<pasted_content')),
      turn1 && turn1.text,
    );
  } finally {
    fs.unlinkSync(p1);
  }

  // Case 2: real task-notification at root (no paste wrapper)
  // → systemInjected: true
  const rows2 = [
    {
      type: 'user',
      timestamp: ts(2),
      isSidechain: false,
      message: { role: 'user', content: REAL_TASK_NOTIF_AT_ROOT },
    },
  ];
  const p2 = tmpNdjson(rows2);
  try {
    const kept2 = await tailMessages(p2, 20);
    check(
      'case 2: real task-notification keeps 1 turn',
      kept2.length === 1,
      kept2.length,
    );
    const turn2 = kept2[0];
    check(
      'case 2: systemInjected is true (task-notification at root)',
      turn2 && turn2.systemInjected === true,
      turn2 && turn2.systemInjected,
    );
  } finally {
    fs.unlinkSync(p2);
  }

  // Case 3: paste (with task-notification inside) + real CSM outside
  // → systemInjected: true (the CSM is outside the paste)
  const rows3 = [
    {
      type: 'user',
      timestamp: ts(3),
      isSidechain: false,
      message: { role: 'user', content: COMBINED_PASTE_AND_CSM },
    },
  ];
  const p3 = tmpNdjson(rows3);
  try {
    const kept3 = await tailMessages(p3, 20);
    check(
      'case 3: combined paste+csm keeps 1 turn',
      kept3.length === 1,
      kept3.length,
    );
    const turn3 = kept3[0];
    check(
      'case 3: systemInjected is true (csm is outside paste)',
      turn3 && turn3.systemInjected === true,
      turn3 && turn3.systemInjected,
    );
  } finally {
    fs.unlinkSync(p3);
  }

  // Bonus: assistant turns must NOT carry systemInjected at all
  const rows4 = [
    {
      type: 'assistant',
      timestamp: ts(4),
      isSidechain: false,
      message: { role: 'assistant', content: [{ type: 'text', text: 'جواب دستیار' }] },
    },
  ];
  const p4 = tmpNdjson(rows4);
  try {
    const kept4 = await tailMessages(p4, 20);
    check(
      'case 4: assistant turn has no systemInjected field',
      kept4.length === 1 && !Object.prototype.hasOwnProperty.call(kept4[0], 'systemInjected'),
      kept4[0],
    );
  } finally {
    fs.unlinkSync(p4);
  }

  if (failed > 0) {
    console.error(`\n${failed} check(s) failed, ${passed} passed.`);
    process.exit(1);
  }
  console.log(`\nAll ${passed} checks passed.`);
}

main();
