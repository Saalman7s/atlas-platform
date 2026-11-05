#!/usr/bin/env node
'use strict';

// __checks__/transcript-pasted-content.check.js — SMO-M33/4 (#1)
//
// Proves `tailMessages` strips the CLI's bracketed-paste
// `<pasted_content id="...">…</pasted_content id="...">` wrapper from a
// panel user message (real sample shape, see HANDOFF's SMO-M31 note and
// this very worktree's own session transcript), and that a `type:'user'`
// turn whose `message.content` is an array of `tool_result` blocks (no
// `text` block) is correctly dropped rather than misread as a message.
//
//   node services/session-console/__checks__/transcript-pasted-content.check.js

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { tailMessages, stripPastedContent } = require('../lib/transcript');

let passed = 0;
let failed = 0;

function check(label, condition, detail) {
  if (condition) {
    console.log(`PASS — ${label}`);
    passed++;
  } else {
    console.error(`FAIL — ${label}${detail !== undefined ? ` (${String(detail)})` : ''}`);
    failed++;
  }
}

function tmpNdjson(rows) {
  const p = path.join(
    os.tmpdir(),
    `smo-m33-4-check-${Date.now()}-${Math.random().toString(36).slice(2)}.jsonl`,
  );
  fs.writeFileSync(p, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  return p;
}

const ts = (n) => `2026-11-05T10:${String(n).padStart(2, '0')}:00.000Z`;

async function main() {
  // --- stripPastedContent: unit-level ---------------------------------------
  const wrapped =
    '<pasted_content id="441f">\nاین چت هم مشکل داره، پاسخ های من بعد از رفرش\n</pasted_content id="441f">';
  check(
    'stripPastedContent unwraps a whole-message paste',
    stripPastedContent(wrapped).trim() === 'این چت هم مشکل داره، پاسخ های من بعد از رفرش',
    stripPastedContent(wrapped),
  );
  check('stripPastedContent leaves plain text untouched', stripPastedContent('سلام') === 'سلام');
  check('stripPastedContent handles empty/undefined', stripPastedContent('') === '' && stripPastedContent(undefined) === undefined);

  // --- tailMessages: real transcript shapes ---------------------------------
  const rows = [
    // A real human/panel message, bracketed-paste wrapped (string content).
    { type: 'user', timestamp: ts(1), isSidechain: false, message: { role: 'user', content: wrapped } },
    // A tool_result-only user turn (array content, no text block) — must
    // be dropped, not misread as a real message.
    {
      type: 'user',
      timestamp: ts(2),
      isSidechain: false,
      message: { role: 'user', content: [{ tool_use_id: 'x', type: 'tool_result', content: 'irrelevant', is_error: false }] },
    },
    // An assistant reply for ordering context.
    {
      type: 'assistant',
      timestamp: ts(3),
      isSidechain: false,
      message: { role: 'assistant', content: [{ type: 'text', text: 'سلام، چه کمکی از من ساخته است؟' }] },
    },
  ];
  const p = tmpNdjson(rows);
  try {
    const kept = await tailMessages(p, 20);
    check('tailMessages keeps exactly 2 real turns (tool_result-only turn dropped)', kept.length === 2, kept.length);
    const userTurn = kept.find((m) => m.type === 'user');
    check('tailMessages unwraps the pasted_content on the kept user turn',
      !!userTurn && userTurn.text === 'این چت هم مشکل داره، پاسخ های من بعد از رفرش',
      userTurn && userTurn.text);
    check('tailMessages classifies it as type:"user" (not assistant)', userTurn && userTurn.type === 'user');
  } finally {
    fs.unlinkSync(p);
  }

  if (failed > 0) {
    console.error(`\n${failed} check(s) failed, ${passed} passed.`);
    process.exit(1);
  }
  console.log(`\nAll ${passed} checks passed.`);
}

main();
