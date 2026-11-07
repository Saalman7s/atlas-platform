'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { writeSecretTempFile, removeTempFile } = require('./tempfile');
const { readJobState, jobDir } = require('./session-state');
const { detectQuotaExhaustion } = require('./quota');
const { tailMessages, tailQueuedPrompts } = require('./transcript');
const config = require('../config');

/**
 * DESIGN.md §۴ "مسیر پیام (قاصد)". `respawnFlags` is the SAME field
 * `lib/chains.js` already reads for the successor mechanism — reused here
 * for a different reason: AGENT_ORG §۶-۱ (card bullet 12's own citation)
 * says a message only reaches a session running under the SAME linux user
 * AND the SAME `--permission-mode`; the messenger must therefore be
 * launched with the target's own permission mode, not a hardcoded guess.
 * Falls back to `config.messengerPermissionModeDefault` ('default') —
 * exactly what card 27's own gate measurement used and proved delivers —
 * when the target has no recorded flag (e.g. an older job).
 */
function extractPermissionMode(respawnFlags) {
  if (!Array.isArray(respawnFlags)) return config.messengerPermissionModeDefault;
  const idx = respawnFlags.indexOf('--permission-mode');
  if (idx === -1 || idx + 1 >= respawnFlags.length) return config.messengerPermissionModeDefault;
  return respawnFlags[idx + 1];
}

/**
 * Runs the one-shot messenger: `claude -p <fixed template> --tools ... ,Read
 * --permission-mode <target's own> --max-budget-usd 0.10 --output-format
 * json`. Never throws/rejects — same "resolve always" shape as
 * `lib/claude-cli.js`'s `listAgents`, so one messenger failure can't take a
 * request down with an unhandled rejection.
 */
