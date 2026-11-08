'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { assertContains, safeJoin } = require('./path-guard');
const { jobDir } = require('./session-state');
const { stopSession } = require('./stop');
const { applyRcPolicy } = require('./successor');
const { detectQuotaExhaustion, isQuotaDetail } = require('./quota');
const { remoteControlMode, successorSpawnTimeoutMs } = require('../config');

/**
 * SMO-M36 (STATION_MOVE_PACK.md) card m2 — moving a manager session
 * between stations of the SAME console instance: `stop` → make sure the
 * transcript exists on the target → `resume` there → archive the old job
 * dir, in that order and no other (Decision 5). A wrong order loses or
 * forks a session, so every step here either fully succeeds before the
 * next one runs, or returns an honest `ok:false` and leaves whatever was
 * already true on disk alone — never a guess, never a partial cleanup.
 */

// ── small local helpers ───────────────────────────────────────────────────

/** Same shape as `lib/effective-activity.js`'s own un-exported `toEpochMs`
 * (not reusable from here — that file is outside this card's paths) —
 * accepts either an epoch-ms number or an ISO timestamp string, returns
 * `null` for anything else so callers never compare against `NaN`. */
function toEpochMs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value) {
    const ms = Date.parse(value);
    if (Number.isFinite(ms)) return ms;
  }
  return null;
}

// ── Decision 3 — movability ────────────────────────────────────────────────

/**
 * Pure. `{state, detail, startedAt, stopped}` is the caller's own
 * composed row (never a raw `state.json` — that object has no `stopped`
 * field; see this card's survey notes), `subagents` the array
 * `lib/subagents.js`'s `extractSubagents` returns (or `undefined`/`[]`
 * when there is none yet).
 *
 * `stopped === true` is honoured as an independent, authoritative signal
 * alongside `state === 'stopped'` — a caller may know a session is
 * stopped (it just called `stopSession` itself) before a re-read of
 * `claude agents --json --all` has caught up to that fact, and a stale
 * `state` string must never re-open the `working`/`blocked` branches for
 * a session that is provably no longer running.
 *
 * Order (Decision 3, exactly four outcomes):
 *   1. `working` (and not already known-stopped) ⇒ `{ok:false,
 *      reason:'working'}`.
 *   2. `blocked` with a quota `detail` ⇒ movable now, subagents check
 *      skipped entirely (same account ⇒ they cannot progress anyway).
 *   3. `blocked` with any other detail (question/permission) ⇒
 *      `{ok:false, reason:'blocked'}`.
 *   4. everything else (idle/done/stopped/failed, or `stopped===true`
 *      overriding a stale `state`) ⇒ movable UNLESS a subagent is still
 *      `status==='running'` with `at >= startedAt` ⇒ `{ok:false,
 *      reason:'subagents_running'}` (a subagent killed by an earlier stop
 *      stays `running` in the transcript forever — measured, O1 — so only
 *      ones launched at/after THIS move attempt's own `startedAt` count).
 */
function movability({ state, detail, startedAt, stopped } = {}, subagents) {
  const knownStopped = stopped === true;
  const quotaBlocked = state === 'blocked' && isQuotaDetail(detail);

  if (!knownStopped && !quotaBlocked) {
    if (state === 'working') return { ok: false, reason: 'working' };
    if (state === 'blocked') return { ok: false, reason: 'blocked' };
  }

  if (quotaBlocked) {
    return { ok: true };
  }

  const start = toEpochMs(startedAt) ?? 0;
  const list = Array.isArray(subagents) ? subagents : [];
  const stillRunning = list.some((entry) => {
    if (!entry || entry.status !== 'running') return false;
    const at = toEpochMs(entry.at);
    return at === null || at >= start;
  });
  if (stillRunning) {
    return { ok: false, reason: 'subagents_running' };
  }

  return { ok: true };
}

// ── Decision 5, step 2 — make sure the transcript exists on the target ────

/**
 * `fromDir`/`toDir` are both station `CLAUDE_CONFIG_DIR`s. `linkScanPath`
 * is the source job's own `state.json` `linkScanPath` (absolute path to
 * `<fromDir>/projects/<slug>/<sessionId>.jsonl`); `sessionId` names the
 * sibling `<slug>/<sessionId>/` subagent-transcript directory, when one
 * exists.
 *
 * O3: when `realpath(fromDir) === realpath(toDir)` (saeed's three
 * accounts share one `projects/` by symlink), there is nothing to copy —
 * resolves `{ok:true, copied:false}` immediately, without even looking at
 * `linkScanPath`.
 *
 * Otherwise: `linkScanPath` is asserted to stay inside `fromDir`
 * (`path-guard.js`'s `assertContains` — never follow a path outside the
 * source station, however it got into `state.json`), the same relative
 * `projects/<slug>/...` suffix is recreated under `toDir`, and the
 * `.jsonl` (plus the `<sessionId>/` subagent dir, if present) is copied —
 * per FILE, never overwriting one that is already newer on the target
 * (a previous, more complete copy must never be clobbered by a stale
 * retry).
 *
 * Resolves `{ok:true, copied}` or `{ok:false, error}` — never throws.
 */
