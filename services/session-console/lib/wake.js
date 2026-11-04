'use strict';

const { spawn } = require('node:child_process');
const { detectQuotaExhaustion } = require('./quota');
const { listAllSessions } = require('./sessions');
const {
  wakeSpawnTimeoutMs,
  wakeEvidencePollTimeoutMs,
  wakeEvidencePollIntervalMs,
  remoteControlMode,
} = require('../config');
const { stripRemoteControl, hasRemoteControl } = require('./strip-rc');

/**
 * Card 47's `must:` rule 9, same "never guess" spirit as `lib/successor.js`'s
 * own `missing_respawn_flags` guard (card 30's 🔴 rule, carried over
 * verbatim). Wake does NOT rewrite the name inside `respawnFlags` the way a
 * successor does (bullet "نام در فرمان دست نمی‌خورد") — but the card still
 * requires `-n` to be present as the sanity signal that this is a complete,
 * real respawn command and not a stub/corrupt job (an old job predating the
 * `-n` convention, or a hand-edited `state.json`, is exactly the case this
 * guard exists for).
 */
function hasValidRespawnFlags(respawnFlags) {
  return Array.isArray(respawnFlags) && respawnFlags.length > 0 && respawnFlags.includes('-n');
}

/**
 * Mode 1 (default path, card bullet "انتخاب فرمان" §1 — same linux account):
 * `<bin> respawn <short>`. Fixed two-element argv, never a third. Same
 * "resolve, never reject/throw" shape as `lib/stop.js`'s `stopSession` /
 * `lib/claude-cli.js`'s `listAgents` — one bad wake must not take the
 * request down with an unhandled rejection.
 */
function spawnRespawn(claudeBin, stationDir, short) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(claudeBin, ['respawn', short], {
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
      resolve({ ok: false, error: `claude respawn timed out after ${wakeSpawnTimeoutMs}ms` });
    }, wakeSpawnTimeoutMs);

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

      const quota = detectQuotaExhaustion(stderr) || detectQuotaExhaustion(stdout);
      if (quota) {
        resolve({ ok: false, error: 'station_quota_exhausted', quota });
        return;
      }
      if (code !== 0) {
        resolve({ ok: false, error: `claude respawn exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      resolve({ ok: true, stdout, stderr });
    });
  });
}

/**
 * Mode 2 (fallback, card bullet "انتخاب فرمان" §2 — ONLY when mode 1 returns
 * a non-zero exit): `<bin> --bg --resume <sessionId کامل> <...respawnFlags
 * عیناً...>`. 🔴 `respawnFlags` is copied through EXACTLY as read from
 * `state.json` by the caller — never rebuilt, reordered, or re-derived.
 * Measured on this machine (card's own citation): a real sample is
 * `["--permission-mode","bypassPermissions","-n","<name>","--remote-control","--model","opus"]`
 * where `--remote-control` carries no value and `--model` follows
 * immediately — any reconstruction that assumes `--remote-control` always
 * takes a value breaks this exact shape. `sessionId` must be the full UUID
 * (the caller's job to supply; this function never looks at `short`).
 */
function spawnResumeFallback(claudeBin, stationDir, cwd, sessionId, respawnFlags) {
  return new Promise((resolve) => {
    const args = ['--bg', '--resume', sessionId, ...respawnFlags];
    let child;
    try {
      child = spawn(claudeBin, args, {
        cwd,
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
      resolve({ ok: false, error: `claude --bg --resume timed out after ${wakeSpawnTimeoutMs}ms` });
    }, wakeSpawnTimeoutMs);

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

      const quota = detectQuotaExhaustion(stderr) || detectQuotaExhaustion(stdout);
      if (quota) {
        resolve({ ok: false, error: 'station_quota_exhausted', quota });
        return;
      }
      if (code !== 0) {
        resolve({ ok: false, error: `claude --bg --resume exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      resolve({ ok: true, stdout, stderr });
    });
  });
}

/**
 * SMO-M30: pure helper used by `attemptWake` and exported for unit tests.
 * Decides, given the job's `respawnFlags` and the configured RC mode,
 * whether to skip `claude respawn` (mode 1) and what flags to pass to
 * `claude --bg --resume` (mode 2).
 *
 * `claude respawn` replays state.json's flags verbatim — there is NO way
 * to strip `--remote-control` from that path (checked: `claude respawn
 * --help` offers no override flag). Therefore, when RC is off and the
 * stored flags contain `--remote-control`, we skip mode 1 entirely and
 * go straight to mode 2 with stripped flags. This is the decision the
 * card requires (SMO-M30 §3: "اگر نیست، وقتی RC خاموش است و respawnFlags
 * حاوی remote-control است، مستقیم mode 2 را با flags پاک‌شده بزن").
 *
 * Returns `{ skipRespawn: bool, cleanFlags: Array }` where:
 *   skipRespawn — when true, the caller must NOT try mode 1.
 *   cleanFlags  — the flags to pass to mode 2 (stripped when RC is off,
 *                 original when RC is on).
 */
