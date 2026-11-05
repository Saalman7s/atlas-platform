'use strict';

const fs = require('node:fs');
const readline = require('node:readline');

/**
 * lib/tasks.js — SMO-M31/11b, fixed against a real transcript in 11c.
 *
 * Derives a session's own task list (the card list shown in the panel's
 * chat) from its transcript's `TodoWrite`/`TaskCreate`/`TaskUpdate` tool
 * calls. Measured against a real transcript
 * (`017ae54f-2bf7-4bcd-9e1c-1fd72cea6a1e.jsonl`, SMO-M31/11c survey) rather
 * than guessed from the tool names alone — the 11b version had the shape
 * wrong in a way that would have silently shown zero tasks forever:
 *
 *   - `TaskCreate`'s `input` is `{ subject, description }` — it carries NO
 *     id. The id is only ever handed back in the matching `tool_result`,
 *     either structured (`toolUseResult.task.id`) or as text
 *     (`"Task #<n> created successfully: <subject>"`). So deriving tasks
 *     needs the tool_use PAIRED with its tool_result, not just the
 *     tool_use in isolation.
 *   - A `TaskCreate` call can fail validation (`is_error: true` on the
 *     result) — real example in the sample transcript: a call shaped
 *     `{ tasks: "<JSON array string>" }` (not a real parameter) errors out
 *     and creates nothing. An errored call must not produce a ghost task.
 *   - `TaskUpdate`'s `input` is `{ taskId, status }` — note `taskId`, not
 *     `id`. A failed update (`is_error: true`) must not apply either.
 *   - `TodoWrite` (older/still-common): one call carries the FULL list as
 *     `input.todos: [{ content, status, activeForm? }, …]` — every call
 *     REPLACES the whole list, it is a snapshot, not a delta.
 *
 * `extractTaskToolUses` does the only I/O: it streams the whole transcript
 * once, pairing each relevant tool_use with its later tool_result by
 * `tool_use_id` (same pairing `findPendingAskUserQuestion` in
 * transcript.js uses for AskUserQuestion). "Most recent state" can only be
 * known after the last line, so there is no tail-only shortcut.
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
  const v =
    input.subject ?? input.content ?? input.title ?? input.description ?? input.name ?? input.task ?? input.activeForm;
  return typeof v === 'string' ? v.trim() : '';
}

function idOf(input, fallback) {
  const v = input && typeof input === 'object' ? input.id ?? input.task_id ?? input.taskId : undefined;
  if (typeof v === 'string' && v) return v;
  if (typeof v === 'number') return String(v);
  return fallback;
}

/** Pulls the real task id out of a TaskCreate result: prefers the
 * structured `toolUseResult.task.id` (seen in the sample transcript),
 * falls back to parsing it from the result text
 * `"Task #<id> created successfully: …"` (what the tool_result's own
 * `content` string carries — belt-and-suspenders in case a future SDK
 * version drops the structured field but keeps the sentence). */
