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
 * SMO-M31/9c: pure decision for `server.js`'s `handleMessageViaAttach`
 * own "no live pid" branch — pulled out, same posture as this module's
 * own `hasValidRespawnFlags`/`computeWakeArgs`, so a unit check can prove
 * every branch without a fake pty/session.
 *
 * `handleWake`'s own rule 7 (`POST .../wake`) requires a human-supplied
 * `confirmNoProcess` before resuming a `blocked` session — a consent gate
 * against ITS OWN enrichment racing a session that might still be alive,
 * nothing to do with an open question. `handleMessageViaAttach` has no
 * such body field and needs none for a DIFFERENT reason: by the time this
 * function is called, the caller has already checked `state.block` for an
 * open `AskUserQuestion` and rejected with `question_open` if one exists —
 * that was the SOLE ambiguity the old `target.state === 'blocked' ⇒ 409
 * session_blocked_needs_wake` short-circuit existed to guard ("stuck on a
 * prompt" vs "genuinely idle"), and it cannot be real here: with no pid
 * there is no live process left to be stuck on anything.
 *
 * `hasOpenQuestion` is STILL an explicit parameter rather than assumed
 * false — never inferred from caller order — so this function stays
 * correct on its own even if some future caller reaches it before that
 * earlier check runs. A `blocked` (or any other wakeable) state with no
 * open question is routed exactly like `stopped`/`done`/`failed`: wake,
 * then deliver.
 */
function decideNotRunningRoute(targetState, hasOpenQuestion, wakeableStates) {
  if (hasOpenQuestion) {
    return { route: 'reject', error: 'question_open' };
  }
  if (!wakeableStates.has(targetState)) {
    return { route: 'reject', error: 'not_wakeable' };
  }
  return { route: 'wake' };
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
 * Returns the flags to use for `claude --bg --resume` (mode 2):
 * stripped of `--remote-control` when `rcMode === 'off'`, original when
 * `rcMode === 'on'`.
 *
 * Mode 1 (`claude respawn`) is ALWAYS tried first regardless of RC —
 * per the CLAUDE.md machine rule: for a stopped session on the same account
 * `claude respawn <id>` is required; `--bg --resume` on the same account
 * creates an empty copy, not a continuation. Mode 1 replays state.json's
 * flags verbatim (no way to strip RC there), but that is acceptable:
 * the RC flag in the WOKEN session comes from its original spawn, not from
 * this call — the NEXT successor spawned from that session will have RC
 * stripped by `lib/successor.js`'s own `applyRcPolicy`.
 *
 * Mode 2 is only reached on a non-quota failure from mode 1; at that point
 * we pass `cleanFlags` so the resume also starts without RC.
 *
 * Returns `{ cleanFlags: Array }`.
 */
function computeWakeArgs(respawnFlags, rcMode) {
  if (rcMode === 'on') {
    return { cleanFlags: respawnFlags };
  }
  return { cleanFlags: stripRemoteControl(respawnFlags || []) };
}

/**
 * Orchestrates the card's two-path command choice. Mode 1 (`claude respawn`)
 * always first — required by the CLAUDE.md machine rule for stopped sessions on
 * the same account; `--bg --resume` on the same account makes an empty copy.
 * Falls back to mode 2 ONLY on a non-quota non-zero exit from mode 1.
 *
 * SMO-M30: mode 2 receives `cleanFlags` (RC stripped when policy is 'off').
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
  const { cleanFlags } = computeWakeArgs(respawnFlags, remoteControlMode);

  const respawnResult = await spawnRespawn(claudeBin, stationDir, short);
  if (respawnResult.ok) {
    return { ok: true, path: 'respawn', stdout: respawnResult.stdout, stderr: respawnResult.stderr };
  }
  if (respawnResult.error === 'station_quota_exhausted') {
    return respawnResult;
  }

  if (!cwd || !sessionId) {
    return { ok: false, error: 'missing_respawn_flags' };
  }

  const resumeResult = await spawnResumeFallback(claudeBin, stationDir, cwd, sessionId, cleanFlags);
  if (resumeResult.ok) {
    return { ok: true, path: 'resume', stdout: resumeResult.stdout, stderr: resumeResult.stderr };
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
  decideNotRunningRoute,
  spawnRespawn,
  spawnResumeFallback,
  computeWakeArgs,
  attemptWake,
  pollForWakeEvidence,
};
