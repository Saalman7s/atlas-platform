'use strict';

const path = require('node:path');
const { spawn } = require('node:child_process');

/**
 * lib/attach-send.js — SMO-M30 (9). Node-side wrapper around
 * `lib/attach_send.py`, same shape as `lib/answer.js`'s `runAttachAnswer`
 * (its only sibling that drives `claude attach` in a pty): spawn python3,
 * capture stdout/stderr, resolve — NEVER throw/reject — `{ok, stdout}` or
 * `{ok: false, error}`, so one bad attach can't take the request down with
 * an unhandled rejection.
 *
 * `text` is never put on this function's own argv — the caller
 * (`server.js`'s `handleMessage`) already writes it to a secret 0600 temp
 * file via `lib/tempfile.js`, same anti-argv contract the messenger's own
 * prompt template uses (`pass:`'s grep check covers this path too). This
 * module only ever forwards that file's PATH to the python script.
 */
function runAttachSend({ claudeBin, stationDir, short, textFilePath, timeoutMs }) {
  return new Promise((resolve) => {
    const scriptPath = path.join(__dirname, 'attach_send.py');

    let child;
    try {
      child = spawn('python3', ['-I', scriptPath, short, claudeBin, stationDir, textFilePath], {
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      resolve({ ok: false, error: `spawn failed: ${err.message}` });
      return;
    }

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      resolve({ ok: false, error: `attach_send.py timed out after ${timeoutMs}ms` });
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ok: false, error: `child process error: ${err.message}` });
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code !== 0) {
        resolve({ ok: false, error: `attach_send.py exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      resolve({ ok: true, stdout });
    });
  });
}

module.exports = { runAttachSend };
