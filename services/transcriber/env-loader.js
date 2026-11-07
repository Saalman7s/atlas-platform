'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Candidate .env locations, same spirit as services/ai-print-api/src/env.loader.ts
// (first match per key wins, existing process.env values are never overridden).
const ENV_PATH_CANDIDATES = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(__dirname, '.env'),
];

/**
 * Minimal stand-in for ai-print-api's dotenv-based env.loader.ts. That loader
 * pulls in the `dotenv` package; this service must stay at zero runtime
 * dependencies (card 6 of docs/smart-org/tasks/chat/PACK.md — adding any
 * dependency here changes more than the one pnpm-lock.yaml importer entry the
 * card owns). So this hand-rolls the same two behaviours with node:fs only:
 * search a short list of candidate paths, and never clobber a var the caller
 * already set (e.g. via the shell, as every test command in this directory
 * does).
 *
 * Deliberately NOT a general .env parser: no multi-line values, no `export `
 * prefix, no `${VAR}` expansion. KEY=VALUE, optional quotes, '#' comments and
 * blank lines are all CLAUDE_RUNNER_* ever needs.
 */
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
