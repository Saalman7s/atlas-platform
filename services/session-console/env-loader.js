'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Copied from services/claude-runner/env-loader.js verbatim (card 27's
// `copy:` line) — same zero-dependency .env loader, same candidate paths,
// same "never clobber a var the caller already set" rule. See that file's
// own comment for the full rationale; nothing here is session-console-
// specific, so there is nothing to change.
const ENV_PATH_CANDIDATES = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(__dirname, '.env'),
];

function loadEnvironmentVariables() {
  const seen = new Set();
  for (const envPath of ENV_PATH_CANDIDATES) {
    if (seen.has(envPath) || !fs.existsSync(envPath)) continue;
    seen.add(envPath);

    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;

      const eq = line.indexOf('=');
      if (eq === -1) continue;

      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      const isQuoted =
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"));
      if (isQuoted) {
        value = value.slice(1, -1);
      }

      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

module.exports = { loadEnvironmentVariables };
