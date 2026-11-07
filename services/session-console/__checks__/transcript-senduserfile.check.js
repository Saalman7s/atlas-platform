#!/usr/bin/env node
'use strict';

// __checks__/transcript-senduserfile.check.js — SMO-M29 (3A)
//
// Proves `tailMessages` surfaces SendUserFile tool_use as assistant messages
// with a `files: [{ path, name, size, mime }]` field, and that
// `extractSendUserFilePaths` returns the full set of paths from the whole
// transcript (not just the tail) for the /file endpoint's security gate.
//
// Also verifies that a path NOT present in the transcript produces an empty
// allowed-set (the caller turns that into a 404).
//
//   node services/session-console/__checks__/transcript-senduserfile.check.js

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { tailMessages, extractSendUserFilePaths, mimeFromExtension } = require('../lib/transcript');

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
  const p = path.join(
    os.tmpdir(),
    `smo-m29-3a-check-${Date.now()}-${Math.random().toString(36).slice(2)}.jsonl`,
  );
  fs.writeFileSync(p, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  return p;
}

/** Create a real, readable temp file and return its path. */
function tmpFile(content) {
  const p = path.join(
    os.tmpdir(),
    `smo-m29-3a-file-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`,
  );
  fs.writeFileSync(p, content || 'dummy');
  return p;
}

const ts = (n) => `2026-11-04T10:${String(n).padStart(2, '0')}:00.000Z`;

/** user turn. */
function userMsg(msg, minute) {
  return { type: 'user', timestamp: ts(minute), message: { content: msg } };
}

/** assistant turn with SendUserFile tool_use. */
function assistantSendUserFile(files, caption, minute) {
  return {
    type: 'assistant',
    timestamp: ts(minute),
    message: {
      content: [
        {
          type: 'tool_use',
          name: 'SendUserFile',
          input: { files, ...(caption != null ? { caption } : {}) },
        },
      ],
    },
  };
}

/** assistant turn with text + SendUserFile. */
function assistantTextAndFile(text, files, minute) {
  return {
    type: 'assistant',
    timestamp: ts(minute),
    message: {
      content: [
        { type: 'text', text },
        { type: 'tool_use', name: 'SendUserFile', input: { files } },
      ],
    },
  };
}

/** assistant turn with normal text only. */
function assistantText(msg, minute) {
  return {
    type: 'assistant',
    timestamp: ts(minute),
    message: { content: [{ type: 'text', text: msg }] },
  };
}

