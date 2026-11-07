'use strict';

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

/**
 * Ported from aatilis_ops/tools/claude-sessions/digest.py's `messages()`
 * function — same extraction (`type ∈ {user, assistant}`, skip
 * `isSidechain`, join `content` text blocks, drop `<system-reminder...`
 * lines, drop tool-call/tool-result blocks since those are not `type:
 * "text"`). digest.py hardcodes `ROOT = ~/.claude/projects`; here the full
 * path is a parameter (`linkScanPath` from the job's own state.json),
 * because this service serves THREE stations, not one (card 27's
 * explicit note: "آن اسکریپت ROOT را ~/.claude هاردکد کرده؛ اینجا باید
 * پارامتر ایستگاه باشد").
 *
 * Streams the file line-by-line rather than reading it whole: digest.py's
 * own docstring says a transcript is "معمولاً چند مگابایت" (usually a few
 * MB) and this only ever needs the last `tail` messages, so the running
 * array is trimmed back down to `tail` every time it grows past 2×`tail`
 * instead of being allowed to grow with the whole file.
 *
 * SMO-M29: assistant turns that contain ONLY a `SendMessage` tool_use
 * directed at a panel-owned tmp socket (`uds:` path or `tmp-*` from-name)
 * produce no `type:"text"` block — the original digest.py logic drops them
 * silently. We surface those as assistant text using `input.message` so the
 * panel's transcript endpoint (and the chat view that polls it) can show
 * the reply. Only assistant turns are affected; user turns are unchanged.
 *
 * SMO-M29 (3A): assistant turns that contain a `SendUserFile` tool_use get
 * a `files: [{ path, name, size, mime }]` field attached. If the turn has
 * no text, `text` is set to `input.caption` or '' — but the message is
 * NOT dropped: a file attachment without text is a valid turn.
 *
 * Resolves to an array of `{ type, timestamp, text, files? }`, oldest
 * first, length ≤ `tail`. `files` is present only when at least one
 * SendUserFile was found.
 */

// --- MIME detection ----------------------------------------------------------

/** Map of lowercase extension → MIME type for known file categories. */
const MIME_MAP = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

/**
 * Returns the MIME type for a file identified by name or path.
 * Falls back to `application/octet-stream` for unknown extensions.
 */
function mimeFromExtension(filename) {
  const ext = path.extname(filename).replace(/^\./, '').toLowerCase();
  return MIME_MAP[ext] || 'application/octet-stream';
}

// --- System-tag detection (server-side, before paste strip) -----------------

/**
 * The same set of top-level system-XML tags that `system-tags.ts`'s `TOP_TAGS`
 * recognises, duplicated here because `transcript.js` is plain Node.js and
 * cannot import TS modules.  Keep in sync with `TOP_TAGS` in system-tags.ts.
 */
const SYSTEM_TAG_NAMES = [
  'task-notification',
  'cross-session-message',
  'system-reminder',
  'command-name',
  'command-message',
  'command-args',
  'local-command-stdout',
];

/**
 * Returns true when `text` contains at least one recognised system tag
 * **outside** any `<pasted_content …>…</pasted_content …>` block.
 *
 * Must be called BEFORE `stripPastedContent` so the original paste wrappers
 * are still present and can be used to mask their contents.  After stripping
 * the information "this was inside a paste" is lost.
 *
 * The closing-tag regex matches the real form used by the CLI's bracketed-paste
 * mode: `</pasted_content id="…">` (id attribute present) as well as the plain
 * `</pasted_content>` form (for resilience).
 */
function hasSystemTagsOutsidePaste(text) {
  if (!text) return false;
  // Erase every <pasted_content …>…</pasted_content …> region so their inner
  // content is invisible to the tag scan that follows.
  const stripped = text.replace(/<pasted_content[^>]*>[\s\S]*?<\/pasted_content[^>]*>/g, '');
  return SYSTEM_TAG_NAMES.some((tag) => {
    const pat = `<${tag}`;
    const idx = stripped.indexOf(pat);
    if (idx === -1) return false;
    // Confirm the character after the tag name is `>`, ` `, tab, newline or
    // `/` — the same guard used in system-tags.ts's findNextTag — so partial
    // prefix matches (e.g. `<task-notification-extra`) are not counted.
    const ch = stripped[idx + pat.length];
    return ch === '>' || ch === ' ' || ch === '\t' || ch === '\n' || ch === '/';
  });
}

