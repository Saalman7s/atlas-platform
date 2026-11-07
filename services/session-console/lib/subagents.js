'use strict';

const fs = require('node:fs');
const readline = require('node:readline');

/**
 * lib/subagents.js — SMO-M35/E.
 *
 * 🔴 Measured, not assumed: `claude agents --json --all` never lists
 * subagents (157 real rows surveyed, all `kind: "background"`, none with
 * any parent field) — the ONLY source is the session's own transcript.
 * Shapes below measured against a real transcript
 * (`~/.claude-zeynali/projects/-home-saeed-projects-atlas-platform/ed8b85a2-….jsonl`),
 * same pairing pattern `lib/tasks.js`'s `extractTaskToolUses` already uses
 * (stream once, pair `tool_use` with its own `tool_result` by
 * `tool_use_id`), not reinvented:
 *
 *   - `tool_use` `name: "Agent"`, `input: {description, subagent_type,
 *     prompt, isolation?, run_in_background?}` — no id here.
 *   - the paired `type: "user"` line's `toolUseResult`:
 *     `{isAsync: true, status: "async_launched", agentId, description,
 *     resolvedModel, prompt}`. `agentId` is ONLY ever handed back here,
 *     same "id only in the result" shape `tasks.js`'s `TaskCreate` has.
 *     `toolUseResult` can be `null` (one real occurrence seen in the
 *     surveyed file) — then `agentId` is pulled from the `tool_result`'s
 *     own text via `/agentId:\s*(\S+)/`; if that also fails the row is
 *     kept (never dropped) with `id = tool_use_id`, `agentId: null`.
 *   - completion arrives later as a plain-string `type: "user"` turn
 *     (`isSidechain: false`) containing `<task-notification><task-id>…
 *     </task-id><tool-use-id>…</tool-use-id><status>…</status>
 *     <summary>…</summary>…` — matched by `task-id` === the same
 *     `agentId`. The CLI's own note says a task-id "may notify more than
 *     once"; the LAST notification for a given id wins.
 *   - `isSidechain: true` turns are a spawned subagent's OWN transcript
 *     lines interleaved into the parent file — excluded, same posture as
 *     `tasks.js`.
 *
 * `extractAgentToolUses` is the only I/O (one stream pass, collects both
 * the `Agent` tool_use/tool_result pairs AND every `task-notification`
 * found along the way — no second pass needed). `deriveSubagents` is pure.
 */

const SUMMARY_MAX_CHARS = 200;
const SUBAGENTS_TAIL = 50; // same role as transcript.js's own tail cap

// ── notification parsing ─────────────────────────────────────────────────

/**
 * Splits `text` on `<task-notification>` and pulls `<task-id>`,
 * `<tool-use-id>`, `<status>`, `<summary>` out of each resulting chunk with
 * simple per-tag regexes — deliberately NOT anchored to a closing
 * `</task-notification>` tag, so this still works if a future `<result>`
 * section (seen in the sample, after `<summary>`) changes shape. A chunk
 * with no `<task-id>` is dropped (malformed / not actually one of these).
 */
function extractNotifications(text) {
  if (typeof text !== 'string' || !text.includes('<task-notification>')) return [];
  const chunks = text.split('<task-notification>').slice(1);
  return chunks
    .map((chunk) => {
      const taskId = /<task-id>([^<]*)<\/task-id>/.exec(chunk);
      const toolUseId = /<tool-use-id>([^<]*)<\/tool-use-id>/.exec(chunk);
      const status = /<status>([^<]*)<\/status>/.exec(chunk);
      const summary = /<summary>([^<]*)<\/summary>/.exec(chunk);
      return {
        taskId: taskId ? taskId[1].trim() : null,
        toolUseId: toolUseId ? toolUseId[1].trim() : null,
        status: status ? status[1].trim() : null,
        summary: summary ? summary[1].trim() : null,
      };
    })
    .filter((n) => n.taskId);
}

