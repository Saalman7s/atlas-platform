#!/usr/bin/env node
'use strict';

// __checks__/tasks.check.js — SMO-M31/11b
//
// Proves `deriveTasks` (pure) derives the right final task state from
// both supported tool-call shapes — `TaskCreate`/`TaskUpdate` (incremental,
// by id) and `TodoWrite` (each call a full-list snapshot) — and that
// `extractTaskToolUses` (the only I/O) pulls exactly those tool_use blocks
// out of a real-shaped transcript file, skipping sidechains and unrelated
// tools.
//
//   node services/session-console/__checks__/tasks.check.js

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { deriveTasks, extractTaskToolUses, normalizeStatus } = require('../lib/tasks');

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
  const p = path.join(os.tmpdir(), `smo-m31-11b-check-${Date.now()}-${Math.random().toString(36).slice(2)}.jsonl`);
  fs.writeFileSync(p, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  return p;
}

function assistantToolUse(name, input, isSidechain) {
  const row = { type: 'assistant', timestamp: '2026-11-05T10:00:00.000Z', message: { content: [{ type: 'tool_use', name, input }] } };
  if (isSidechain) row.isSidechain = true;
  return row;
}

async function main() {
  // ── normalizeStatus ───────────────────────────────────────────────────
  check('normalizeStatus: in-progress alias', normalizeStatus('in-progress') === 'in_progress');
  check('normalizeStatus: done alias', normalizeStatus('done') === 'completed');
  check('normalizeStatus: todo alias', normalizeStatus('todo') === 'pending');
  check('normalizeStatus: unknown ⇒ pending', normalizeStatus('???') === 'pending');
  check('normalizeStatus: non-string ⇒ pending', normalizeStatus(undefined) === 'pending');

  // ── deriveTasks: TaskCreate + TaskUpdate (incremental, by id) ──────────
  {
    const entries = [
      { name: 'TaskCreate', input: { id: 't1', content: 'نوشتن کارت' } },
      { name: 'TaskCreate', input: { id: 't2', content: 'ادغام main' } },
      { name: 'TaskUpdate', input: { id: 't1', status: 'in_progress' } },
      { name: 'TaskUpdate', input: { id: 't1', status: 'completed' } },
    ];
    const tasks = deriveTasks(entries);
    check('TaskCreate/Update: two tasks', tasks.length === 2, tasks.length);
    check('TaskCreate/Update: order preserved', tasks[0].id === 't1' && tasks[1].id === 't2');
    check('TaskCreate/Update: t1 completed', tasks[0].status === 'completed', tasks[0].status);
    check('TaskCreate/Update: t2 still pending', tasks[1].status === 'pending', tasks[1].status);
    check('TaskCreate/Update: text kept from Create', tasks[0].text === 'نوشتن کارت', tasks[0].text);
  }

  // ── deriveTasks: TaskUpdate on an unknown id is ignored, not a crash ───
  {
    const tasks = deriveTasks([
      { name: 'TaskCreate', input: { id: 't1', content: 'الف' } },
      { name: 'TaskUpdate', input: { id: 'ghost', status: 'completed' } },
    ]);
    check('TaskUpdate unknown id: no crash, t1 unaffected', tasks.length === 1 && tasks[0].status === 'pending', JSON.stringify(tasks));
  }

  // ── deriveTasks: TodoWrite is a full-list SNAPSHOT (replaces, not merges) ──
  {
    const entries = [
      { name: 'TodoWrite', input: { todos: [
        { content: 'الف', status: 'completed' },
        { content: 'ب', status: 'in_progress' },
      ] } },
      { name: 'TodoWrite', input: { todos: [
        { content: 'ب', status: 'completed' },
        { content: 'ج', status: 'pending' },
      ] } },
    ];
    const tasks = deriveTasks(entries);
    check('TodoWrite snapshot: second call replaces first (2 tasks, not 3)', tasks.length === 2, tasks.length);
    check('TodoWrite snapshot: texts are from the LAST call', tasks[0].text === 'ب' && tasks[1].text === 'ج', JSON.stringify(tasks));
    check('TodoWrite snapshot: statuses are from the LAST call', tasks[0].status === 'completed' && tasks[1].status === 'pending');
  }

  // ── deriveTasks: TaskCreate after a TodoWrite adds onto it (TaskCreate is
  // incremental — it never clears what TodoWrite already produced) ──────
  {
    const tasks = deriveTasks([
      { name: 'TodoWrite', input: { todos: [{ content: 'قدیمی', status: 'pending' }] } },
      { name: 'TaskCreate', input: { id: 'x', content: 'تازه' } },
    ]);
    check('TodoWrite then TaskCreate: both survive (2 tasks)', tasks.length === 2 && tasks[1].text === 'تازه', JSON.stringify(tasks));
  }

  // ── deriveTasks: malformed input never throws ──────────────────────────
  {
    let threw = false;
    let tasks;
    try {
      tasks = deriveTasks([null, { name: 'TaskCreate' }, { name: 'TodoWrite', input: { todos: 'not-an-array' } }, 42]);
    } catch {
      threw = true;
    }
    check('malformed entries: never throws', !threw);
    check('malformed entries: TaskCreate with no input still yields a row', Array.isArray(tasks) && tasks.length === 1, JSON.stringify(tasks));
  }

  check('deriveTasks(non-array) ⇒ []', Array.isArray(deriveTasks(null)) && deriveTasks(null).length === 0);

  // ── extractTaskToolUses: real transcript shape, mixed tools, sidechain ──
  {
    const f = tmpNdjson([
      { type: 'user', timestamp: '2026-11-05T10:00:00.000Z', message: { content: 'شروع کن' } },
      assistantToolUse('TaskCreate', { id: 't1', content: 'بررسی کد' }),
      assistantToolUse('Bash', { command: 'ls' }), // unrelated tool — must be ignored
      assistantToolUse('TaskUpdate', { id: 't1', status: 'completed' }),
      assistantToolUse('TodoWrite', { todos: [{ content: 'از ساب‌ایجنت', status: 'pending' }] }, /* isSidechain */ true),
    ]);
    try {
      const entries = await extractTaskToolUses(f);
      check('extractTaskToolUses: picks exactly 2 (ignores Bash + sidechain)', entries.length === 2, entries.length);
      check('extractTaskToolUses: order preserved (Create then Update)', entries[0].name === 'TaskCreate' && entries[1].name === 'TaskUpdate');
      const tasks = deriveTasks(entries);
      check('end-to-end: 1 task, completed', tasks.length === 1 && tasks[0].status === 'completed', JSON.stringify(tasks));
    } finally {
      fs.rmSync(f, { force: true });
    }
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('UNCAUGHT', err);
  process.exit(1);
});
