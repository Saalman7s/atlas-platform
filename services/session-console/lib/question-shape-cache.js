'use strict';

/**
 * lib/question-shape-cache.js — SMO-M33/7.
 *
 * In-memory cache of resolved per-question `multiSelect`/`optionCount`
 * shapes (`lib/answer.js`'s `peekQuestionShapes` result shape), so a
 * question with N>=2 tabs — or a transcript that simply hasn't caught up
 * yet — only ever needs ONE live screen peek per question, not one per GET
 * poll tick (the panel polls `GET .../question` every 3s while blocked)
 * nor a repeat on every POST retry.
 *
 * Keyed by `${station}/${short}` and stamped with the block's own
 * `hashQuestionBlock` snapshot (`lib/answer.js`) at the moment the peek was
 * taken. A lookup for a DIFFERENT snapshot than the one stored — the
 * question moved on (new question opened, options changed) since the peek
 * — evicts the stale entry on the spot rather than serving it or leaving
 * it to rot; the next lookup for the SAME (now-gone) snapshot is therefore
 * also a miss, proof the stale entry was actually removed and not just
 * skipped once.
 *
 * Filling this cache is deliberately NOT this module's job — it only
 * stores what it's given. `server.js`'s `handleAnswer` (POST) and
 * `handleQuestion`'s async kickoff (GET) fill it ONLY after a successful
 * `peekQuestionShapes` call made while holding `lib/answer.js`'s
 * `tryAcquireAnswerLock` for `${station}/${short}` — the same per-session
 * lock that already serializes real answer attaches — so a cache fill can
 * never race (and never needs to survive) a concurrent answer attach on
 * the same pty.
 */

const cache = new Map(); // `${station}/${short}` -> { snapshot, questions }

function cacheKey(station, short) {
  return `${station}/${short}`;
}

/**
 * Returns the cached `questions` array when it was stored for EXACTLY
 * `snapshot`, or `null` on a miss. A mismatched snapshot is treated as a
 * miss AND evicts the stale entry (see module docstring) — never returned,
 * never left behind for the next lookup to trip over.
 */
function getCachedQuestionShapes(station, short, snapshot) {
  const key = cacheKey(station, short);
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.snapshot !== snapshot) {
    cache.delete(key);
    return null;
  }
  return entry.questions;
}

function setCachedQuestionShapes(station, short, snapshot, questions) {
  cache.set(cacheKey(station, short), { snapshot, questions });
}

/**
 * Explicit eviction, for a caller that knows the cached shape is no longer
 * trustworthy regardless of snapshot (e.g. the session itself is gone) —
 * not currently called by `server.js`, kept for symmetry and so a future
 * caller never has to reach into the module-private `cache` Map directly.
 */
function clearCachedQuestionShapes(station, short) {
  cache.delete(cacheKey(station, short));
}

module.exports = {
  getCachedQuestionShapes,
  setCachedQuestionShapes,
  clearCachedQuestionShapes,
};
