'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { safeJoin } = require('./path-guard');
const { maxStateFileBytes } = require('../config');

/**
 * Reads `<stationDir>/jobs/<short>/state.json` — the one file every route
 * in this card reads for "what is it doing right now" (DESIGN.md §۲).
 * `short` must already have passed `config.shortIdPattern` before this is
 * called; `safeJoin` is the second, defense-in-depth layer (see that
 * file's comment).
 *
 * Returns `null` if the job directory/file does not exist (a background
 * session whose job was already cleaned up, or a bad short id that
 * happens to match the regex but names nothing) — that is a 404 for the
 * caller to decide on, not an error here. Throws only for genuinely
 * unexpected conditions (traversal, oversized file, malformed JSON) so
 * the caller can tell "doesn't exist" apart from "exists but is wrong".
 */
function jobDir(stationDir, short) {
  return safeJoin(stationDir, 'jobs', short);
}

function readJobState(stationDir, short) {
  const dir = jobDir(stationDir, short);
  const statePath = path.join(dir, 'state.json');
  let stat;
  try {
    stat = fs.statSync(statePath);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
  if (stat.size > maxStateFileBytes) {
    throw new Error(`state.json for ${short} is ${stat.size} bytes, over the ${maxStateFileBytes}-byte sanity cap`);
  }
  const raw = fs.readFileSync(statePath, 'utf8');
  return JSON.parse(raw);
}

module.exports = { jobDir, readJobState };