function truncate(text, max) {
  if (typeof text !== 'string' || !text) return '';
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** `'running'` default; a notification's own `status` wins when present
 * (`'completed'` passes through, anything else reading like an error, or
 * the tool_result itself carrying `is_error: true`, becomes `'failed'`). */
function normalizeStatus(notificationStatus, resultIsError) {
  if (resultIsError) return 'failed';
  if (notificationStatus === 'completed') return 'completed';
  if (notificationStatus === 'failed' || notificationStatus === 'error') return 'failed';
  return 'running';
}

// ── pure derivation ──────────────────────────────────────────────────────

/**
 * `entries`: `Agent` tool_use blocks in chronological order, each
 * `{ toolUseId, input, resultIsError, resultText, toolUseResult, at }`.
 * `notifications`: every `<task-notification>` found anywhere in the
 * transcript, in file order, each `{ taskId, toolUseId, status, summary }`.
 *
 * Returns `{id, agentId, title, type, model, status, summary, at}[]`,
 * oldest first, length capped at `SUBAGENTS_TAIL`. `title` is always
 * `input.description` — never `input.prompt` (kilobyte-sized, must never
 * reach the response).
 */
function deriveSubagents(entries, notifications) {
  if (!Array.isArray(entries)) return [];

  const notifByTaskId = new Map();
  const notifByToolUseId = new Map();
  for (const n of Array.isArray(notifications) ? notifications : []) {
    if (n.taskId) notifByTaskId.set(n.taskId, n); // later one wins — may notify more than once
    if (n.toolUseId) notifByToolUseId.set(n.toolUseId, n);
  }

  const rows = [];
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const input = entry.input && typeof entry.input === 'object' ? entry.input : {};

    let agentId = null;
    const tur = entry.toolUseResult;
    if (tur && typeof tur === 'object' && typeof tur.agentId === 'string' && tur.agentId) {
      agentId = tur.agentId;
    } else if (typeof entry.resultText === 'string') {
      const m = /agentId:\s*(\S+)/.exec(entry.resultText);
      if (m) agentId = m[1];
    }

    const notification =
      (agentId && notifByTaskId.get(agentId)) || (entry.toolUseId && notifByToolUseId.get(entry.toolUseId)) || null;

    rows.push({
      id: agentId || entry.toolUseId || null,
      agentId,
      title: typeof input.description === 'string' ? input.description : '',
      type: typeof input.subagent_type === 'string' ? input.subagent_type : null,
      model: tur && typeof tur === 'object' && typeof tur.resolvedModel === 'string' ? tur.resolvedModel : null,
      status: normalizeStatus(notification ? notification.status : null, entry.resultIsError === true),
      summary: notification ? truncate(notification.summary, SUMMARY_MAX_CHARS) : '',
      at: entry.at || null,
    });
  }

  return rows.slice(-SUBAGENTS_TAIL);
}

// ── transcript I/O ────────────────────────────────────────────────────────

/**
 * Streams `transcriptPath` once: collects every `Agent` tool_use (skipping
 * `isSidechain` turns), pairs each with its own `tool_result` by
 * `tool_use_id` (same pairing `lib/tasks.js`'s `extractTaskToolUses` uses),
 * and separately collects every `<task-notification>` found in a plain
 * `type: "user"` string turn. Resolves `{ entries, notifications }`.
 */
function extractAgentToolUses(transcriptPath) {
  return new Promise((resolve, reject) => {
    const entries = [];
    const notifications = [];
    const pendingByToolUseId = new Map();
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

      if (obj.type === 'assistant' && Array.isArray(content)) {
        for (const part of content) {
          if (part && typeof part === 'object' && part.type === 'tool_use' && part.name === 'Agent') {
            const entry = {
              toolUseId: typeof part.id === 'string' ? part.id : null,
              input: part.input && typeof part.input === 'object' ? part.input : {},
              resultIsError: false,
              resultText: null,
              toolUseResult: undefined,
              at: obj.timestamp || null,
            };
            entries.push(entry);
            if (entry.toolUseId) pendingByToolUseId.set(entry.toolUseId, entry);
          }
        }
        return;
      }

      if (obj.type === 'user') {
        if (Array.isArray(content)) {
          for (const part of content) {
            if (part && typeof part === 'object' && part.type === 'tool_result' && typeof part.tool_use_id === 'string') {
              const entry = pendingByToolUseId.get(part.tool_use_id);
              if (!entry) continue;
              entry.resultIsError = part.is_error === true;
              entry.resultText =
                typeof part.content === 'string'
                  ? part.content
                  : Array.isArray(part.content)
                    ? part.content.map((c) => (c && typeof c.text === 'string' ? c.text : '')).join(' ')
                    : null;
              entry.toolUseResult = obj.toolUseResult;
              pendingByToolUseId.delete(part.tool_use_id);
            }
          }
        } else if (typeof content === 'string' && content.includes('<task-notification>')) {
          notifications.push(...extractNotifications(content));
        }
      }
    });

    rl.on('close', () => resolve({ entries, notifications }));
    rl.on('error', reject);
    stream.on('error', reject);
  });
}

/** Convenience: stream + derive in one call — what `server.js`'s route
 * handler actually needs. */
async function extractSubagents(transcriptPath) {
  const { entries, notifications } = await extractAgentToolUses(transcriptPath);
  return deriveSubagents(entries, notifications);
}

module.exports = { deriveSubagents, extractAgentToolUses, extractSubagents, extractNotifications };
