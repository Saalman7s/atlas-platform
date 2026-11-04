'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { writeSecretTempFile, removeTempFile } = require('./tempfile');
const { readJobState, jobDir } = require('./session-state');
const { detectQuotaExhaustion } = require('./quota');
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
 * Card bullet 12: "تا ۱۵ ثانیه `jobs/<short>/state.json` و `timeline.jsonl`
 * poll شوند؛ `delivered: true` فقط با شاهد (`state → working` یا سطر
 * تازه)." Two independent signals, either one is sufficient evidence —
 * card 27's own gate measurement found `state` alone unreliable at human
 * polling granularity for a fast exchange on an idle target (README's own
 * caveat), which is exactly why the timeline-growth check exists too.
 */
async function pollForDeliveryEvidence(stationDir, short, timelineBaselineBytes) {
  const deadline = Date.now() + config.deliveryPollTimeoutMs;
  const timelinePath = path.join(jobDir(stationDir, short), 'timeline.jsonl');

  while (Date.now() < deadline) {
    await sleep(config.deliveryPollIntervalMs);

    try {
      const state = readJobState(stationDir, short);
      if (state && state.state === 'working') {
        return { delivered: true, evidence: 'state_working' };
      }
    } catch {
      // transient read error — try the timeline signal, keep polling either way
    }

    try {
      const stat = fs.statSync(timelinePath);
      if (stat.size > timelineBaselineBytes) {
        return { delivered: true, evidence: 'timeline_grew' };
      }
    } catch {
      // file may not exist yet — not evidence either way
    }
  }
  return { delivered: false, evidence: 'no_evidence_within_timeout' };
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

  const baselineBytes = timelineBaselineBytes(stationDir, short);

  const filePath = writeSecretTempFile('session-console-message', text);
  try {
    const prompt = config.messengerPromptTemplate(filePath, targetName);
    const result = await runMessenger(claudeBin, stationDir, prompt, permissionMode);
    if (!result.ok) {
      return { delivered: false, reason: result.error, quota: result.quota || null };
    }

    const delivery = await pollForDeliveryEvidence(stationDir, short, baselineBytes);
    return {
      delivered: delivery.delivered,
      evidence: delivery.evidence,
      messengerStdout: result.stdout.slice(0, 2000),
    };
  } finally {
    removeTempFile(filePath);
  }
}

module.exports = { sendMessage, extractPermissionMode, pollForDeliveryEvidence, timelineBaselineBytes };