async function ensureTranscript(fromDir, toDir, linkScanPath, sessionId) {
  try {
    let fromReal;
    let toReal;
    try {
      fromReal = fs.realpathSync(fromDir);
      toReal = fs.realpathSync(toDir);
    } catch (err) {
      return { ok: false, error: `could not resolve station dir: ${err.message}` };
    }

    if (fromReal === toReal) {
      return { ok: true, copied: false };
    }

    if (typeof linkScanPath !== 'string' || !linkScanPath) {
      return { ok: false, error: 'missing_transcript_path' };
    }

    let safeSourcePath;
    try {
      safeSourcePath = assertContains(fromDir, linkScanPath);
    } catch (err) {
      return { ok: false, error: err.message };
    }

    const relPath = path.relative(path.resolve(fromDir), safeSourcePath);
    if (relPath.startsWith('..') || path.isAbsolute(relPath)) {
      // assertContains already guarantees this, but a relative path that
      // somehow still escapes is exactly the "even if it did" case that
      // module's own comment describes — never trust a single layer.
      return { ok: false, error: `transcript path "${relPath}" escapes station dir` };
    }

    const targetJsonlPath = path.join(toDir, relPath);
    const targetSlugDir = path.dirname(targetJsonlPath);
    fs.mkdirSync(targetSlugDir, { recursive: true });

    const copiedFiles = [];

    if (shouldCopyFile(safeSourcePath, targetJsonlPath)) {
      fs.copyFileSync(safeSourcePath, targetJsonlPath);
      copiedFiles.push(targetJsonlPath);
    }

    if (typeof sessionId === 'string' && sessionId) {
      const sourceSubagentsDir = path.join(path.dirname(safeSourcePath), sessionId);
      if (fs.existsSync(sourceSubagentsDir)) {
        const targetSubagentsDir = path.join(targetSlugDir, sessionId);
        fs.cpSync(sourceSubagentsDir, targetSubagentsDir, {
          recursive: true,
          filter: (src, dest) => shouldCopyEntry(src, dest),
        });
        copiedFiles.push(targetSubagentsDir);
      }
    }

    return { ok: true, copied: copiedFiles.length > 0, paths: copiedFiles };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/** Never overwrite a target file that is already newer (or exactly as
 * new) than the source — a stale retry must not clobber a more complete
 * prior copy. `dest` not existing yet is the normal first-copy case. */
function shouldCopyFile(src, dest) {
  let srcStat;
  try {
    srcStat = fs.statSync(src);
  } catch {
    return false;
  }
  let destStat;
  try {
    destStat = fs.statSync(dest);
  } catch {
    return true;
  }
  return srcStat.mtimeMs > destStat.mtimeMs;
}

/** `fs.cpSync`'s per-entry filter: directories are always let through so
 * traversal continues into them; files get the same never-overwrite-newer
 * rule as `shouldCopyFile`. */
function shouldCopyEntry(src, dest) {
  let srcStat;
  try {
    srcStat = fs.statSync(src);
  } catch {
    return false;
  }
  if (srcStat.isDirectory()) return true;
  return shouldCopyFile(src, dest);
}

// ── Decision 5, step 3 — resume on the target station ─────────────────────

/**
 * `claude --bg --resume <sessionId> <respawnFlags through applyRcPolicy>
 * -- <continuePrompt>`, spawned with `CLAUDE_CONFIG_DIR=toDir` — the exact
 * shape `/home/saeed/.claude-zeynali/move-self-0c578921.sh` ran by hand,
 * plus the trailing `-- <prompt>` that script's own O2 note says a bare
 * resume is missing (which is why that move came back `idle — send a
 * prompt to start`).
 *
 * `idle` is computed from stdout the same way O2 measured it live — the
 * CLI's own help text also allows a resume to "start a copy and say so"
 * (a new session id) instead of truly resuming the old one, so `shortId`
 * is parsed fresh from this call's own stdout, never assumed to be the
 * short id the caller already had.
 *
 * Quota exhaustion on either stream ⇒ `{ok:false, error:
 * 'station_quota_exhausted', quota}`, same shape `spawnSuccessor` already
 * uses for this condition.
 */
function resumeOnStation(claudeBin, toDir, cwd, sessionId, respawnFlags, continuePrompt) {
  return new Promise((resolve) => {
    if (typeof sessionId !== 'string' || !sessionId) {
      resolve({ ok: false, error: 'missing_session_id' });
      return;
    }
    if (typeof cwd !== 'string' || !cwd) {
      resolve({ ok: false, error: 'missing_cwd' });
      return;
    }

    const flags = applyRcPolicy(Array.isArray(respawnFlags) ? respawnFlags : [], remoteControlMode);
    const args = ['--bg', '--resume', sessionId, ...flags, '--', continuePrompt];

    let child;
    try {
      child = spawn(claudeBin, args, {
        cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, CLAUDE_CONFIG_DIR: toDir },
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
      resolve({ ok: false, error: `claude --bg --resume timed out after ${successorSpawnTimeoutMs}ms` });
    }, successorSpawnTimeoutMs);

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
      const idMatch = /\b([0-9a-f]{8})\b/.exec(stdout);
      const idle = /idle\s*[—-]\s*send a prompt/i.test(stdout);
      resolve({ ok: true, shortId: idMatch ? idMatch[1] : null, idle });
    });
  });
}

