'use strict';

const fs = require('node:fs');
const readline = require('node:readline');

/**
 * lib/tasks.js — SMO-M31/11b.
 *
 * Derives a session's own task list (the card list shown in the panel's
 * chat) from its transcript's `tool_use` blocks. Two shapes are supported,
 * because both have appeared in real Claude Code transcripts seen while
 * this card was built (this repo's own manager-session transcripts carry
 * neither in isolation — survey measured zero `TaskCreate`/`TodoWrite`
 * calls in the sample session this card was handed, so this reads the
 * CURRENT tool-call convention documented for Claude Code rather than a
 * grep hit):
 *
 *   - `TodoWrite` (older/still-common): one call carries the FULL list as
 *     `input.todos: [{ content, status, activeForm? }, …]` — every call
 *     REPLACES the whole list, it is a snapshot, not a delta.
 *   - `TaskCreate` / `TaskUpdate` (newer, incremental): `TaskCreate` adds
 *     one task (`input.id`/`content`/`title`, default status `pending`);
 *     `TaskUpdate` changes one task's status (and optionally its text) by
 *     id. Field names are not pinned down by any in-repo example, so this
 *     accepts the plausible synonyms below rather than a single hardcoded
 *     key — safer than guessing wrong and silently dropping every task.
 *
 * `extractTaskToolUses` does the only I/O (streams the whole transcript —
 * same shape as `findPendingAskUserQuestion`: "most recent state" can only
 * be known after the last line, so there is no tail-only shortcut).
 * `deriveTasks` is pure and does the actual derivation, so it is testable
 * without touching the filesystem.
 *
 * Sidechain turns (`isSidechain: true`, a spawned subagent's own
 * transcript lines interleaved into the parent file) are excluded: a
 * subagent's own todo list is not "this session's" task list.
 */

// ── status normalisation ─────────────────────────────────────────────────

const STATUS_ALIASES = {
  pending: 'pending',
  todo: 'pending',
  not_started: 'pending',
  queued: 'pending',
  in_progress: 'in_progress',
  'in-progress': 'in_progress',
  inprogress: 'in_progress',
  running: 'in_progress',
  active: 'in_progress',
  started: 'in_progress',
  working: 'in_progress',
  completed: 'completed',
  complete: 'completed',
  done: 'completed',
  finished: 'completed',
};

/** Maps any of the known status spellings to the three canonical values.
 * Unknown/missing ⇒ 'pending' (never drops a task for an unrecognised
 * status string — the UI still shows it, just as not-started). */
function normalizeStatus(raw) {
  if (typeof raw !== 'string') return 'pending';
  const key = raw.trim().toLowerCase();
  return STATUS_ALIASES[key] || 'pending';
}

function textOf(input) {
  if (!input || typeof input !== 'object') return '';
  const v = input.content ?? input.title ?? input.description ?? input.name ?? input.task ?? input.activeForm;
  return typeof v === 'string' ? v.trim() : '';
}

function idOf(input, fallback) {
  const v = input && typeof input === 'object' ? input.id ?? input.task_id ?? input.taskId : undefined;
  if (typeof v === 'string' && v) return v;
  if (typeof v === 'number') return String(v);
  return fallback;
}

// ── pure derivation ──────────────────────────────────────────────────────

/**
 * `entries`: tool_use blocks in chronological (oldest-first) order, each
 * `{ name, input }` (any extra fields, e.g. `id`/`type`, are ignored).
 *
 * Returns `{ id, text, status }[]` in the order tasks first appeared —
 * EXCEPT a `TodoWrite` call is a full-list snapshot: it replaces whatever
 * came before, including anything built up from `TaskCreate`/`TaskUpdate`
 * so far. Mixing both tool families in one session is not expected, but
 * this never throws or drops data if it happens — the later call simply
 * wins, same as the real tool's own semantics would imply.
 */
function deriveTasks(entries) {
  if (!Array.isArray(entries)) return [];
  const order = [];
  const byId = new Map();

  function upsert(id, text, status) {
    if (!byId.has(id)) order.push(id);
    const prev = byId.get(id);
    byId.set(id, { id, text: text || (prev && prev.text) || '', status });
  }

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const name = entry.name;
    const input = entry.input && typeof entry.input === 'object' ? entry.input : {};

    if (name === 'TodoWrite' && Array.isArray(input.todos)) {
      order.length = 0;
      byId.clear();
      input.todos.forEach((todo, i) => {
        if (!todo || typeof todo !== 'object') return;
        const id = idOf(todo, `todo-${i}`);
        upsert(id, textOf(todo), normalizeStatus(todo.status));
      });
      continue;
    }

    if (name === 'TaskCreate') {
      const id = idOf(input, `task-${order.length}`);
      upsert(id, textOf(input), normalizeStatus(input.status || 'pending'));
      continue;
    }

    if (name === 'TaskUpdate') {
      const id = idOf(input, null);
      if (id === null) continue; // no id to match against — nothing to update
      const prev = byId.get(id);
      const text = textOf(input);
      // Unknown id with no text of its own: drop it rather than add a
      // nameless ghost row — a real TaskUpdate always targets an existing
      // task. Only fall back to creating one if the call itself carries
      // text (defensive: an out-of-order TaskCreate should not lose data).
      if (!prev && !text) continue;
      const status = input.status !== undefined ? normalizeStatus(input.status) : prev ? prev.status : 'pending';
      upsert(id, text, status);
    }
  }

  return order.map((id) => byId.get(id));
}

// ── transcript I/O ────────────────────────────────────────────────────────

const RELEVANT_TOOLS = new Set(['TodoWrite', 'TaskCreate', 'TaskUpdate']);

/**
 * Streams `transcriptPath` line-by-line and collects every `tool_use`
 * block whose `name` is one of `RELEVANT_TOOLS`, oldest first. Sidechain
 * turns are skipped. Resolves to the minimal `{ name, input }[]` shape
 * `deriveTasks` expects.
 */
function extractTaskToolUses(transcriptPath) {
  return new Promise((resolve, reject) => {
    const found = [];
    const stream = fs.createReadStream(transcriptPath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let obj;
      try {
        obj = JSON.parse(trimmed);
      } catch {
        return;
      }
      if (obj.type !== 'assistant' || obj.isSidechain) return;
      const content = obj.message && obj.message.content;
      if (!Array.isArray(content)) return;
      for (const part of content) {
        if (
          part &&
          typeof part === 'object' &&
          part.type === 'tool_use' &&
          RELEVANT_TOOLS.has(part.name)
        ) {
          found.push({ name: part.name, input: part.input && typeof part.input === 'object' ? part.input : {} });
        }
      }
    });

    rl.on('close', () => resolve(found));
    rl.on('error', reject);
    stream.on('error', reject);
  });
}

/** Convenience: stream + derive in one call — what `server.js`'s route
 * handler actually needs. */
async function extractTasks(transcriptPath) {
  const entries = await extractTaskToolUses(transcriptPath);
  return deriveTasks(entries);
}

module.exports = { deriveTasks, extractTaskToolUses, extractTasks, normalizeStatus };
