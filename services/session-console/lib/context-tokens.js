'use strict';

const fs = require('node:fs');

/**
 * SMO-M36/C — the session's CURRENT context size, read from the tail of
 * its own transcript (`state.json`'s `linkScanPath`).
 *
 * Why not `state.tokens`: measured 1405-08-17 against six jobs under
 * `~/.claude-zeynali/jobs/`, `state.tokens` is NOT the context size — e.g.
 * 5d1a4655 tokens=21578 vs last-turn context 235670; ed8b85a2 tokens=637176
 * vs 273842; a fresh haiku scratch tokens=306 vs 49009. It tracks the
 * daemon's own running output-token count, not what is in the window.
 *
 * Context = the LAST main-thread (`isSidechain !== true`) assistant line's
 * `usage.input_tokens + cache_read_input_tokens + cache_creation_input_tokens`.
 * Synthetic assistant lines (`model: "<synthetic>"`, all-zero usage — the
 * CLI writes them for API errors/interrupts) are skipped, otherwise one
 * error would read as "0 tokens".
 *
 * Cheap by construction: reads the file BACKWARDS in chunks, stops at the
 * first qualifying line, never reads more than `MAX_SCAN_BYTES`. Results
 * are cached per path on `(size, mtimeMs)` so a `/sessions` poll over many
 * idle sessions costs one `stat` each.
 *
 * Returns a positive integer, or `undefined` when nothing usable was found
 * (no file, no assistant turn yet, or none within the scan window) — the UI
 * shows nothing in that case, never a "0".
 */

const CHUNK_BYTES = 64 * 1024;
const MAX_SCAN_BYTES = 8 * 1024 * 1024;
const CACHE_MAX_ENTRIES = 500;

/** @type {Map<string, {size: number, mtimeMs: number, value: number | undefined}>} */
const cache = new Map();

function num(v) {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

/** `undefined` ⇒ this line does not qualify; keep scanning. */
function contextFromLine(line) {
  // Cheap pre-filter before JSON.parse on what can be a multi-MB line.
  if (line.indexOf('"usage"') === -1 || line.indexOf('"assistant"') === -1) return undefined;
  let obj;
  try {
    obj = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (!obj || obj.type !== 'assistant' || obj.isSidechain === true) return undefined;
  const msg = obj.message;
  if (!msg || msg.model === '<synthetic>') return undefined;
  const u = msg.usage;
  if (!u || typeof u !== 'object') return undefined;
  const total = num(u.input_tokens) + num(u.cache_read_input_tokens) + num(u.cache_creation_input_tokens);
  return total > 0 ? total : undefined;
}

function scanBackwards(filePath, size) {
  const fd = fs.openSync(filePath, 'r');
  try {
    let pos = size;
    let scanned = 0;
    // Bytes of a line whose start lies in an earlier (not yet read) chunk.
    let carry = Buffer.alloc(0);
    while (pos > 0 && scanned < MAX_SCAN_BYTES) {
      const len = Math.min(CHUNK_BYTES, pos);
      pos -= len;
      const buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, pos);
      scanned += len;
      let data = carry.length ? Buffer.concat([buf, carry]) : buf;
      // Split on raw 0x0a bytes: a newline byte never occurs inside a
      // multi-byte UTF-8 sequence, so every complete line decodes cleanly.
      let end = data.length;
      for (let i = data.length - 1; i >= 0; i--) {
        if (data[i] !== 0x0a) continue;
        if (end - (i + 1) > 0) {
          const v = contextFromLine(data.toString('utf8', i + 1, end));
          if (v !== undefined) return v;
        }
        end = i;
      }
      carry = data.subarray(0, end);
      if (carry.length > MAX_SCAN_BYTES) return undefined; // one absurd line
    }
    // Reached the file's start: `carry` is the first line.
    if (pos === 0 && carry.length > 0) return contextFromLine(carry.toString('utf8'));
    return undefined;
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Never throws: a missing/unreadable transcript is "no number", not an
 * error that should mark the whole row with `enrichError`.
 */
function readContextTokens(filePath) {
  if (typeof filePath !== 'string' || filePath === '') return undefined;
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    cache.delete(filePath);
    return undefined;
  }
  if (!stat.isFile()) return undefined;
  const hit = cache.get(filePath);
  if (hit && hit.size === stat.size && hit.mtimeMs === stat.mtimeMs) return hit.value;
  let value;
  try {
    value = scanBackwards(filePath, stat.size);
  } catch {
    value = undefined;
  }
  if (cache.size >= CACHE_MAX_ENTRIES && !cache.has(filePath)) {
    cache.delete(cache.keys().next().value);
  }
  cache.set(filePath, { size: stat.size, mtimeMs: stat.mtimeMs, value });
  return value;
}

module.exports = { readContextTokens, contextFromLine };
