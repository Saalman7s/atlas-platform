'use strict';

const fs = require('node:fs');

/**
 * Card 47's `copy:` line: ported VERBATIM from
 * `services/transcriber/server.js` lines 215-222's own `memAvailableMb()` —
 * `MemAvailable` from `/proc/meminfo`, never `os.freemem()`, which the card
 * calls out by name as lying on an LXC (it reports the cgroup's raw free
 * figure, not what the kernel's own reclaim accounting considers actually
 * available — this host's own `/proc/meminfo` is the source of truth the
 * kernel uses for its own OOM decisions).
 *
 * Returns `null` on a non-Linux host or if the file/field is unreadable —
 * the caller (`handleWake` in server.js) treats `null` the same as "below
 * the floor": this is a memory GATE for a process-spawning write verb on a
 * swapless, shared 20GB LXC (DESIGN.md's own T8/card's own 🔴 rationale:
 * one un-gated wake can OOM-kill a DIFFERENT manager's `next-server`, not
 * itself) — failing open on an unreadable number would defeat the point of
 * having a gate at all, same posture as `lib/kill-switch.js`'s own
 * fail-closed read error handling.
 */
function memAvailableMb() {
  let text;
  try {
    text = fs.readFileSync('/proc/meminfo', 'utf8');
  } catch {
    return null;
  }
  const match = text.match(/^MemAvailable:\s+(\d+)\s*kB/m);
  if (!match) return null;
  return Math.floor(Number(match[1]) / 1024);
}

module.exports = { memAvailableMb };