// --- Bracketed-paste unwrap --------------------------------------------------

/**
 * SMO-M33/4 (#1). When a panel message is delivered to the CLI's pty, the
 * terminal's bracketed-paste mode kicks in and the CLI wraps the whole
 * thing as `<pasted_content id="...">\n…\n</pasted_content id="...">` in
 * the transcript — see `docs/smart-org/tasks/chat/HANDOFF.md`'s SMO-M31
 * note. Left unwrapped, the panel's own chat view either renders this as
 * literal wrapper markup, or (worse) a consumer that only reads
 * `type==='assistant'` text never sees it, and a later naive check misreads
 * the wrapped user text as something else. Strips every such wrapper found
 * in the text, keeping only the pasted content; a message typed without a
 * paste has no wrapper and passes through untouched.
 */
function stripPastedContent(text) {
  if (!text) return text;
  return text.replace(
    /<pasted_content id="[^"]*">\n?([\s\S]*?)\n?<\/pasted_content id="[^"]*">/g,
    '$1',
  );
}

// --- Panel socket detection --------------------------------------------------

/** Returns true if `to` names a tmp socket the panel created for one
 * message delivery: a UDS path starting with "uds:" or a bare from-name
 * in "tmp-*" form (e.g. "tmp-e4"). */
function isPanelSocket(to) {
  if (typeof to !== 'string') return false;
  if (to.startsWith('uds:')) return true;
  // bare name used as from-name: "tmp-e4", "tmp-12", …
  return /(?:^|\/)tmp-[a-z0-9]+$/.test(to);
}

// --- File metadata helper ----------------------------------------------------

/**
 * Builds a file metadata object for one path from a SendUserFile input.
 * `size` is null if the file does not exist or stat fails.
 */
function buildFileEntry(filePath) {
  const name = path.basename(filePath);
  const mime = mimeFromExtension(name);
  let size = null;
  try {
    const st = fs.statSync(filePath);
    if (st.isFile()) size = st.size;
  } catch {
    // file missing or inaccessible — size stays null
  }
  return { path: filePath, name, size, mime };
}

// --- tailMessages ------------------------------------------------------------