async function main() {
  // ── test 1: mimeFromExtension covers the required types ───────────────────
  check('mime pdf', mimeFromExtension('report.pdf') === 'application/pdf');
  check('mime png', mimeFromExtension('image.PNG') === 'image/png');
  check('mime jpg', mimeFromExtension('photo.jpg') === 'image/jpeg');
  check('mime jpeg', mimeFromExtension('photo.jpeg') === 'image/jpeg');
  check('mime webp', mimeFromExtension('a.webp') === 'image/webp');
  check('mime gif', mimeFromExtension('a.gif') === 'image/gif');
  check('mime svg', mimeFromExtension('a.svg') === 'image/svg+xml');
  check('mime txt', mimeFromExtension('a.txt') === 'text/plain');
  check('mime md', mimeFromExtension('a.md') === 'text/markdown');
  check('mime csv', mimeFromExtension('a.csv') === 'text/csv');
  check(
    'mime docx',
    mimeFromExtension('a.docx') ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
  check(
    'mime xlsx',
    mimeFromExtension('a.xlsx') ===
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  check('mime unknown → octet-stream', mimeFromExtension('a.bin') === 'application/octet-stream');

  // ── test 2: tailMessages surfaces files field on SendUserFile turn ────────
  {
    const realFile = tmpFile('hello pdf');
    const f = tmpNdjson([
      userMsg('یک فایل بفرست', 1),
      assistantSendUserFile([realFile], 'گزارش کامل', 2),
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      check('SendUserFile → row count', msgs.length === 2, msgs.length);
      check('SendUserFile → type assistant', msgs[1]?.type === 'assistant', msgs[1]?.type);
      check('SendUserFile → files array present', Array.isArray(msgs[1]?.files), msgs[1]?.files);
      check('SendUserFile → files length 1', msgs[1]?.files?.length === 1, msgs[1]?.files?.length);
      check('SendUserFile → files[0].path', msgs[1]?.files?.[0]?.path === realFile, msgs[1]?.files?.[0]?.path);
      check('SendUserFile → files[0].name', msgs[1]?.files?.[0]?.name === path.basename(realFile), msgs[1]?.files?.[0]?.name);
      check('SendUserFile → files[0].size', typeof msgs[1]?.files?.[0]?.size === 'number', msgs[1]?.files?.[0]?.size);
      check('SendUserFile → files[0].mime', msgs[1]?.files?.[0]?.mime === 'application/pdf', msgs[1]?.files?.[0]?.mime);
      // caption becomes text when no text block
      check('SendUserFile → text = caption', msgs[1]?.text === 'گزارش کامل', msgs[1]?.text);
    } finally {
      fs.rmSync(f, { force: true });
      fs.rmSync(realFile, { force: true });
    }
  }

  // ── test 3: SendUserFile without caption → text = '' but NOT dropped ──────
  {
    const fakeFilePath = '/tmp/smo-m29-3a-nonexistent-' + Date.now() + '.pdf';
    const f = tmpNdjson([
      userMsg('فایل بی‌کپشن', 10),
      assistantSendUserFile([fakeFilePath], null, 11),
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      check('no-caption → still surfaced (not dropped)', msgs.length === 2, msgs.length);
      check('no-caption → text is empty string', msgs[1]?.text === '', msgs[1]?.text);
      check('no-caption → files present', Array.isArray(msgs[1]?.files) && msgs[1]?.files?.length === 1);
      // size is null for missing file
      check('no-caption → size null for missing file', msgs[1]?.files?.[0]?.size === null, msgs[1]?.files?.[0]?.size);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 4: text + SendUserFile → text wins, files also present ───────────
  {
    const fakeFilePath = '/tmp/smo-m29-3a-fake-' + Date.now() + '.png';
    const f = tmpNdjson([
      userMsg('هر دو حالت', 20),
      assistantTextAndFile('متن اصلی', [fakeFilePath], 21),
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      check('text+file → 2 rows', msgs.length === 2, msgs.length);
      check('text+file → text is text block', msgs[1]?.text === 'متن اصلی', msgs[1]?.text);
      check('text+file → files present', Array.isArray(msgs[1]?.files) && msgs[1]?.files?.length === 1);
      check('text+file → mime is image/png', msgs[1]?.files?.[0]?.mime === 'image/png', msgs[1]?.files?.[0]?.mime);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 5: normal text assistant has no files field ─────────────────────
  {
    const f = tmpNdjson([userMsg('سؤال', 30), assistantText('پاسخ.', 31)]);
    try {
      const msgs = await tailMessages(f, 20);
      check('normal text → no files field', msgs[1]?.files === undefined);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 6: extractSendUserFilePaths returns all paths from full transcript
  {
    const path1 = '/tmp/smo-m29-3a-file-a.pdf';
    const path2 = '/tmp/smo-m29-3a-file-b.xlsx';
    const path3 = '/tmp/smo-m29-3a-file-c.png';
    // Interleave with other turns and duplicate send to verify deduplication
    // is NOT done (the security check uses realpath, not dedup here).
    const f = tmpNdjson([
      userMsg('شروع', 1),
      assistantSendUserFile([path1, path2], null, 2),
      userMsg('ادامه', 3),
      assistantText('فقط متن', 4),
      assistantSendUserFile([path3], null, 5),
      assistantSendUserFile([path1], null, 6), // duplicate path1
    ]);
    try {
      const paths = await extractSendUserFilePaths(f);
      check('extractSendUserFilePaths → returns array', Array.isArray(paths));
      check(
        'extractSendUserFilePaths → all 4 entries (duplicates kept)',
        paths.length === 4,
        paths.length,
      );
      check('extractSendUserFilePaths → includes path1', paths.includes(path1));
      check('extractSendUserFilePaths → includes path2', paths.includes(path2));
      check('extractSendUserFilePaths → includes path3', paths.includes(path3));
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 7: extractSendUserFilePaths on a transcript with no SendUserFile
  //    returns empty array (security gate: no path is authorised → 404) ──────
  {
    const f = tmpNdjson([
      userMsg('هیچ فایلی نیست', 40),
      assistantText('درسته', 41),
    ]);
    try {
      const paths = await extractSendUserFilePaths(f);
      check('no SendUserFile → empty allowed set', paths.length === 0, paths.length);
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 8: a path that was never in the transcript is NOT in allowed set ──
  //    (simulates the /file endpoint's security gate rejecting a spoofed path)
  {
    const legitimatePath = '/tmp/smo-m29-3a-legitimate.pdf';
    const attackPath = '/etc/passwd';
    const f = tmpNdjson([
      userMsg('فایل', 50),
      assistantSendUserFile([legitimatePath], null, 51),
    ]);
    try {
      const paths = await extractSendUserFilePaths(f);
      check('attack path not in allowed set', !paths.includes(attackPath));
      check('legitimate path in allowed set', paths.includes(legitimatePath));
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  // ── test 9: multiple files in a single SendUserFile call ──────────────────
  {
    const files = [
      '/tmp/smo-m29-3a-multi-a.csv',
      '/tmp/smo-m29-3a-multi-b.docx',
      '/tmp/smo-m29-3a-multi-c.svg',
    ];
    // Create the files so size is non-null for the first two; leave third missing.
    fs.writeFileSync(files[0], 'a,b,c');
    fs.writeFileSync(files[1], 'docx bytes');
    const f = tmpNdjson([
      userMsg('چند فایل', 60),
      assistantSendUserFile(files, 'سه فایل پیوست', 61),
    ]);
    try {
      const msgs = await tailMessages(f, 20);
      check('multi-file → files length 3', msgs[1]?.files?.length === 3, msgs[1]?.files?.length);
      check('multi-file → csv mime', msgs[1]?.files?.[0]?.mime === 'text/csv', msgs[1]?.files?.[0]?.mime);
      check(
        'multi-file → docx mime',
        msgs[1]?.files?.[1]?.mime ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        msgs[1]?.files?.[1]?.mime,
      );
      check('multi-file → svg mime', msgs[1]?.files?.[2]?.mime === 'image/svg+xml', msgs[1]?.files?.[2]?.mime);
      check('multi-file → existing file has size', typeof msgs[1]?.files?.[0]?.size === 'number');
      check('multi-file → missing file has null size', msgs[1]?.files?.[2]?.size === null);
      check('multi-file → text = caption', msgs[1]?.text === 'سه فایل پیوست', msgs[1]?.text);
    } finally {
      fs.rmSync(f, { force: true });
      fs.rmSync(files[0], { force: true });
      fs.rmSync(files[1], { force: true });
    }
  }

  // ── summary ───────────────────────────────────────────────────────────────
  console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
