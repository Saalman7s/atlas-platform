'use strict';

const { chainNamePattern, deadStates } = require('../config');
const { readJobState } = require('./session-state');

/**
 * `GET /chains`'s logic, ported from
 * aatilis_ops/tools/claude-sessions/role_addr.py (regex and `DEAD =
 * {stopped, failed}`) — generalised to find EVERY chain at once instead of
 * one named role, since this is a listing endpoint, not an address lookup.
 *
 * Card 27's `must:` is explicit that this module is shared, not
 * reimplemented by card 30 ("منطق را در یک ماژول بگذار تا ۳۰ دوباره
 * ننویسدش"): card 30 needs the exact same "which session is the live self
 * of this chain, and what are its respawnFlags/cwd" answer to build a
 * successor, so `buildChains` takes the already-enriched session rows
 * from `listAllSessions` (so it never re-shells out to `claude agents`)
 * and, for the live self of each chain ONLY, additionally reads
 * `state.json` for `respawnFlags` — the exact flags DESIGN.md §۴-۱ step ۲
 * says a successor must copy verbatim, never synthesized from HTTP input.
 *
 * `stations` is the `Map<key, dir>` from lib/stations.js, needed to
 * resolve a chain member's `station` back to its `CLAUDE_CONFIG_DIR` for
 * the `readJobState` call.
 */

/**
 * The read-`state.json`-for-`respawnFlags`/`cwd` enrichment, factored out
 * of `buildChains`'s loop (card 55 bullet م‌۸: "همان readJobState ی
 * chains.js، نه یک راه دوم") so it works on ANY member, not just a
 * chain's live self. `buildChains` below calls this for `liveSelf`;
 * `lib/successor.js`'s closed-chain path calls it again for the newest
 * DEAD member when no live self exists — same function, same shape of
 * answer, never a second implementation of the lookup.
 */
function enrichWithJobState(member, stations) {
  const enriched = { ...member };
  const dir = stations.get(member.station);
  if (dir && member.id) {
    try {
      const state = readJobState(dir, member.id);
      if (state) {
        enriched.respawnFlags = state.respawnFlags || null;
        enriched.cwd = state.cwd || enriched.cwd;
      }
    } catch (err) {
      enriched.respawnFlagsError = err.message;
    }
  }
  return enriched;
}

function buildChains(sessionRows, stations) {
  const byCode = new Map();

  for (const row of sessionRows) {
    if (row.error) continue; // a {station, error} row, not a session
    const match = chainNamePattern.exec(row.name || '');
    if (!match) continue;
    const code = match[1].toUpperCase();
    const n = Number(match[2]);
    if (!byCode.has(code)) byCode.set(code, []);
    byCode.get(code).push({
      station: row.station,
      id: row.id,
      sessionId: row.sessionId,
      name: row.name,
      cwd: row.cwd,
      state: row.state,
      n,
    });
  }

  const chains = [];
  for (const [code, members] of byCode) {
    members.sort((a, b) => b.n - a.n);
    const live = members.filter((m) => !deadStates.has(m.state));
    // role_addr.py's `max(live, key=lambda x: (x[0], x[1].get("startedAt",
    // 0)))`: largest n wins; `members` is already n-descending, so the
    // first live entry is exactly that session.
    const liveSelf = live[0] || null;

    const self = liveSelf ? enrichWithJobState(liveSelf, stations) : null;

    chains.push({ code, self, members });
  }

  chains.sort((a, b) => a.code.localeCompare(b.code));
  return chains;
}

module.exports = { buildChains, enrichWithJobState };