// ── Decision 5, step 4 — archive the old job dir ───────────────────────────

/**
 * `rename`s `<fromDir>/jobs/<short>` to `<fromDir>/jobs-moved/<short>-
 * <epochMs>` — never deletes, never `claude rm` (ETB-M14's own lesson:
 * leaving the stopped copy under `jobs/` shows it beside the live one in
 * the panel). Both the source and the target path go through
 * `lib/session-state.js`'s `jobDir`/`path-guard.js`'s `safeJoin`
 * respectively — `short` is validated by the caller's own regex before
 * this is ever reached, this is the second, defense-in-depth layer, same
 * posture as every other use of that module in this service.
 */
function archiveJob(fromDir, short) {
  return new Promise((resolve) => {
    try {
      const source = jobDir(fromDir, short);
      if (!fs.existsSync(source)) {
        resolve({ ok: false, error: `job dir not found: ${source}` });
        return;
      }
      const movedRoot = safeJoin(fromDir, 'jobs-moved');
      fs.mkdirSync(movedRoot, { recursive: true });
      const target = safeJoin(fromDir, 'jobs-moved', `${short}-${Date.now()}`);
      fs.renameSync(source, target);
      resolve({ ok: true, target });
    } catch (err) {
      resolve({ ok: false, error: err.message });
    }
  });
}

// ── Decision 5 — the whole sequence ────────────────────────────────────────

/**
 * `row` is the lightweight listing row (`claude agents --json --all`
 * shape — the only place the short id `row.id` lives; `state.json` never
 * stores its own directory name). `state` is the source job's full
 * `state.json` object (`.state`, `.sessionId`, `.cwd`, `.respawnFlags`,
 * `.linkScanPath`) — already read by the caller, never re-read here.
 *
 * Stop is skipped when `state.state === 'stopped'` (Decision 5's own
 * words); every later step still runs — a session already stopped before
 * the move still needs its transcript ensured, resumed and archived.
 *
 * On any failure before resume succeeds, the old job dir is left
 * completely alone (no archive) and the response carries
 * `stoppedOnly: true` whenever the source has already been stopped (by
 * this call or earlier) so the caller knows a plain re-resume on the
 * SAME station, not a second move attempt, is the recovery path.
 */
