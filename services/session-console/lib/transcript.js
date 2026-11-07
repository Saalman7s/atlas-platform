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

      const content = obj.message && obj.message.content;
      let text;
      let files = [];

      if (typeof content === 'string') {
        text = content;
      } else if (Array.isArray(content)) {
        text = content
          .filter((part) => part && typeof part === 'object' && part.type === 'text')
          .map((part) => part.text || '')
          .join(' ');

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

      // Drop empty-text turns that have no file attachments and are not
      // system-reminder lines. Turns with files are kept even with empty text.
      if (!files.length && (!text || text.startsWith('<system-reminder'))) return;
      // Also drop system-reminder lines even if they somehow had files (they
      // won't in practice, but be explicit).
      if (text.startsWith('<system-reminder')) return;

      const fullTimestamp = obj.timestamp || '';
      const entry = { type, timestamp: fullTimestamp.slice(0, 16), text, at: fullTimestamp };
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
  tailQueuedPrompts,
  extractSendUserFilePaths,
  mimeFromExtension,
  findPendingAskUserQuestion,
  stripPastedContent,
  hasSystemTagsOutsidePaste,
};
