'use strict';

const { spawn } = require('node:child_process');
const { detectQuotaExhaustion } = require('./quota');
const { cliTimeoutMs } = require('../config');

/**
 * `POST /sessions/:station/:short/stop` → `claude stop <short>`. Card's
 * 🔴 rule: **never `kill`** — `claude stop` settles the session cleanly and
 * it does not come back, which is the whole point of requiring the
 * two-step UI confirmation one layer up. Same "resolve, never reject/throw"
 * shape as `lib/claude-cli.js`'s `listAgents` and `lib/messenger.js`'s
 * `runMessenger`.
 */
function stopSession(claudeBin, stationDir, short) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(claudeBin, ['stop', short], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, CLAUDE_CONFIG_DIR: stationDir },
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
      child.kill();
      resolve({ ok: false, error: `claude stop timed out after ${cliTimeoutMs}ms` });
    }, cliTimeoutMs);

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

      const quota = detectQuotaExhaustion(stderr) || detectQuotaExhaustion(stdout);
      if (quota) {
        resolve({ ok: false, error: 'station_quota_exhausted', quota });
        return;
      }
      if (code !== 0) {
        resolve({ ok: false, error: `claude stop exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      resolve({ ok: true, stdout, stderr });
    });
  });
}

module.exports = { stopSession };
