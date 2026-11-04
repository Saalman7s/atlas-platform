'use strict';

const fs = require('node:fs');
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
 * Resolves to an array of `{ type, timestamp, text }`, oldest first,
 * length ≤ `tail`.
 */

/** Returns true if `to` names a tmp socket the panel created for one
 * message delivery: a UDS path starting with "uds:" or a bare from-name
 * in "tmp-*" form (e.g. "tmp-e4"). */
function isPanelSocket(to) {
  if (typeof to !== 'string') return false;
  if (to.startsWith('uds:')) return true;
  // bare name used as from-name: "tmp-e4", "tmp-12", …
  return /(?:^|\/)tmp-[a-z0-9]+$/.test(to);
}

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
      if (typeof content === 'string') {
        text = content;
      } else if (Array.isArray(content)) {
        text = content
          .filter((part) => part && typeof part === 'object' && part.type === 'text')
          .map((part) => part.text || '')
          .join(' ');
        // SMO-M29: if the assistant replied only via SendMessage (no text
        // block), extract the message text from the tool_use input so the
        // panel sees the reply.  Runs only when no text block was found to
        // avoid duplicating messages that were delivered both ways.
        if (!text.trim() && type === 'assistant') {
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
      } else {
        text = '';
      }
      text = text.trim();
      if (!text || text.startsWith('<system-reminder')) return;

      kept.push({ type, timestamp: (obj.timestamp || '').slice(0, 16), text });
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

module.exports = { tailMessages };
