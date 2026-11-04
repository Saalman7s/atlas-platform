#!/usr/bin/env node
'use strict';

// __checks__/transcript-sendmessage.check.js — SMO-M29
//
// Proves `tailMessages` surfaces a SendMessage tool_use reply to the panel
// (the assistant replied only via SendMessage — no text block) as an
// assistant message with the tool's `input.message` text, while every other
// case is unchanged.
//
//   node services/session-console/__checks__/transcript-sendmessage.check.js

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
    console.error(`FAIL — ${label}${detail !== undefined ? ` (${String(detail)})` : ''}`);
    failed++;
  }
}

/** Write an array of objects as NDJSON to a tmp file and return the path. */
function tmpNdjson(rows) {
  const p = path.join(os.tmpdir(), `smo-m29-check-${Date.now()}-${Math.random().toString(36).slice(2)}.jsonl`);
  fs.writeFileSync(p, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  return p;
}

async function main() {
  // ── fixture helpers ──────────────────────────────────────────────────────
  const ts = (n) => `2026-11-04T10:${String(n).padStart(2, '0')}:00.000Z`;

  /** assistant turn with ONLY a SendMessage tool_use to `uds:` path. */
  function assistantSendMsgUds(msg, minute) {
    return {
      type: 'assistant',
      timestamp: ts(minute),
      message: {
        content: [
          {
            type: 'tool_use',
            name: 'SendMessage',
            input: { to: 'uds:/tmp/cc-socks-1002/858031.sock', message: msg },
          },
        ],
      },
    };
  }

  /** assistant turn with ONLY a SendMessage tool_use to a tmp-* from-name. */
  function assistantSendMsgTmp(msg, minute) {
    return {
      type: 'assistant',
      timestamp: ts(minute),
      message: {
        content: [
          {
            type: 'tool_use',
            name: 'SendMessage',
            input: { to: 'tmp-e4', message: msg },
          },
        ],
      },
    };
  }

  /** assistant turn with normal text content. */
  function assistantText(msg, minute) {
    return {
      type: 'assistant',
      timestamp: ts(minute),
      message: { content: [{ type: 'text', text: msg }] },
    };
  }

  /** user turn. */
  function userMsg(msg, minute) {
    return { type: 'user', timestamp: ts(minute), message: { content: msg } };
  }

  /** assistant turn with SendMessage to a non-panel session (by full name).
   * Must NOT be surfaced as a reply: the `to` is not a tmp socket. */
  function assistantSendMsgPeer(minute) {
    return {
      type: 'assistant',
      timestamp: ts(minute),
      message: {
        content: [
          {
            type: 'tool_use',
            name: 'SendMessage',
            input: { to: 'PMO-M12', message: 'روی main کامیت نشده' },
          },
        ],
      },
    };
  }

  // ── test 1: SendMessage to uds: socket appears as assistant message ───────
  {
    const f = tmpNdjson([
      userMsg('سلام چطوری؟', 1),
      assistantSendMsgUds('سلام! همه‌چیز خوب است.', 2),
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      check('SendMessage uds: → assistant row count', msgs.length === 2, msgs.length);
      check('SendMessage uds: → type assistant', msgs[1]?.type === 'assistant', msgs[1]?.type);
      check('SendMessage uds: → text is input.message', msgs[1]?.text === 'سلام! همه‌چیز خوب است.', msgs[1]?.text);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 2: SendMessage to tmp-* from-name appears as assistant message ──
  {
    const f = tmpNdjson([
      userMsg('وضعیت را بگو', 10),
      assistantSendMsgTmp('کار در حال انجام است.', 11),
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      check('SendMessage tmp-*: → assistant row count', msgs.length === 2, msgs.length);
      check('SendMessage tmp-*: → text is input.message', msgs[1]?.text === 'کار در حال انجام است.', msgs[1]?.text);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 3: SendMessage to a peer session (non-tmp to) is NOT surfaced ───
  {
    const f = tmpNdjson([
      userMsg('یک سؤال دارم', 20),
      assistantSendMsgPeer(21),
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      // The peer SendMessage has no text block and its `to` is not a panel
      // socket — so the assistant turn has no extractable text and is dropped.
      check('SendMessage to peer → NOT surfaced (dropped as empty)', msgs.length === 1, msgs.length);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 4: normal text assistant response unchanged ─────────────────────
  {
    const f = tmpNdjson([
      userMsg('یک سؤال', 30),
      assistantText('اینجا پاسخ متنی است.', 31),
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      check('text assistant → still works (count)', msgs.length === 2, msgs.length);
      check('text assistant → text unchanged', msgs[1]?.text === 'اینجا پاسخ متنی است.', msgs[1]?.text);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 5: assistant with both text AND SendMessage → text wins, no dup ──
  {
    const f = tmpNdjson([
      userMsg('هر دو حالت', 40),
      {
        type: 'assistant',
        timestamp: ts(41),
        message: {
          content: [
            { type: 'text', text: 'متن اصلی پاسخ.' },
            {
              type: 'tool_use',
              name: 'SendMessage',
              input: { to: 'uds:/tmp/cc-socks-1002/999.sock', message: 'متن SendMessage' },
            },
          ],
        },
      },
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      check('text + SendMessage → one assistant row (no dup)', msgs.length === 2, msgs.length);
      check('text + SendMessage → text field is the text block content', msgs[1]?.text === 'متن اصلی پاسخ.', msgs[1]?.text);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── summary ───────────────────────────────────────────────────────────────
  console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(1); });
