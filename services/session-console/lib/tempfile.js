'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

/**
 * Card 30's `must:` for both write verbs that carry Saeed's own text
 * (message body, successor's first-turn text): "فایل موقت مود 0600 زیر
 * os.tmpdir()". `writeFileSync` + a later `chmodSync` would leave a short
 * window where the file exists at the process's default umask (often
 * 0644) before the `chmod` call lands — any other local user on this
 * shared dev LXC could read it in that gap. `fs.openSync(path, 'wx',
 * 0o600)` sets the mode AT CREATION (first argument to `open(2)`), so
 * there is no window — sturdier than the card's literal text asked for,
 * not a reinterpretation of it.
 *
 * `prefix` is this module's caller's own label (e.g.
 * `session-console-message`, `session-console-successor`) so a leftover
 * file under `/tmp` (one never should survive — callers MUST `removeTempFile`
 * in a `finally`) is still traceable to which verb wrote it.
 */
function writeSecretTempFile(prefix, text) {
  const filePath = path.join(os.tmpdir(), `${prefix}-${crypto.randomBytes(12).toString('hex')}.txt`);
  const fd = fs.openSync(filePath, 'wx', 0o600);
  try {
    fs.writeSync(fd, text, null, 'utf8');
  } finally {
    fs.closeSync(fd);
  }
  return filePath;
}

/** Idempotent: a caller's `finally` may run after the file was already
 * removed by an earlier step in the same request (e.g. the successor
 * route reads it back once, deletes it, then builds the prompt) — ENOENT
 * is not an error here, anything else is. */
function removeTempFile(filePath) {
  try {
    fs.unlinkSync(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

module.exports = { writeSecretTempFile, removeTempFile };