function runMessenger(claudeBin, stationDir, prompt, permissionMode) {
  return new Promise((resolve) => {
    const args = [
      '-p',
      prompt,
      '--tools',
      config.messengerTools,
      '--permission-mode',
      permissionMode,
      '--model',
      // SMO-M30/9: this module is now the FALLBACK path only
      // (`SESSION_CONSOLE_MESSAGE_MODE=messenger`) — a one-shot `claude -p`
      // call per message should run the cheapest model, not whatever the
      // target's own default happens to be. The messenger's job (read one
      // temp file, call SendMessage once) needs no reasoning capability.
      config.messengerModel,
      '--max-budget-usd',
      config.messengerMaxBudgetUsd,
      '--output-format',
      'json',
    ];

    let child;
    try {
      child = spawn(claudeBin, args, {
        // Deliberately NOT a real project dir: the messenger's only job is
        // to read one temp file and call one tool, so its cwd is the temp
        // dir itself — never a session's own `cwd` (no reason for this
        // short-lived probe to see any project at all).
        cwd: os.tmpdir(),
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, CLAUDE_CONFIG_DIR: stationDir },
      });
    } catch (err) {
      resolve({ ok: false, error: `spawn failed: ${err.message}` });
      return;
    }

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      resolve({ ok: false, error: `messenger timed out after ${config.messengerTimeoutMs}ms` });
    }, config.messengerTimeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ok: false, error: `child process error: ${err.message}` });
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      // Card 30 bullet 20 (card 21's lesson): a quota failure is checked
      // BEFORE the generic non-zero-exit branch, on both streams — on this
      // CLI, measured only on stderr, but checked on stdout too in case a
      // future version moves it (same posture as `stream-json.ts`).
      const quota = detectQuotaExhaustion(stderr) || detectQuotaExhaustion(stdout);
      if (quota) {
        resolve({ ok: false, error: 'station_quota_exhausted', quota });
        return;
      }
      if (code !== 0) {
        resolve({ ok: false, error: `messenger exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      resolve({ ok: true, stdout, stderr });
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * SMO-M30/9: extracted out of this module's own `sendMessage` so
 * `server.js`'s attach-mode message path (`lib/attach-send.js`) can take
 * the SAME "before" snapshot for `pollForDeliveryEvidence` below, without
 * either duplicating the `fs.statSync` call or importing `path`/`jobDir`
 * into server.js just for this one line. Missing file (no timeline yet) is
 * baseline 0, same as every other caller of a fresh `timeline.jsonl`.
 */
function timelineBaselineBytes(stationDir, short) {
  try {
    return fs.statSync(path.join(jobDir(stationDir, short), 'timeline.jsonl')).size;
  } catch {
    return 0;
  }
}

/**
 * SMO-M31/9b: mirrors `lib/attach_send.py`'s two pure text transforms
 * (`normalize_newlines` then `guard_leading_slash`, same order), plus a
 * final `.trim()` to match `lib/transcript.js`'s own `tailMessages` (it
 * always trims the text it extracts) — so the ORIGINAL text a caller sent
 * can be compared against what actually landed in the target's own
 * transcript as a real user turn. Pure, no I/O, same contract as the two
 * python functions it mirrors.
 */
function normalizeForDeliveryMatch(text) {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const guarded = normalized.startsWith('/') ? ` ${normalized}` : normalized;
  return guarded.trim();
}

/**
 * SMO-M31/9b: the decision `pollForDeliveryEvidence` below reduces to,
 * pulled out as a pure function so a unit check can hit every branch
 * without a fake pty or session (card's own ask — this used to be
 * inlined). `signal` is whichever ONE evidence kind the poll loop actually
 * observed before giving up; `queuedCount` is the target's `inFlight.queued`
 * (read once more only when `signal` is `'timeout'`), used only to tell
 * the caller "still queued, not lost" instead of a flat, indistinguishable
 * failure.
 *
 * SMO-M35/A: `'queued_seen'` is a THIRD accepted evidence kind, alongside
 * `state_working`/`message_matched` -- `tailQueuedPrompts` found the sent
 * text as a `queued_command` attachment or `queue-operation` line. This is
 * real delivery evidence even though the text will never become its own
 * `type: "user"` turn (see `tailQueuedPrompts`'s own docstring for why).
 */
function decideDeliveryOutcome(signal, queuedCount) {
  if (signal === 'state_working' || signal === 'message_matched' || signal === 'queued_seen') {
    return { delivered: true, evidence: signal };
  }
  return {
    delivered: false,
    evidence: 'no_evidence_within_timeout',
    queued: typeof queuedCount === 'number' && queuedCount > 0,
  };
}

/**
 * Card bullet 12, fixed by SMO-M31/9b (measured bug): a bare
 * `state === 'working'` snapshot is only real evidence when the target was
 * NOT already working before this message was sent — otherwise it was
 * already true before we typed anything, and proves nothing about THIS
 * message. Measured on a disposable test session: a message sent mid-turn
 * was reported `delivered: true` on the very first poll tick purely
 * because the target had already been `working` for its OWN unrelated
 * task; the message itself only landed ~60s later, once that task
 * finished and the CLI auto-submitted the queued paste.
 *
 * So when `opts.wasAlreadyWorking` is true: `state_working` is disabled as
 * evidence, the poll window widens to `deliveryPollQueuedTimeoutMs`
 * (adaptive cap), and the only evidence accepted is `message_matched` —
 * `lib/transcript.js`'s own `tailMessages` showing a user turn whose text
 * equals `normalizeForDeliveryMatch(opts.sentText)`, i.e. an ACTUAL
 * witness that the message became a real turn, not just "something
 * changed". Timeline growth alone is just the (cheap) trigger to go look;
 * it is not itself returned as evidence anymore.
 *
 * `opts.sentText`/`opts.transcriptPath` are optional for backward
 * compatibility with any future caller that has neither — in that case
 * timeline growth alone is accepted (the ORIGINAL, lighter-weight
 * behaviour), same as before this card.
 */
async function pollForDeliveryEvidence(stationDir, short, timelineBaselineBytes, opts = {}) {
  const { wasAlreadyWorking = false, sentText = null, transcriptPath = null } = opts;
  const timeoutMs = wasAlreadyWorking ? config.deliveryPollQueuedTimeoutMs : config.deliveryPollTimeoutMs;
  const deadline = Date.now() + timeoutMs;
  const timelinePath = path.join(jobDir(stationDir, short), 'timeline.jsonl');
  const wantedText = sentText !== null ? normalizeForDeliveryMatch(sentText) : null;

  while (Date.now() < deadline) {
    await sleep(config.deliveryPollIntervalMs);

    if (!wasAlreadyWorking) {
      try {
        const state = readJobState(stationDir, short);
        if (state && state.state === 'working') {
          return decideDeliveryOutcome('state_working', null);
        }
      } catch {
        // transient read error — try the timeline signal, keep polling either way
      }
    }

    let grew = false;
    try {
      const stat = fs.statSync(timelinePath);
      grew = stat.size > timelineBaselineBytes;
    } catch {
      grew = false; // file may not exist yet — not evidence either way
    }
    if (!grew) continue;

    if (wantedText && transcriptPath) {
      try {
        const recent = await tailMessages(transcriptPath, 6);
        if (recent.some((m) => m.type === 'user' && m.text === wantedText)) {
          return decideDeliveryOutcome('message_matched', null);
        }
      } catch {
        // transcript unreadable this tick — keep polling, try again next tick
      }

      // SMO-M35/A: `tailMessages` alone never sees a message absorbed
      // mid-turn (`"reason":"absorbed_mid_turn"` — see `tailQueuedPrompts`'s
      // own docstring for the measured transcript lines) — it structurally
      // never becomes a `type: "user"` turn. Check the queued/attachment
      // shape too before looping again.
      try {
        const queued = await tailQueuedPrompts(transcriptPath, 6);
        if (queued.some((q) => normalizeForDeliveryMatch(q.text) === wantedText)) {
          return decideDeliveryOutcome('queued_seen', null);
        }
      } catch {
        // transcript unreadable this tick — keep polling, try again next tick
      }
    } else {
      // No text to confirm against — fall back to the original signal.
      return decideDeliveryOutcome('message_matched', null);
    }
  }

  let queuedCount = null;
  try {
    const state = readJobState(stationDir, short);
    queuedCount = state && state.inFlight ? state.inFlight.queued : null;
  } catch {
    queuedCount = null;
  }
  return decideDeliveryOutcome('timeout', queuedCount);
}

/**
 * Top-level entry point for `POST /sessions/:station/:short/message`.
 * `targetName` MUST be the name read from a fresh `GET /sessions`-equivalent
 * call by the CALLER (server.js), never from the HTTP request body — card
 * bullet 11's own rule ("نام از GET /sessions ی همان لحظه می‌آید نه از
 * بدنه"), enforced one layer up so this module never even sees a body-
 * supplied name to accidentally trust.
 */
async function sendMessage({ claudeBin, stationDir, short, targetName, text }) {
  let targetState = null;
  try {
    targetState = readJobState(stationDir, short);
  } catch (err) {
    return { delivered: false, reason: `could not read target state: ${err.message}` };
  }

  const permissionMode = extractPermissionMode(targetState && targetState.respawnFlags);

  // SMO-M31/9b: this one-shot `claude -p` + SendMessage path has the SAME
  // "already working" ambiguity the attach path had (`handleMessageViaAttach`
  // in server.js) — the target may be mid-turn on its own unrelated work
  // when this is called, so the same `wasAlreadyWorking` gate applies here too.
  const wasAlreadyWorking = !!(targetState && targetState.state === 'working');
  const transcriptPath = (targetState && targetState.linkScanPath) || null;

  const baselineBytes = timelineBaselineBytes(stationDir, short);

  const filePath = writeSecretTempFile('session-console-message', text);
  try {
    const prompt = config.messengerPromptTemplate(filePath, targetName);
    const result = await runMessenger(claudeBin, stationDir, prompt, permissionMode);
    if (!result.ok) {
      return { delivered: false, reason: result.error, quota: result.quota || null };
    }

    const delivery = await pollForDeliveryEvidence(stationDir, short, baselineBytes, {
      wasAlreadyWorking,
      sentText: text,
      transcriptPath,
    });
    return {
      delivered: delivery.delivered,
      evidence: delivery.evidence,
      queued: delivery.queued,
      messengerStdout: result.stdout.slice(0, 2000),
    };
  } finally {
    removeTempFile(filePath);
  }
}

module.exports = {
  sendMessage,
  extractPermissionMode,
  pollForDeliveryEvidence,
  timelineBaselineBytes,
  normalizeForDeliveryMatch,
  decideDeliveryOutcome,
};
