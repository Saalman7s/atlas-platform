'use strict';

const { spawn } = require('node:child_process');
const { buildChains } = require('./chains');
const { detectQuotaExhaustion } = require('./quota');
const { chainNamePattern, successorSpawnTimeoutMs } = require('../config');

/** `(<CODE>-M<n>)` → `(<CODE>-M<n+1>)`, preserving the ORIGINAL case of the
 * code as it appears in the session's own name (not `chain.code`, which
 * `lib/chains.js` always uppercases for grouping) — the only string this
 * service ever synthesizes (card's own words, DESIGN.md §۴-۱ step ۴). */
function nextName(name) {
  const match = chainNamePattern.exec(name);
  if (!match) return null;
  const n = Number(match[2]);
  return name.slice(0, match.index) + `(${match[1]}-M${n + 1})`;
}

/** Copies `respawnFlags` verbatim except the single element right after
 * `-n`, which becomes `newName`. Returns `null` if `-n` is missing —
 * caller turns that into 409, never a guess (card's 🔴 rule). */
function substituteName(respawnFlags, newName) {
  const idx = respawnFlags.indexOf('-n');
  if (idx === -1 || idx + 1 >= respawnFlags.length) return null;
  const copy = respawnFlags.slice();
  copy[idx + 1] = newName;
  return copy;
}

// Card bullet 13's "سنجیده" parenthetical — `--permission-mode`, `-n`,
// `--remote-control`, `--model` — describes the TYPICAL shape of a real
// manager's `respawnFlags` (every one spawned via the CLAUDE.md pattern
// carries all four); it is NOT the card's hard validation rule. That rule
// (bullet 14) is narrower: "respawnFlags خالی/ناموجود بود ⇒ 409" — empty or
// missing, full stop. A minimal test session started with just
// `claude --bg -n "<name>" -- "..."` (the card's OWN literal `test:` line
// for building `TST-M1`) has `respawnFlags: ["-n", "<name>"]` and nothing
// else — valid and must succeed. `-n` is the one flag this module actually
// has to find (to substitute the new name); nothing else is required to
// be present, and everything else is always copied through verbatim.

/**
 * DESIGN.md §۴-۱, steps ۱–۴: find the chain's live self, verify its
 * `respawnFlags` carry everything a successor needs, and compute the new
 * name. Returns `{ ok: false, error: 'no_such_chain' | 'missing_respawn_flags' }`
 * or `{ ok: true, station, stationDir, cwd, flags, newName, selfShortId }`.
 * Never spawns anything itself — `spawnSuccessor` below does that, only
 * after the caller (server.js) has the approval decision (card's step ۶,
 * which this service does not and cannot make: it has no database, no
 * `PermissionGrant` — that check lives in the app, card ۲۹/۳۰'s own
 * `apps/smart-org/lib/console/auth/capabilities.ts`).
 */
function planSuccessor(sessions, stations, code) {
  const chains = buildChains(sessions, stations);
  const chain = chains.find((c) => c.code === code.toUpperCase());
  if (!chain || !chain.self) {
    return { ok: false, error: 'no_such_chain' };
  }

  const self = chain.self;
  const respawnFlags = self.respawnFlags;
  if (!Array.isArray(respawnFlags) || respawnFlags.length === 0) {
    return { ok: false, error: 'missing_respawn_flags' };
  }

  const newName = nextName(self.name || '');
  if (!newName) {
    return { ok: false, error: 'missing_respawn_flags' };
  }

  const flags = substituteName(respawnFlags, newName);
  if (!flags) {
    return { ok: false, error: 'missing_respawn_flags' };
  }

  if (!self.cwd) {
    return { ok: false, error: 'missing_respawn_flags' };
  }
  const stationDir = stations.get(self.station);
  if (!stationDir) {
    return { ok: false, error: 'missing_respawn_flags' };
  }

  return {
    ok: true,
    station: self.station,
    stationDir,
    cwd: self.cwd,
    flags,
    newName,
    selfShortId: self.id,
  };
}

/**
 * `claude --bg <flags with substituted name> -- <fixed prompt argv>`.
 * `promptArgv` is ALWAYS the fixed template from `config.js`
 * (`successorPromptTemplate`), never user text (card's 🔴 rule / `pass:`
 * grep check) — the user's real first-turn text lives in the temp file
 * that template's path points at.
 */
function spawnSuccessor(claudeBin, stationDir, cwd, flags, promptArgv) {
  return new Promise((resolve) => {
    const args = ['--bg', ...flags, '--', promptArgv];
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
      resolve({ ok: false, error: `claude --bg timed out after ${successorSpawnTimeoutMs}ms` });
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
        resolve({ ok: false, error: `claude --bg exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      const idMatch = /\b([0-9a-f]{8})\b/.exec(stdout);
      resolve({ ok: true, stdout, stderr, shortId: idMatch ? idMatch[1] : null });
    });
  });
}

module.exports = { planSuccessor, spawnSuccessor, nextName, substituteName };
