'use strict';

const { spawn } = require('node:child_process');
const { cliTimeoutMs } = require('../config');

/**
 * Runs `<CLAUDE_RUNNER_BIN> agents --json --all` for ONE station, with
 * `CLAUDE_CONFIG_DIR` asserted explicitly on the child's own `env` — same
 * pattern and same reason as services/claude-runner/server.js: the
 * launching shell on this machine already exports a global
 * `CLAUDE_CONFIG_DIR` of its own, and implicit inheritance would make every
 * station silently report whichever account happens to be ambient.
 *
 * 🔴 `args` is ALWAYS this fixed array. Nothing from HTTP ever reaches it —
 * `spawn` is called with an argv array, never `shell: true`, never a
 * string built by concatenation. This is the whole point of card 27's
 * "closed verb vocabulary" decision (DESIGN.md §۱ decision ۲).
 *
 * Resolves to `{ ok: true, agents: [...] }` or `{ ok: false, error: msg }` —
 * never throws and never rejects, so one bad station can't take the whole
 * `Promise.all` down with it (card 21's lesson, carried from
 * start-stations.sh into this service, per the card's `must:`).
 */
function listAgents(claudeBin, stationConfigDir) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(claudeBin, ['agents', '--json', '--all'], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, CLAUDE_CONFIG_DIR: stationConfigDir },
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
      resolve({ ok: false, error: `timed out after ${cliTimeoutMs}ms` });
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
      if (code !== 0) {
        resolve({ ok: false, error: `exited with code ${code}: ${stderr.trim().slice(0, 500)}` });
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(stdout || '[]');
      } catch (err) {
        resolve({ ok: false, error: `could not parse JSON output: ${err.message}` });
        return;
      }
      const agents = Array.isArray(parsed) ? parsed : parsed.agents || [];
      resolve({ ok: true, agents });
    });
  });
}

module.exports = { listAgents };
