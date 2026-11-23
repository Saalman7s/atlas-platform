'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { stationKeyPattern } = require('../config');

/**
 * Parses `SESSION_CONSOLE_STATIONS=saeed=/home/saeed/.claude,redman=...`
 * into a `Map<stationKey, absoluteConfigDir>`. Data-driven, same spirit as
 * claude-runner/scripts/start-stations.sh's `STATIONS=(...)` array — a
 * fourth station is one more `key=dir` pair in the env var, not a code
 * change.
 *
 * Refuses (throws) rather than silently dropping a bad entry: a station
 * that silently failed to parse would quietly disappear from every
 * response (`GET /sessions`, `/chains`) with no error anywhere, which is
 * worse than refusing to start.
 */
function parseStations(raw) {
  if (!raw || !raw.trim()) {
    throw new Error('SESSION_CONSOLE_STATIONS is empty');
  }
  const stations = new Map();
  for (const entry of raw.split(',')) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      throw new Error(`malformed SESSION_CONSOLE_STATIONS entry (expected key=dir): "${trimmed}"`);
    }
    const key = trimmed.slice(0, eq).trim();
    const dir = trimmed.slice(eq + 1).trim();
    if (!stationKeyPattern.test(key)) {
      throw new Error(`station key "${key}" does not match ${stationKeyPattern}`);
    }
    if (!dir) {
      throw new Error(`station "${key}" has an empty directory`);
    }
    // SMO-M66: `gapcode:<GAPCODE_HOME>` = a GapCode station (lib/gapcode.js); kept verbatim.
    const isGapcode = dir.startsWith('gapcode:');
    const absoluteDir = isGapcode ? `gapcode:${path.resolve(dir.slice('gapcode:'.length))}` : path.resolve(dir);
    const statDir = isGapcode ? absoluteDir.slice('gapcode:'.length) : absoluteDir;
    try {
      const stat = fs.statSync(statDir);
      if (!stat.isDirectory()) {
        throw new Error(`not a directory`);
      }
    } catch (err) {
      throw new Error(`station "${key}" CLAUDE_CONFIG_DIR "${absoluteDir}" is not accessible: ${err.message}`);
    }
    if (stations.has(key)) {
      throw new Error(`duplicate station key "${key}" in SESSION_CONSOLE_STATIONS`);
    }
    stations.set(key, absoluteDir);
  }
  if (stations.size === 0) {
    throw new Error('SESSION_CONSOLE_STATIONS parsed to zero stations');
  }
  return stations;
}

module.exports = { parseStations };