function idFromCreateResult(entry) {
  const structured = entry && entry.result;
  if (structured && typeof structured === 'object' && structured.task && typeof structured.task === 'object') {
    const id = structured.task.id;
    if (typeof id === 'string' && id) return id;
    if (typeof id === 'number') return String(id);
  }
  if (entry && typeof entry.resultText === 'string') {
    const m = entry.resultText.match(/Task #(\S+) created successfully/i);
    if (m) return m[1];
  }
  return null;
}

/** `TaskCreate`'s input is occasionally seen shaped as
 * `{ tasks: "<JSON string array of {content,status}>" }` — not a real
 * parameter of the tool (the sample transcript shows the API reject it,
 * `is_error: true`), but this still parses it defensively in case a
 * future call shape accepts it rather than silently losing every task in
 * it. Returns an array of `{text, status}` or `null` if not that shape /
 * not parseable. */
function parseTasksArrayInput(input) {
  if (!input || typeof input.tasks !== 'string') return null;
  let parsed;
  try {
    parsed = JSON.parse(input.tasks);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  return parsed
    .filter((t) => t && typeof t === 'object')
    .map((t) => ({ text: textOf(t), status: normalizeStatus(t.status) }));
}

// ── pure derivation ──────────────────────────────────────────────────────

/**
 * `entries`: tool_use blocks in chronological (oldest-first) order, each
 * `{ name, input, resultText?, resultIsError?, result? }` —
 * `resultIsError`/`resultText`/`result` describe the matching tool_result
 * (absent/undefined ⇒ treated as a successful call with no extra info,
 * so hand-built entries in tests that never go through
 * `extractTaskToolUses` keep working unchanged).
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
  let syntheticCounter = 0;

  function upsert(id, text, status) {
    if (!byId.has(id)) order.push(id);
    const prev = byId.get(id);
    byId.set(id, { id, text: text || (prev && prev.text) || '', status });
  }

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const name = entry.name;
    const input = entry.input && typeof entry.input === 'object' ? entry.input : {};
    const failed = entry.resultIsError === true;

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
      // A call whose result errored created nothing — real example: a
      // `{ tasks: "[...]" }` shaped call rejected by the tool's schema.
      if (failed) continue;

      const arrayShape = parseTasksArrayInput(input);
      if (arrayShape) {
        arrayShape.forEach((t) => {
          upsert(`task-${syntheticCounter++}`, t.text, t.status);
        });
        continue;
      }

      const id = idFromCreateResult(entry) || idOf(input, null) || `task-${syntheticCounter++}`;
      upsert(id, textOf(input), normalizeStatus(input.status || 'pending'));
      continue;
    }

    if (name === 'TaskUpdate') {
      if (failed) continue; // update rejected/failed server-side — no change applied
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
 * Streams `transcriptPath` line-by-line, collecting every `tool_use`
 * block whose `name` is one of `RELEVANT_TOOLS` (oldest first, sidechain
 * turns skipped — same posture as `findPendingAskUserQuestion` in
 * transcript.js), and pairs each one with its later `tool_result` by
 * `tool_use_id`, the same way `findPendingAskUserQuestion` pairs
 * AskUserQuestion calls. Resolves to the `{ name, input, resultText,
 * resultIsError, result }[]` shape `deriveTasks` expects — a call whose
 * result has not arrived yet (e.g. the very last tool_use in a still-
 * running session) keeps `resultText: null`/`resultIsError: false`/
 * `result: undefined`, same as a hand-built entry with no result at all.
 */
function extractTaskToolUses(transcriptPath) {
  return new Promise((resolve, reject) => {
    const found = [];
    const pendingById = new Map(); // tool_use id -> entry, for later pairing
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
      if (obj.isSidechain) return;
      const content = obj.message && obj.message.content;
      if (!Array.isArray(content)) return;

      if (obj.type === 'assistant') {
        for (const part of content) {
          if (part && typeof part === 'object' && part.type === 'tool_use' && RELEVANT_TOOLS.has(part.name)) {
            const entry = {
              name: part.name,
              input: part.input && typeof part.input === 'object' ? part.input : {},
              resultText: null,
              resultIsError: false,
              result: undefined,
            };
            found.push(entry);
            if (typeof part.id === 'string') pendingById.set(part.id, entry);
          }
        }
        return;
      }

      if (obj.type === 'user') {
        for (const part of content) {
          if (part && typeof part === 'object' && part.type === 'tool_result' && typeof part.tool_use_id === 'string') {
            const entry = pendingById.get(part.tool_use_id);
            if (!entry) continue;
            entry.resultIsError = part.is_error === true;
            entry.resultText =
              typeof part.content === 'string'
                ? part.content
                : Array.isArray(part.content)
                  ? part.content.map((c) => (c && typeof c.text === 'string' ? c.text : '')).join(' ')
                  : null;
            entry.result = obj.toolUseResult;
            pendingById.delete(part.tool_use_id);
          }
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
