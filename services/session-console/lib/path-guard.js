'use strict';

const path = require('node:path');

/**
 * 🔴 Card 27: "مسیر فایل با path.join روی مقدار فهرست سروری ساخته می‌شود و
 * پیش از خواندن با path.resolve چک می‌شود که زیر همان CLAUDE_CONFIG_DIR
 * بماند (ضد `..`)." — two independent layers against traversal:
 *
 *   1. `station` and `short` are validated against closed regexes BEFORE
 *      this function is ever called (config.js's `stationKeyPattern` /
 *      `shortIdPattern`), which already rejects anything containing `/`
 *      or `..`.
 *   2. This function is the second, defense-in-depth layer: even if a
 *      caller somehow reached this point with an unvalidated segment, the
 *      resolved path is checked to still be inside `baseDir` before being
 *      returned. Belt AND suspenders — regex alone is "should never
 *      happen", this is "even if it did".
 *
 * Returns the resolved absolute path, or throws if it would escape
 * `baseDir`. Never touches the filesystem itself (no stat/readdir) — the
 * caller decides what to do with the path, so a rejected path never
 * reaches an `ls`/`readFile` call, which is what the card's acceptance
 * test (item 4) actually checks for in the log.
 */
function safeJoin(baseDir, ...segments) {
  const base = path.resolve(baseDir);
  const target = path.resolve(base, ...segments);
  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error(`path "${target}" escapes base directory "${base}"`);
  }
  return target;
}

/**
 * Like `safeJoin`, but for a path that is already absolute (e.g.
 * `linkScanPath` read out of a job's own `state.json`) rather than one
 * built here from segments. Returns the resolved path if it is inside
 * `baseDir`, throws otherwise.
 */
function assertContains(baseDir, absolutePath) {
  const base = path.resolve(baseDir);
  const target = path.resolve(absolutePath);
  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error(`path "${target}" escapes base directory "${base}"`);
  }
  return target;
}

module.exports = { safeJoin, assertContains };
