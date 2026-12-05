'use strict';

const { listAgents } = require('./claude-cli');
const { readJobState } = require('./session-state');
const { assertContains } = require('./path-guard');
const { readContextTokens } = require('./context-tokens');
const { effectiveActivity } = require('./effective-activity');
const { isAppServerDir, listGapcodeAgents } = require('./gapcode');

/**
 * `GET /sessions`'s logic: for every station, `claude agents --json --all`
 * + enrich each `background` row with `jobs/<id>/state.json`'s `state`,
 * `detail`, `tokens` (DESIGN.md §۴), plus `contextTokens` (SMO-M36/C) and `busy`/`lastActivityAt`
 * (SMO-M36/E1, `lib/effective-activity.js`). A station that errors becomes ONE
 * `{station, error}` row and does NOT stop the others — card 21's lesson,
 * carried over from start-stations.sh's `|| overall_rc=1` fix into this
 * service's own `must:` list.
 *
 * `claudeBin` is the already-X_OK-checked `CLAUDE_RUNNER_BIN` value;
 * `stations` is the `Map<key, dir>` from lib/stations.js.
 */
async function listAllSessions(claudeBin, stations) {
  const rows = [];
  const results = await Promise.all(
    Array.from(stations.entries()).map(async ([station, dir]) => {
      const result = isAppServerDir(dir) ? await listGapcodeAgents(dir) : await listAgents(claudeBin, dir);
      return { station, dir, result };
    })
  );

  for (const { station, dir, result } of results) {
    if (!result.ok) {
      rows.push({ station, error: result.error });
      continue;
    }
    for (const agent of result.agents) {
      const row = { ...agent, station };
      // Only `background` sessions have an `id` / job directory
      // (DESIGN.md §۲: "id/state فقط برای background"); `interactive`
      // sessions have nothing under jobs/ to enrich from.
      if (!['gapcode', 'codex'].includes(agent.backend) && agent.kind === 'background' && typeof agent.id === 'string') {
        try {
          const state = readJobState(dir, agent.id);
          if (state) {
            if (state.state !== undefined) row.state = state.state;
            if (state.detail !== undefined) row.detail = state.detail;
            if (state.tokens !== undefined) row.tokens = state.tokens;
            // The daemon's live status is newer than state.json during an
            // active turn. In particular, a resumed job can still have a
            // persisted `blocked` state until its next state write; don't let
            // that stale value make the panel show a question while Claude is
            // actively running.
            const liveBusy = agent.status === 'busy';
            if (liveBusy && row.state === 'blocked') row.state = 'working';
            // SMO-M36/E1: own state OR a fresh in-flight subagent/bash/monitor
            // ⇒ busy; `lastActivityAt` = state.json `updatedAt` (epoch ms) for
            // the sidebar's «آخرین فعالیت» sort and 5-day archive rule.
            const activity = effectiveActivity(state);
            row.busy = activity.busy || liveBusy;
            if (activity.lastActivityAt !== null) row.lastActivityAt = activity.lastActivityAt;
            // SMO-M36/C: `tokens` is NOT the context size (measured, see
            // lib/context-tokens.js); `contextTokens` is, from the
            // transcript's tail. Same station-containment guard as the
            // /transcript route; any failure ⇒ field simply absent.
            if (typeof state.linkScanPath === 'string') {
              let safePath = null;
              try {
                safePath = assertContains(dir, state.linkScanPath);
              } catch {
                safePath = null;
              }
              const ctx = safePath ? readContextTokens(safePath) : undefined;
              if (ctx !== undefined) row.contextTokens = ctx;
            }
          }
        } catch (err) {
          // Enrichment failing (corrupt/oversized state.json for ONE job)
          // must not take the whole station's row list down — same
          // isolation principle as a whole station erroring, just scoped
          // to one row. The row still carries whatever `claude agents`
          // itself gave us, plus a note of what enrichment failed.
          row.enrichError = err.message;
        }
      }
      rows.push(row);
    }
  }
  return rows;
}

module.exports = { listAllSessions };