async function moveSession({ claudeBin, stations, from, to, row, state, continuePrompt }) {
  try {
    const fromDir = stations instanceof Map ? stations.get(from) : undefined;
    const toDir = stations instanceof Map ? stations.get(to) : undefined;
    if (!fromDir) return { ok: false, error: 'unknown_source_station' };
    if (!toDir) return { ok: false, error: 'unknown_target_station' };

    const short = row && typeof row.id === 'string' ? row.id : null;
    if (!short) return { ok: false, error: 'missing_short_id' };

    const sessionId =
      (state && typeof state.sessionId === 'string' && state.sessionId) ||
      (row && typeof row.sessionId === 'string' && row.sessionId) ||
      null;
    if (!sessionId) return { ok: false, error: 'missing_session_id' };

    const cwd = (state && typeof state.cwd === 'string' && state.cwd) || (row && row.cwd) || null;
    if (!cwd) return { ok: false, error: 'missing_cwd' };

    const respawnFlags = state && state.respawnFlags;
    if (!Array.isArray(respawnFlags) || respawnFlags.length === 0) {
      return { ok: false, error: 'missing_respawn_flags' };
    }

    const alreadyStopped = Boolean(state && state.state === 'stopped');

    if (!alreadyStopped) {
      const stopResult = await stopSession(claudeBin, fromDir, short);
      if (!stopResult.ok) {
        return { ok: false, error: stopResult.error, quota: stopResult.quota };
      }
    }

    const linkScanPath = state && typeof state.linkScanPath === 'string' ? state.linkScanPath : null;
    const transcriptResult = await ensureTranscript(fromDir, toDir, linkScanPath, sessionId);
    if (!transcriptResult.ok) {
      return { ok: false, error: transcriptResult.error, stoppedOnly: true };
    }

    const resumeResult = await resumeOnStation(claudeBin, toDir, cwd, sessionId, respawnFlags, continuePrompt);
    if (!resumeResult.ok) {
      return { ok: false, error: resumeResult.error, quota: resumeResult.quota, stoppedOnly: true };
    }

    const archiveResult = await archiveJob(fromDir, short);
    if (!archiveResult.ok) {
      // Resume already succeeded — the session is alive on the target.
      // `stoppedOnly` would be a lie here (the move DID complete); the
      // archive failure is reported alongside a plain `ok:true` instead.
      return {
        ok: true,
        sessionId,
        shortId: resumeResult.shortId,
        idle: resumeResult.idle,
        archiveError: archiveResult.error,
      };
    }

    return { ok: true, sessionId, shortId: resumeResult.shortId, idle: resumeResult.idle };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// ── waitUntilMovable — 3 consecutive movable reads, like the shell script ──

const DEFAULT_WAIT_TIMEOUT_MS = 1_800_000; // 600 * 3s, same total budget as move-self-0c578921.sh
const DEFAULT_WAIT_INTERVAL_MS = 3_000;
const CONSECUTIVE_READS_REQUIRED = 3;

/**
 * `rowLoader(stationDir, short)` returns a Promise resolving to `null`
 * (job gone, or not yet readable — treated as "not movable this tick",
 * never a terminal error) or a `{state, detail, startedAt, stopped,
 * subagents}` object — the same shape `movability` takes, plus
 * `subagents` alongside it so this function can call `movability` without
 * the caller having to pre-split the two. `rowLoader` rejecting is
 * swallowed the same way (a transient read failure resets the streak, it
 * does not end the wait) — this function itself never rejects.
 *
 * Ported wait-loop idea: `/home/saeed/.claude-zeynali/move-self-0c578921.sh`
 * polled every 3s for up to 600 iterations, breaking only after 3
 * CONSECUTIVE non-`working` reads (a session can flicker through
 * `working` for one tick without actually being busy) — same cadence and
 * same consecutive-reads requirement here, now against the full
 * `movability` verdict instead of a bare `state !== working` check.
 */
function waitUntilMovable(stationDir, short, rowLoader, { timeoutMs, intervalMs } = {}) {
  const deadline =
    Date.now() + (Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : DEFAULT_WAIT_TIMEOUT_MS);
  const wait = Number.isFinite(intervalMs) && intervalMs > 0 ? intervalMs : DEFAULT_WAIT_INTERVAL_MS;

  return new Promise((resolve) => {
    let consecutiveOk = 0;

    function finishIfTimedOut() {
      if (Date.now() >= deadline) {
        resolve({ ok: false, reason: 'timeout' });
        return true;
      }
      return false;
    }

    function tick() {
      Promise.resolve()
        .then(() => rowLoader(stationDir, short))
        .then((loaded) => {
          let ok = false;
          if (loaded && typeof loaded === 'object') {
            const { subagents, ...rest } = loaded;
            ok = movability(rest, subagents).ok === true;
          }
          consecutiveOk = ok ? consecutiveOk + 1 : 0;

          if (consecutiveOk >= CONSECUTIVE_READS_REQUIRED) {
            resolve({ ok: true });
            return;
          }
          if (finishIfTimedOut()) return;
          setTimeout(tick, wait);
        })
        .catch(() => {
          consecutiveOk = 0;
          if (finishIfTimedOut()) return;
          setTimeout(tick, wait);
        });
    }

    tick();
  });
}

module.exports = {
  movability,
  ensureTranscript,
  resumeOnStation,
  archiveJob,
  moveSession,
  waitUntilMovable,
};
