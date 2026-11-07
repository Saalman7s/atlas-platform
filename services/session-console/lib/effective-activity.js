'use strict';

/**
 * SMO-M36/E1 — "is this session effectively working?" as a PURE function of
 * one `jobs/<id>/state.json` object (no fs, no clock read unless `now` is
 * omitted), so the panel row (`lib/sessions.js`) and the predecessor reaper
 * (E2, aatilis_ops) share one definition.
 *
 * Measured shape (1405-08-18, 176 jobs across zeynali/redman/saeed):
 *   inFlight: { tasks, queued, kinds: ['local_bash'|'monitor'|…], drainableMonitors }
 *   children: null (never seen non-null yet — handled as array OR object)
 *   updatedAt: ISO string, rewritten by the daemon on every state change.
 *
 * A manager whose own `state` is `done`/`idle` while a subagent, background
 * bash or monitor of its own is still in flight is BUSY — the case the card
 * is about.
 *
 * Staleness guard (beyond the card): `inFlight` is NOT cleared when a
 * process dies — measured, 8 `done` jobs carried `tasks: 1` with an
 * `updatedAt` 3-26 days old and no process. Counting those as busy would pin
 * dead sessions as «در حال کار» forever and keep them out of the archive.
 * So in-flight work only counts while `updatedAt` is younger than
 * `BUSY_STALE_MS` (default 6h, env `SESSION_CONSOLE_BUSY_STALE_MS`). A
 * missing/unparseable `updatedAt` ⇒ in-flight work cannot be proven fresh ⇒
 * not busy (own `state === 'working'` still is).
 *
 * `stopped`/`failed` are never busy: the daemon has no process there.
 */

const DEFAULT_BUSY_STALE_MS = 6 * 60 * 60 * 1000;

function busyStaleMs() {
  const raw = Number(process.env.SESSION_CONSOLE_BUSY_STALE_MS);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_BUSY_STALE_MS;
}

function toEpochMs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value) {
    const ms = Date.parse(value);
    if (Number.isFinite(ms)) return ms;
  }
  return null;
}

function positive(n) {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

/** true when `inFlight`/`children` say something of this session's own is still running. */
function hasInFlightWork(state) {
  const inFlight = state && typeof state.inFlight === 'object' ? state.inFlight : null;
  if (inFlight) {
    // `queued` = messages waiting for the next turn, not running work — a done/idle
    // manager with unread peer messages (EXC-M7: queued 4, tasks 0) is not busy.
    if (positive(inFlight.tasks)) return true;
    if (Array.isArray(inFlight.kinds) && inFlight.kinds.length > 0) return true;
  }
  const children = state ? state.children : null;
  if (Array.isArray(children)) return children.length > 0;
  if (children && typeof children === 'object') return Object.keys(children).length > 0;
  return false;
}

/**
 * @param {object|null} state parsed state.json
 * @param {number} [now] epoch ms (injectable for tests)
 * @returns {{ busy: boolean, lastActivityAt: number|null, reason: string }}
 *   `reason` ∈ self_working | in_flight | terminal | stale_in_flight | none
 */
function effectiveActivity(state, now = Date.now(), staleMs = busyStaleMs()) {
  if (!state || typeof state !== 'object') return { busy: false, lastActivityAt: null, reason: 'none' };
  const lastActivityAt = toEpochMs(state.updatedAt);
  if (state.state === 'stopped' || state.state === 'failed') {
    return { busy: false, lastActivityAt, reason: 'terminal' };
  }
  if (state.state === 'working') return { busy: true, lastActivityAt, reason: 'self_working' };
  if (!hasInFlightWork(state)) return { busy: false, lastActivityAt, reason: 'none' };
  if (lastActivityAt === null || now - lastActivityAt > staleMs) {
    return { busy: false, lastActivityAt, reason: 'stale_in_flight' };
  }
  return { busy: true, lastActivityAt, reason: 'in_flight' };
}

module.exports = { effectiveActivity, hasInFlightWork, DEFAULT_BUSY_STALE_MS };
