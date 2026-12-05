'use strict';

const { spawn } = require('node:child_process');
const { buildChains, enrichWithJobState } = require('./chains');
const { detectQuotaExhaustion } = require('./quota');
const { chainNamePattern, successorSpawnTimeoutMs, remoteControlMode } = require('../config');
const { stripRemoteControl } = require('./strip-rc');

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
 * caller turns that into 409, never a guess (card's 🔴 rule).
 *
 * Card 55 bullet 12 ("نام، در هر جایی که هست"): the old name can ALSO
 * appear after `--remote-control`, in one of two shapes —
 * `--remote-control=<oldName>` (one token) or `--remote-control`
 * followed by `<oldName>` in the NEXT token. Both get the same
 * substitution `-n` gets. 🔴 But a real sample measured on this machine
 * (`lib/wake.js:94-96`) has `--remote-control` with NO value at all,
 * immediately followed by `--model` — that shape must come out
 * byte-identical, never patched with a guessed value. The check below
 * only ever touches a `--remote-control` token whose value is the exact
 * old name; anything else (valueless, or carrying something unrelated)
 * is left alone.
 *
 * SMO-M30: RC-name substitution only runs when `rcMode === 'on'`. When
 * RC is off, `--remote-control` tokens are stripped entirely by
 * `computeSuccessorFlags`, so there is no name there to substitute. */
function substituteName(respawnFlags, newName, rcMode) {
  const idx = respawnFlags.indexOf('-n');
  if (idx === -1 || idx + 1 >= respawnFlags.length) return null;
  const oldName = respawnFlags[idx + 1];
  const copy = respawnFlags.slice();
  copy[idx + 1] = newName;

  if (rcMode === 'on') {
    for (let i = 0; i < copy.length; i++) {
      const el = copy[i];
      if (typeof el !== 'string' || !el.startsWith('--remote-control')) continue;
      if (el === `--remote-control=${oldName}`) {
        copy[i] = `--remote-control=${newName}`;
      } else if (el === '--remote-control' && i + 1 < copy.length && copy[i + 1] === oldName) {
        copy[i + 1] = newName;
      }
      // else: valueless or carries something unrelated — never touched.
    }
  }

  return copy;
}

/**
 * SMO-M30: applies the RC policy to successor flags. Testable pure helper
 * used by `planSuccessor` (م‌۷ live-chain path) and exported so server.js
 * can apply the same policy on the م‌۸ closed-chain path after its own
 * `substituteName` call.
 *
 * When `rcMode === 'on'`: returns the flags array unchanged (RC is kept,
 * name already substituted by the caller's `substituteName`).
 * When `rcMode === 'off'`: strips all `--remote-control` tokens.
 */
function applyRcPolicy(flags, rcMode) {
  if (rcMode === 'on') return flags;
  return stripRemoteControl(flags);
}

/**
 * Card 55 bullet 11: recovers the `{topic}` half of a role's
 * `titleTemplate` (e.g. `"مدیر — پنل آتیلیس / {topic} (AAT-M{n})"`) from
 * the DEAD member's own current name — the one place a real topic string
 * exists on this path, since the successor HTTP body carries only
 * `prompt`, never a name/topic/cwd/model (card's 🔴 rule, bullet 13).
 * Builds a matching regex by escaping the template and turning its two
 * placeholders into capture/wildcard groups. Returns `null` (never a
 * guess) if there is no template, no dead name, or the dead name does not
 * actually match the role's own template (a role whose template changed
 * since that session was spawned, say) — caller falls back to the role's
 * `label`.
 */
function extractTopicFromDeadName(titleTemplate, deadMemberName) {
  if (typeof titleTemplate !== 'string' || !titleTemplate) return null;
  if (typeof deadMemberName !== 'string' || !deadMemberName) return null;
  const escaped = titleTemplate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = escaped.replace('\\{topic\\}', '(.+?)').replace('\\{n\\}', '\\d+');
  const match = new RegExp(`^${pattern}$`).exec(deadMemberName);
  return match ? match[1] : null;
}

/**
 * Card 55 bullets 9/11: "نامِ سشنِ تازه = همان قالب [titleTemplate] با
 * <کد> ی برگشته از claim" — `newCode` is `lib/ledger-claim.js`'s
 * `<PREFIX>-M<n>` string, never `nextName`'s own local increment on this
 * path. Returns `null` (never a half-built name) when there is no usable
 * template, no `-M<n>` suffix in `newCode`, or no topic to put in it —
 * caller falls back to `"<label> (<newCode>)"`.
 */
function buildClosedChainName(titleTemplate, newCode, topic) {
  if (typeof titleTemplate !== 'string' || !titleTemplate) return null;
  if (typeof topic !== 'string' || !topic) return null;
  const nMatch = /-M(\d+)$/.exec(newCode || '');
  if (!nMatch) return null;
  return titleTemplate.replace('{topic}', topic).replace('{n}', nMatch[1]);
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
 * or one of two `ok: true` shapes:
 *
 *   - live chain (م‌۷, unchanged): `{ ok: true, closedChain: false,
 *     station, stationDir, cwd, flags, newName, selfShortId }` — ready to
 *     spawn as-is, no ledger involved.
 *   - fully closed chain (م‌۸, new): `{ ok: true, closedChain: true,
 *     station, stationDir, cwd, respawnFlags, deadMemberName, roleCode }`
 *     — `flags`/`newName` are NOT computed here, because they depend on
 *     the brand-new code `lib/ledger-claim.js` has not been asked for
 *     yet. The caller (server.js) resolves the role's slug/title, calls
 *     `claimLedgerCode`, then finishes the job with `substituteName` and
 *     `buildClosedChainName`/`extractTopicFromDeadName` above — this
 *     function stays synchronous and never shells out, same contract as
 *     before.
 *
 * Never spawns anything itself — `spawnSuccessor` below does that, only
 * after the caller (server.js) has the approval decision (card's step ۶,
 * which this service does not and cannot make: it has no database, no
 * `PermissionGrant` — that check lives in the app, card ۲۹/۳۰'s own
 * `apps/smart-org/lib/console/auth/capabilities.ts`).
 *
 * A3 — optional `preferredStation` (4th arg, default `null`): when given
 * AND present in `stations`, the successor is spawned on THAT station
 * instead of the member's own. The panel (apps/smart-org) validates the
 * value against the caller instance's allowed list before sending it, so
 * this service only re-checks membership in its own closed-vocabulary
 * `STATIONS` map — never a pass-through. `cwd` stays the member's own
 * (the repo path is the same on every station of one instance); only the
 * `CLAUDE_CONFIG_DIR` (stationDir) moves. Unknown/omitted ⇒ today's
 * behavior, byte-for-bit.
 */
function planSuccessor(sessions, stations, code, preferredStation = null) {
  const chains = buildChains(sessions, stations);
  const chain = chains.find((c) => c.code === code.toUpperCase());
  if (!chain) {
    return { ok: false, error: 'no_such_chain' };
  }

  if (chain.self) {
    // م‌۷ — امروز: زنجیره‌ی زنده، همان رفتار قبلی، بی تماس با claim.
    const self = chain.self;
    const respawnFlags = self.respawnFlags;
    if (!Array.isArray(respawnFlags) || respawnFlags.length === 0) {
      return { ok: false, error: 'missing_respawn_flags' };
    }

    const newName = nextName(self.name || '');
    if (!newName) {
      return { ok: false, error: 'missing_respawn_flags' };
    }

    const rawFlags = substituteName(respawnFlags, newName, remoteControlMode);
    if (!rawFlags) {
      return { ok: false, error: 'missing_respawn_flags' };
    }
    const flags = applyRcPolicy(rawFlags, remoteControlMode);

    if (!self.cwd) {
      return { ok: false, error: 'missing_respawn_flags' };
    }
    // A3: ایستگاهِ دلخواه فقط وقتی در فهرست بسته‌ی ایستگاه‌های این سرویس
    // باشد اعمال می‌شود؛ وگرنه (و بی ورودی) رفتار امروز — ایستگاه خودِ عضو.
    const liveStationDir = preferredStation && stations.get(preferredStation);
    if (preferredStation && !liveStationDir) {
      return { ok: false, error: 'invalid_station' };
    }
    const stationDir = liveStationDir || stations.get(self.station);
    if (!stationDir) {
      return { ok: false, error: 'missing_respawn_flags' };
    }

    return {
      ok: true,
      closedChain: false,
      station: stationDir === liveStationDir ? preferredStation : self.station,
      stationDir,
      cwd: self.cwd,
      flags,
      newName,
      selfShortId: self.id,
    };
  }

  // م‌۸ — زنجیره‌ی تماماً بسته: `self` نبود (هیچ عضو زنده‌ای نیست، وگرنه
  // `chain.self` آن را می‌داشت). `respawnFlags`/`cwd` از `state.json` ی
  // تازه‌ترین عضو مرده خوانده می‌شود — `chain.members` همیشه
  // n-توصیفی (descending) مرتب است (`chains.js`'s own sort), پس اولین
  // عضو همان بزرگ‌ترین n است.
  if (!chain.members || chain.members.length === 0) {
    return { ok: false, error: 'no_such_chain' };
  }
  const newest = enrichWithJobState(chain.members[0], stations);
  const respawnFlags = newest.respawnFlags;
  if (!Array.isArray(respawnFlags) || respawnFlags.length === 0) {
    // 🔴 "هیچ عضوی respawnFlags ی غیرخالی نداشت ⇒ 409، هرگز حدس" —
    // تنها منبعِ respawnFlags ی این مسیر همین تازه‌ترین عضو است.
    return { ok: false, error: 'missing_respawn_flags' };
  }
  if (!newest.cwd) {
    return { ok: false, error: 'missing_respawn_flags' };
  }
  // A3: same rule as the live path — preferred station must be one of
  // this service's own configured stations; otherwise today's behavior.
  const closedStationDir = preferredStation && stations.get(preferredStation);
  if (preferredStation && !closedStationDir) {
    return { ok: false, error: 'invalid_station' };
  }
  const stationDir = closedStationDir || stations.get(newest.station);
  if (!stationDir) {
    return { ok: false, error: 'missing_respawn_flags' };
  }

  return {
    ok: true,
    closedChain: true,
    station: stationDir === closedStationDir ? preferredStation : newest.station,
    stationDir,
    cwd: newest.cwd,
    respawnFlags,
    deadMemberName: newest.name || '',
    roleCode: chain.code,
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

module.exports = {
  planSuccessor,
  spawnSuccessor,
  nextName,
  substituteName,
  applyRcPolicy,
  extractTopicFromDeadName,
  buildClosedChainName,
};