function computeWakeArgs(respawnFlags, rcMode) {
  if (rcMode === 'on') {
    return { skipRespawn: false, cleanFlags: respawnFlags };
  }
  const cleanFlags = stripRemoteControl(respawnFlags || []);
  const skipRespawn = hasRemoteControl(respawnFlags || []);
  return { skipRespawn, cleanFlags };
}

/**
 * Orchestrates the card's two-path command choice. Mode 1 first, unless
 * SMO-M30's RC policy forces a skip (see `computeWakeArgs`). Falls back to
 * mode 2 on a non-zero exit from mode 1 that is NOT a quota failure.
 *
 * `cwd`/`sessionId` are only ever needed for the mode-2 fallback (mode 1
 * takes neither) and are validated lazily, right here, at the point they
 * are actually needed — never upfront, so an old job missing a `cwd` field
 * never blocks the mode-1 path that doesn't need it at all. Missing either
 * one when the fallback is actually required resolves the SAME
 * `missing_respawn_flags` error the caller's upfront `respawnFlags`/`-n`
 * check uses — same category of failure ("the respawn command I needed to
 * build is incomplete"), never guessed.
 */
async function attemptWake({ claudeBin, stationDir, short, cwd, sessionId, respawnFlags }) {
  const { skipRespawn, cleanFlags } = computeWakeArgs(respawnFlags, remoteControlMode);

  if (!skipRespawn) {
    const respawnResult = await spawnRespawn(claudeBin, stationDir, short);
    if (respawnResult.ok) {
      return { ok: true, path: 'respawn', stdout: respawnResult.stdout, stderr: respawnResult.stderr };
    }
    if (respawnResult.error === 'station_quota_exhausted') {
      return respawnResult;
    }
  }

  if (!cwd || !sessionId) {
    return { ok: false, error: 'missing_respawn_flags' };
  }

  const resumeResult = await spawnResumeFallback(claudeBin, stationDir, cwd, sessionId, cleanFlags);
  if (resumeResult.ok) {
    return { ok: true, path: skipRespawn ? 'resume_rc_off' : 'resume', stdout: resumeResult.stdout, stderr: resumeResult.stderr };
  }
  return resumeResult;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Card bullet "شاهد، نه ادعا" (card 30's own §12 lesson, carried over): a
 * successful spawn exit code is NOT proof the session came back — poll up
 * to `wakeEvidencePollTimeoutMs` for one of two independent signals, from a
 * FRESH `listAllSessions` each iteration (never a cache):
 *
 *   1. the row now carries a numeric `pid` (the strongest signal — a live
 *      process actually exists for this short id now, where the caller
 *      already proved it did NOT before calling this function);
 *   2. the job's own `state` moved away from the ORIGINAL pre-wake value
 *      and away from the two terminal values (`stopped`/`failed`) — e.g.
 *      `blocked` → `working`, or `done` → `working`.
 *
 * Returns `{ woken: true, state, pid }` only with one of those; otherwise
 * `{ woken: false, reason: 'no_evidence_within_timeout' }` — "شاید بالا
 * آمد" is never good enough, per the card's own wording.
 */
async function pollForWakeEvidence(claudeBin, stations, station, short, originalState) {
  const deadline = Date.now() + wakeEvidencePollTimeoutMs;

  while (Date.now() < deadline) {
    await sleep(wakeEvidencePollIntervalMs);

    let sessions;
    try {
      sessions = await listAllSessions(claudeBin, stations);
    } catch {
      continue; // transient — keep polling, the deadline is the real backstop
    }
    const row = sessions.find((s) => s.station === station && s.id === short);
    if (!row) continue;

    if (typeof row.pid === 'number') {
      return { woken: true, state: row.state, pid: row.pid };
    }
    if (row.state && row.state !== originalState && row.state !== 'stopped' && row.state !== 'failed') {
      return { woken: true, state: row.state, pid: row.pid ?? null };
    }
  }
  return { woken: false, reason: 'no_evidence_within_timeout' };
}

module.exports = {
  hasValidRespawnFlags,
  spawnRespawn,
  spawnResumeFallback,
  computeWakeArgs,
  attemptWake,
  pollForWakeEvidence,
};