function tailMessages(transcriptPath, tail) {
  return new Promise((resolve, reject) => {
    let kept = [];
    const stream = fs.createReadStream(transcriptPath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    rl.on('line', (line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;
      let obj;
      try {
        obj = JSON.parse(trimmedLine);
      } catch {
        return; // digest.py: `except ValueError: continue`
      }
      const type = obj.type;
      if ((type !== 'user' && type !== 'assistant') || obj.isSidechain) return;

      // SMO-M35/H (#3, row 20): a compaction summary turn
      // (`isCompactSummary: true`) is surfaced ONLY as a `compact_summary`
      // system event (`tailSystemEvents` below) — it must not also become
      // an ordinary user bubble here.
      if (type === 'user' && obj.isCompactSummary === true) return;

      const content = obj.message && obj.message.content;
      let text;
      let files = [];

      if (typeof content === 'string') {
        text = content;
      } else if (Array.isArray(content)) {
        text = content
          .filter((part) => part && typeof part === 'object' && part.type === 'text')
          .map((part) => part.text || '')
          .join('\n\n'); // SMO-M35/H (#4, row 17): join(' ') glued separate paragraphs together

        if (type === 'assistant') {
          // SMO-M29: surface SendMessage replies that have no text block.
          if (!text.trim()) {
            const panelReply = content.find(
              (part) =>
                part &&
                typeof part === 'object' &&
                part.type === 'tool_use' &&
                part.name === 'SendMessage' &&
                part.input &&
                isPanelSocket(part.input.to),
            );
            if (panelReply) text = String(panelReply.input.message || '');
          }

          // SMO-M29 (3A): collect SendUserFile attachments.
          const sendUserFileParts = content.filter(
            (part) =>
              part &&
              typeof part === 'object' &&
              part.type === 'tool_use' &&
              part.name === 'SendUserFile' &&
              part.input &&
              Array.isArray(part.input.files),
          );
          for (const part of sendUserFileParts) {
            for (const filePath of part.input.files) {
              if (typeof filePath === 'string' && filePath) {
                files.push(buildFileEntry(filePath));
              }
            }
          }

          // If the turn has files but no text, use caption (or '') — do NOT drop.
          if (!text.trim() && files.length > 0) {
            // Try to find a caption from the first SendUserFile part.
            const firstCaption = sendUserFileParts[0] && sendUserFileParts[0].input.caption;
            text = typeof firstCaption === 'string' ? firstCaption : '';
          }
        }
      } else {
        text = '';
      }

      // SMO-M34/E: for `user` turns, detect system injection BEFORE stripping
      // paste wrappers — once the wrapper is gone the information "this tag was
      // inside a paste" is lost.  `systemInjected: true` means the turn carries
      // at least one real system-XML tag OUTSIDE any pasted_content region, so
      // the client must render it as an assistant-style bubble, not a user one.
      const systemInjected = type === 'user' ? hasSystemTagsOutsidePaste(text) : undefined;

      text = stripPastedContent(text).trim();

      // SMO-M35/H (#3, row 21): an interrupt turn is surfaced ONLY as an
      // `interrupted` system event, not a user bubble. Exact match, never
      // `includes` — a real user message that happens to quote this phrase
      // must not be swallowed.
      if (type === 'user' && (text === '[Request interrupted by user]' || text === '[Request interrupted by user for tool use]')) {
        return;
      }

      // Drop empty-text turns that have no file attachments and are not
      // system-reminder lines. Turns with files are kept even with empty text.
      if (!files.length && (!text || text.startsWith('<system-reminder'))) return;
      // Also drop system-reminder lines even if they somehow had files (they
      // won't in practice, but be explicit).
      if (text.startsWith('<system-reminder')) return;

      const fullTimestamp = obj.timestamp || '';
      const entry = {
        type,
        timestamp: fullTimestamp.slice(0, 16),
        text,
        at: fullTimestamp,
        uuid: typeof obj.uuid === 'string' ? obj.uuid : null, // SMO-M35/H (#5, row 18) — stable key for card J
      };
      if (type === 'user') entry.systemInjected = systemInjected;
      if (files.length > 0) entry.files = files;
      kept.push(entry);
      if (kept.length > tail * 2) {
        kept = kept.slice(-tail);
      }
    });

    rl.on('close', () => {
      resolve(kept.slice(-tail));
    });
    rl.on('error', reject);
    stream.on('error', reject);
  });
}

// --- tailSystemEvents ---------------------------------------------------------

/**
 * SMO-M35/H. Surfaces system-level occurrences `tailMessages` either drops
 * silently or (rows 20/21) wrongly renders as a user bubble: context-limit
 * hook warnings, answered `AskUserQuestion` pairs, outbound `SendMessage`
 * to another session, `Agent` spawns, slash commands, "away" recaps,
 * compaction summaries, and interrupts.
 *
 * Shapes below are measured against real transcripts on station zeynali
 * (`~/.claude-zeynali/projects/-home-saeed-projects-atlas-platform/*.jsonl`),
 * not assumed — see the card for the exact lines read. In particular, the
 * same hook-context warning is written as THREE separate JSONL lines with
 * the same `attachment.toolUseID`: `hook_success` (stdout carries a JSON
 * blob with `systemMessage`), `hook_system_message` (plain `content`
 * string — preferred), `hook_additional_context` (`content` is an array of
 * one string). `deriveSystemEvents` collapses all three into one event.
 *
 * Split into an I/O-only extractor (`extractSystemEventRecords`, one
 * streaming pass over the WHOLE transcript — pairing an `AskUserQuestion`
 * with its answer, or a slash command with its stdout, needs the full
 * file, the same reason `lib/tasks.js`'s `extractTaskToolUses` and
 * `lib/subagents.js`'s `extractAgentToolUses` are whole-file passes rather
 * than tail-windowed) and a pure derivation (`deriveSystemEvents`), same
 * split as `lib/subagents.js`.
 *
 * `isSidechain: true` lines are rejected outright, same posture as
 * `tailMessages`/`tasks.js`/`subagents.js`.
 */

const SYSTEM_EVENTS_HARD_CAP = 60; // card: "حداکثر ۶۰ رویداد"
const EVENT_TITLE_MAX = 120;
const EVENT_BODY_MAX = 1000;
const QA_ANSWER_MAX = 500;
const SLASH_STDOUT_MAX = 800;

/** Local truncate helper — duplicated rather than imported from
 * `lib/subagents.js` because this card must not touch that file (card's
 * own `must not touch` list), same posture as `SYSTEM_TAG_NAMES` above
 * being duplicated from `system-tags.ts`. */
function truncateEvent(text, max) {
  if (typeof text !== 'string' || !text) return '';
  const trimmed = text.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

/** Matches the CLI's own wording for a resolved `AskUserQuestion`, e.g.
 * `The user answered: "<q1>"="<a1>", "<q2>"="<a2>". Read the answers
 * carefully — they may request clarification, …`. Captures everything
 * between "answered: " and the closing ". Read the answers carefully" —
 * NOT just the first question, because one call can carry several
 * questions joined by `, `. */
const ASK_ANSWER_RE = /^The user answered: ([\s\S]*?)\.\s*Read the answers carefully/;
/** Pulls the first quoted question out of the captured Q=A list above. */
const FIRST_QUESTION_RE = /^"([\s\S]*?)"=/;

const COMMAND_NAME_RE = /<command-name>([^<]*)<\/command-name>/;
const LOCAL_STDOUT_RE = /<local-command-stdout>([\s\S]*?)<\/local-command-stdout>/;

const INTERRUPT_TEXTS = new Set(['[Request interrupted by user]', '[Request interrupted by user for tool use]']);

/** Strips the CLI's own recap-disable suffix off an `away_summary`'s
 * `content` (card: "خلاصه‌ی «وقتی نبودی» … که باید حذف شود"). */
function stripAwaySuffix(text) {
  return typeof text === 'string' ? text.replace(/\s*\(disable recaps in \/config\)\s*$/, '').trim() : '';
}

/**
 * Streams `transcriptPath` ONCE, recognising the shapes this card lists
 * and emitting one lightweight raw record per relevant line, in file
 * order. No pairing/dedup here — that is `deriveSystemEvents`'s job, kept
 * pure and testable. Every other line shape (rows 11/12/14's "must stay
 * invisible" list, ordinary user/assistant text, tool calls not named
 * above, …) is simply not matched and produces nothing.
 */
function extractSystemEventRecords(transcriptPath) {
  return new Promise((resolve, reject) => {
    const records = [];
    const stream = fs.createReadStream(transcriptPath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    rl.on('line', (line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;
      let obj;
      try {
        obj = JSON.parse(trimmedLine);
      } catch {
        return;
      }
      if (obj.isSidechain) return;

      const at = obj.timestamp || '';
      const uuid = typeof obj.uuid === 'string' ? obj.uuid : null;

      // -- hook context warning: {type:'attachment', attachment:{type:'hook_*', …}}
      if (obj.type === 'attachment' && obj.attachment && typeof obj.attachment === 'object') {
        const att = obj.attachment;
        const toolUseId = typeof att.toolUseID === 'string' ? att.toolUseID : null;
        if (att.type === 'hook_system_message') {
          records.push({ kind: 'hook', hookType: att.type, toolUseId, text: att.content || '', at, uuid });
        } else if (att.type === 'hook_additional_context') {
          const text = Array.isArray(att.content) ? att.content.join(' ') : String(att.content || '');
          records.push({ kind: 'hook', hookType: att.type, toolUseId, text, at, uuid });
        } else if (att.type === 'hook_success' && typeof att.stdout === 'string') {
          let text = '';
          try {
            const parsed = JSON.parse(att.stdout);
            if (parsed && typeof parsed.systemMessage === 'string') text = parsed.systemMessage;
          } catch {
            // stdout not JSON (or no systemMessage) — no usable text from this variant
          }
          records.push({ kind: 'hook', hookType: att.type, toolUseId, text, at, uuid });
        }
        return;
      }

      // -- slash command: two `system`/`local_command` lines
      if (obj.type === 'system' && obj.subtype === 'local_command') {
        if (obj.commandRun && typeof obj.commandRun === 'object') {
          const stdoutMatch = typeof obj.content === 'string' ? LOCAL_STDOUT_RE.exec(obj.content) : null;
          records.push({
            kind: 'slash_result',
            command: typeof obj.commandRun.command === 'string' ? obj.commandRun.command : null,
            args: typeof obj.commandRun.args === 'string' ? obj.commandRun.args : '',
            stdout: stdoutMatch ? stdoutMatch[1].trim() : '',
            at,
            uuid,
          });
        } else if (typeof obj.content === 'string') {
          const nameMatch = COMMAND_NAME_RE.exec(obj.content);
          if (nameMatch) {
            records.push({ kind: 'slash_invoke', command: nameMatch[1].trim(), at, uuid });
          }
        }
        return;
      }

      // -- away recap: {type:'system', subtype:'away_summary', content:'…'}
      if (obj.type === 'system' && obj.subtype === 'away_summary') {
        records.push({ kind: 'away_summary', text: obj.content || '', at, uuid });
        return;
      }

      // Every other `system` subtype (turn_duration, bridge_status,
      // informational, …) is deliberately left unmatched — row 2 of the
      // card's "must stay invisible" list.

      const content = obj.message && obj.message.content;

      if (obj.type === 'assistant' && Array.isArray(content)) {
        for (const part of content) {
          if (!part || typeof part !== 'object' || part.type !== 'tool_use') continue;
          if (part.name === 'AskUserQuestion' && part.input && Array.isArray(part.input.questions)) {
            records.push({
              kind: 'ask_question',
              toolUseId: typeof part.id === 'string' ? part.id : null,
              questions: part.input.questions,
              at,
              uuid,
            });
          } else if (part.name === 'SendMessage' && part.input && typeof part.input === 'object') {
            if (!isPanelSocket(part.input.to)) {
              records.push({
                kind: 'send_message',
                to: part.input.to,
                summary: part.input.summary,
                message: part.input.message,
                at,
                uuid,
              });
            }
          } else if (part.name === 'Agent' && part.input && typeof part.input === 'object') {
            records.push({
              kind: 'agent_spawned',
              description: part.input.description,
              subagentType: part.input.subagent_type,
              at,
              uuid,
            });
          }
        }
        return;
      }

      if (obj.type === 'user') {
        if (Array.isArray(content)) {
          for (const part of content) {
            if (!part || typeof part !== 'object' || part.type !== 'tool_result') continue;
            if (typeof part.tool_use_id !== 'string') continue;
            const text =
              typeof part.content === 'string'
                ? part.content
                : Array.isArray(part.content)
                  ? part.content.map((c) => (c && typeof c.text === 'string' ? c.text : '')).join(' ')
                  : '';
            if (text.includes('The user answered:')) {
              const toolUseResult = obj.toolUseResult;
              records.push({
                kind: 'ask_answer',
                toolUseId: part.tool_use_id,
                answerText: text,
                questionsFull:
                  toolUseResult && typeof toolUseResult === 'object' && Array.isArray(toolUseResult.questions)
                    ? toolUseResult.questions
                    : null,
                at,
                uuid,
              });
            }
          }
        } else if (typeof content === 'string') {
          if (obj.isCompactSummary === true) {
            records.push({ kind: 'compact_summary', text: content, at, uuid });
          } else if (INTERRUPT_TEXTS.has(content.trim())) {
            records.push({ kind: 'interrupted', text: content.trim(), at, uuid });
          }
        }
      }
    });

    rl.on('close', () => resolve(records));
    rl.on('error', reject);
    stream.on('error', reject);
  });
}

/** Hook-warning dedup priority — higher wins. `hook_system_message` is the
 * card's stated preference; `hook_success`'s `systemMessage` is the next
 * best (same wording, just nested in a stdout JSON blob); `hook_success`
 * with unparsable stdout (empty `text`) is a last resort so a toolUseID
 * still produces SOME event rather than none if it's the only variant
 * seen (e.g. the other two fell outside the file's tail). */
const HOOK_PRIORITY = { hook_system_message: 3, hook_additional_context: 2, hook_success: 1 };

/**
 * Pure derivation — no filesystem access. Takes `records` (the output of
 * `extractSystemEventRecords`, chronological, oldest first) and returns
 * `{kind, at, uuid, title, body?, meta?}[]`, oldest first, capped at
 * `SYSTEM_EVENTS_HARD_CAP`. `kind` is always one of the closed set:
 * `hook_warning | qa | message_out | agent_spawned | slash_command |
 * away_summary | compact_summary | interrupted`.
 */
function deriveSystemEvents(records) {
  if (!Array.isArray(records)) return [];

  const events = [];
  const hookEventByToolUseId = new Map(); // toolUseId -> {event, priority}
  const pendingAskByToolUseId = new Map(); // toolUseId -> ask_question record
  let pendingSlashInvoke = null;

  for (const rec of records) {
    if (!rec || typeof rec !== 'object') continue;

    if (rec.kind === 'hook') {
      const priority = HOOK_PRIORITY[rec.hookType] || 0;
      const key = rec.toolUseId || `__no_id_${rec.at}`;
      const existing = hookEventByToolUseId.get(key);
      if (existing) {
        if (priority > existing.priority && rec.text) {
          existing.event.title = truncateEvent(rec.text, EVENT_TITLE_MAX);
          existing.event.body = truncateEvent(rec.text, EVENT_BODY_MAX);
          existing.priority = priority;
        }
        continue;
      }
      const event = {
        kind: 'hook_warning',
        at: rec.at,
        uuid: rec.uuid,
        title: truncateEvent(rec.text, EVENT_TITLE_MAX),
        body: truncateEvent(rec.text, EVENT_BODY_MAX),
        meta: { toolUseId: rec.toolUseId },
      };
      hookEventByToolUseId.set(key, { event, priority });
      events.push(event);
      continue;
    }

    if (rec.kind === 'ask_question') {
      if (rec.toolUseId) pendingAskByToolUseId.set(rec.toolUseId, rec);
      continue;
    }

    if (rec.kind === 'ask_answer') {
      const question = pendingAskByToolUseId.get(rec.toolUseId) || null;
      if (question) pendingAskByToolUseId.delete(rec.toolUseId);

      const m = ASK_ANSWER_RE.exec(rec.answerText.trim());
      const qaBody = m ? m[1] : rec.answerText;
      const firstQ = FIRST_QUESTION_RE.exec(qaBody);
      const firstQuestion = question && Array.isArray(question.questions) ? question.questions[0] : null;

      events.push({
        kind: 'qa',
        at: rec.at,
        uuid: rec.uuid,
        title: truncateEvent((firstQ && firstQ[1]) || (firstQuestion && firstQuestion.question) || qaBody, EVENT_TITLE_MAX),
        body: truncateEvent(qaBody, QA_ANSWER_MAX),
        meta: {
          toolUseId: rec.toolUseId,
          header: firstQuestion && typeof firstQuestion.header === 'string' ? firstQuestion.header : null,
        },
      });
      continue;
    }

    if (rec.kind === 'send_message') {
      events.push({
        kind: 'message_out',
        at: rec.at,
        uuid: rec.uuid,
        title: truncateEvent(typeof rec.to === 'string' ? rec.to : '', EVENT_TITLE_MAX),
        body: truncateEvent(typeof rec.message === 'string' ? rec.message : typeof rec.summary === 'string' ? rec.summary : '', EVENT_BODY_MAX),
        meta: { to: rec.to || null, summary: typeof rec.summary === 'string' ? rec.summary : null },
      });
      continue;
    }

    if (rec.kind === 'agent_spawned') {
      events.push({
        kind: 'agent_spawned',
        at: rec.at,
        uuid: rec.uuid,
        title: truncateEvent(typeof rec.description === 'string' ? rec.description : '', EVENT_TITLE_MAX),
        meta: { subagentType: rec.subagentType || null },
      });
      continue;
    }

    if (rec.kind === 'slash_invoke') {
      pendingSlashInvoke = rec;
      continue;
    }

    if (rec.kind === 'slash_result') {
      const invoke = pendingSlashInvoke;
      pendingSlashInvoke = null;
      const command = (invoke && invoke.command) || (rec.command ? `/${rec.command}` : '/?');
      events.push({
        kind: 'slash_command',
        at: (invoke && invoke.at) || rec.at,
        uuid: (invoke && invoke.uuid) || rec.uuid,
        title: truncateEvent(command, EVENT_TITLE_MAX),
        body: truncateEvent(rec.stdout, SLASH_STDOUT_MAX),
        meta: { args: rec.args || '' },
      });
      continue;
    }

    if (rec.kind === 'away_summary') {
      const stripped = stripAwaySuffix(rec.text);
      events.push({
        kind: 'away_summary',
        at: rec.at,
        uuid: rec.uuid,
        title: truncateEvent(stripped, EVENT_TITLE_MAX),
        body: truncateEvent(stripped, EVENT_BODY_MAX),
      });
      continue;
    }

    if (rec.kind === 'compact_summary') {
      events.push({
        kind: 'compact_summary',
        at: rec.at,
        uuid: rec.uuid,
        title: truncateEvent(rec.text, EVENT_TITLE_MAX),
        body: truncateEvent(rec.text, EVENT_BODY_MAX),
      });
      continue;
    }

    if (rec.kind === 'interrupted') {
      events.push({
        kind: 'interrupted',
        at: rec.at,
        uuid: rec.uuid,
        title: truncateEvent(rec.text, EVENT_TITLE_MAX),
      });
      continue;
    }
  }

  return events.slice(-SYSTEM_EVENTS_HARD_CAP);
}

/** Convenience: stream + derive in one call, clamped to
 * `min(tail, SYSTEM_EVENTS_HARD_CAP)` — what `server.js`'s route handler
 * actually needs. */
async function tailSystemEvents(transcriptPath, tail) {
  const records = await extractSystemEventRecords(transcriptPath);
  const events = deriveSystemEvents(records);
  const cap = Math.min(typeof tail === 'number' && tail > 0 ? tail : SYSTEM_EVENTS_HARD_CAP, SYSTEM_EVENTS_HARD_CAP);
  return events.slice(-cap);
}

// --- tailQueuedPrompts --------------------------------------------------------

/**
 * SMO-M35/A — measured finding (not an assumption): a message typed into a
 * session's pty while it is mid-turn NEVER becomes a `type: "user"` turn
 * `tailMessages` above can see. The CLI surfaces it as two different line
 * shapes instead, confirmed by reading a real transcript (station
 * zeynali, `…tmp-smo-m31-9b-test-b/9cf123d1-….jsonl`):
 *
 *   line 40: `{"type":"queue-operation","operation":"enqueue",
 *             "content":"<text>", …}`
 *   line 41: `{"type":"queue-operation","operation":"remove",
 *             "content":"<text>","reason":"absorbed_mid_turn",
 *             "deliveryId":"…", …}`
 *   line 46: `{"type":"attachment","attachment":{"type":"queued_command",
 *             "prompt":"<text>","delivery_id":"…","timestamp":"…",
 *             "humanTurn":true}, "timestamp":"…", …}`
 *
 * `"absorbed_mid_turn"` means the CLI folded the text into the RUNNING turn
 * as a system-reminder — it will never arrive as a separate `type: "user"`
 * turn, ever, so `pollForDeliveryEvidence`'s `message_matched` check was
 * structurally unable to see it land. This gives that poll a second signal
 * to check: did the text show up here at all (queued/attached), regardless
 * of whether it ever becomes its own turn.
 *
 * Only reads `type==='attachment'` with `attachment.type==='queued_command'`
 * (text from `attachment.prompt`) and `type==='queue-operation'` (text from
 * `content`) lines — everything else is skipped, unlike `tailMessages`
 * above, whose shape this function deliberately does NOT touch (other
 * consumers of `tailMessages` must never see this new shape).
 *
 * Resolves to `[{text, at, deliveryId}]`, oldest first, length ≤ `tail`.
 * `text` is `.trim()`ed the same way `tailMessages` trims its own text.
 * `deliveryId` is `attachment.delivery_id` or the queue-operation's own
 * `deliveryId`, or `null` when neither is present.
 */
function tailQueuedPrompts(transcriptPath, tail) {
  return new Promise((resolve, reject) => {
    let kept = [];
    const stream = fs.createReadStream(transcriptPath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    rl.on('line', (line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;
      let obj;
      try {
        obj = JSON.parse(trimmedLine);
      } catch {
        return;
      }

      let rawText;
      let deliveryId = null;
      if (obj.type === 'attachment' && obj.attachment && obj.attachment.type === 'queued_command') {
        rawText = obj.attachment.prompt;
        deliveryId = obj.attachment.delivery_id || null;
      } else if (obj.type === 'queue-operation') {
        rawText = obj.content;
        deliveryId = obj.deliveryId || null;
      } else {
        return;
      }

      const text = typeof rawText === 'string' ? rawText.trim() : '';
      if (!text) return;

      kept.push({ text, at: obj.timestamp || '', deliveryId });
      if (kept.length > tail * 2) {
        kept = kept.slice(-tail);
      }
    });

    rl.on('close', () => resolve(kept.slice(-tail)));
    rl.on('error', reject);
    stream.on('error', reject);
  });
}

// --- extractSendUserFilePaths ------------------------------------------------

/**
 * Scans the ENTIRE transcript and returns every absolute path that appeared
 * in a `SendUserFile` tool_use `input.files` array in any assistant turn.
 * Used by the `/file` endpoint's security gate: a path is only served if it
 * appears here. Streams line-by-line so it handles multi-megabyte transcripts
 * without loading the whole file into memory.
 *
 * Resolves to `string[]` (may be empty).
 */
function extractSendUserFilePaths(transcriptPath) {
  return new Promise((resolve, reject) => {
    const paths = [];
    const stream = fs.createReadStream(transcriptPath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    rl.on('line', (line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;
      let obj;
      try {
        obj = JSON.parse(trimmedLine);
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
          part.name === 'SendUserFile' &&
          part.input &&
          Array.isArray(part.input.files)
        ) {
          for (const filePath of part.input.files) {
            if (typeof filePath === 'string' && filePath) {
              paths.push(filePath);
            }
          }
        }
      }
    });

    rl.on('close', () => resolve(paths));
    rl.on('error', reject);
    stream.on('error', reject);
  });
}

// --- findPendingAskUserQuestion -----------------------------------------------

/**
 * SMO-M29 (6A). Finds the most recent `AskUserQuestion` tool_use in the
 * transcript that has NO matching `tool_result` yet — the call currently
 * blocking the session. Needed because the card's own spike measured that
 * `state.json`'s `block` carries only `question`/`options` per question,
 * never `header`/`multiSelect` — those two only ever appear in the
 * transcript's own tool_use `input`.
 *
 * Streams the WHOLE transcript line-by-line (same shape as
 * `extractSendUserFilePaths` above, for the same memory reason): "most
 * recent" can only be known after the last line, so there is no tail-only
 * shortcut here the way `tailMessages` has.
 *
 * Resolves to the pending call's `input.questions` array (each
 * `{question, header, options, multiSelect}`, exactly as the real
 * `AskUserQuestion` tool schema defines it) or `null` if there is no
 * AskUserQuestion tool_use currently without a result — including: the
 * transcript has none at all, or the last one was already answered.
 */
function findPendingAskUserQuestion(transcriptPath) {
  return new Promise((resolve, reject) => {
    let lastCall = null; // { id, questions }
    const resultIds = new Set();
    const stream = fs.createReadStream(transcriptPath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    rl.on('line', (line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;
      let obj;
      try {
        obj = JSON.parse(trimmedLine);
      } catch {
        return;
      }

      const content = obj.message && obj.message.content;
      if (!Array.isArray(content)) return;

      if (obj.type === 'assistant' && !obj.isSidechain) {
        for (const part of content) {
          if (
            part &&
            typeof part === 'object' &&
            part.type === 'tool_use' &&
            part.name === 'AskUserQuestion' &&
            part.input &&
            Array.isArray(part.input.questions)
          ) {
            lastCall = { id: part.id, questions: part.input.questions };
          }
        }
      } else if (obj.type === 'user') {
        for (const part of content) {
          if (part && typeof part === 'object' && part.type === 'tool_result' && typeof part.tool_use_id === 'string') {
            resultIds.add(part.tool_use_id);
          }
        }
      }
    });

    rl.on('close', () => {
      if (lastCall && !resultIds.has(lastCall.id)) {
        resolve(lastCall.questions);
      } else {
        resolve(null);
      }
    });
    rl.on('error', reject);
    stream.on('error', reject);
  });
}

module.exports = {
  tailMessages,
  tailSystemEvents,
  deriveSystemEvents,
  extractSystemEventRecords,
  tailQueuedPrompts,
  extractSendUserFilePaths,
  mimeFromExtension,
  findPendingAskUserQuestion,
  stripPastedContent,
  hasSystemTagsOutsidePaste,
};
