#!/usr/bin/env node
'use strict';

/**
 * claude-runner — route 1 of the ai-hub gateway (CHAT_GATEWAY_PLAN.md §1).
 *
 * Spawns `claude -p <prompt> --output-format stream-json --verbose
 * --include-partial-messages [--resume <sessionId>]` and streams its stdout
 * lines back verbatim over HTTP, so the gateway (and the caller) sees the
 * `result` event's `session_id` / `total_cost_usd`, and every `stream_event`
 * partial-message chunk, exactly as the binary emits them. `--include-
 * partial-messages` is card 18's fix for "the answer isn't live" — without
 * it the CLI only emits one whole `assistant` message at the very end.
 *
 * One runner process = one Claude Code account. `CLAUDE_CONFIG_DIR` says
 * which, is REQUIRED (refuse to start without it, same as the two vars
 * below), and is re-asserted explicitly on the spawned child's own `env` —
 * never left to implicit inheritance from the launching shell, which may
 * have its own `CLAUDE_CONFIG_DIR` exported for something unrelated (see the
 * check's own comment). Two stations on this machine run as two separate
 * instances of this same file, each with its own `CLAUDE_CONFIG_DIR` and
 * `CLAUDE_RUNNER_PORT` — see `scripts/start-stations.sh`.
 *
 * This binary shares ONE subscription quota with the manager/worker agent
 * farm on this machine — on 1405/07/18 three farm workers died with HTTP 429
 * on that same quota. Concurrency here is therefore 1, enforced (not
 * advisory): a second in-flight request gets 409 immediately, with no queue
 * and no second child process. A runner that spawns freely takes the farm
 * down.
 *
 * Auth is a single shared secret (CLAUDE_RUNNER_TOKEN), compared with
 * crypto.timingSafeEqual. There is no user identity and no second auth mode
 * here — the "route 1 is Saeed-only" rule is enforced in the gateway (pack
 * card 3) by comparing the caller's subjectRef against AI_HUB_OWNER_SUBJECT;
 * duplicating that as a data check in this service would just create a
 * second place to get it wrong.
 *
 * No database, no Prisma, no Redis: the in-flight slot lives in one `busy`
 * boolean in memory and nothing else.
 */

const http = require('node:http');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');

const { loadEnvironmentVariables } = require('./env-loader');
const { resolveProfile } = require('./profiles');
const { buildGapcodeArgs, createGapcodeTranslator } = require('./gapcode-backend');

loadEnvironmentVariables();

function fail(message) {
  console.error(`[claude-runner] ${message}`);
  process.exit(1);
}

// 🔴 `claude` is not on PATH on this machine, and the only binary available
// (the Desktop-bundled one) moves its path on every Desktop update. Hard-
// coding a path, or globbing the version directory, would silently break on
// the next update. The path comes from env, and the service refuses to start
// — not "start and fail on first request" — when it is missing or not
// executable.
const CLAUDE_RUNNER_BIN = process.env.CLAUDE_RUNNER_BIN;
if (!CLAUDE_RUNNER_BIN) {
  fail(
    'CLAUDE_RUNNER_BIN is not set. Point it at an executable `claude` binary ' +
      '(or, for the plumbing tests, at __checks__/fake-claude.sh) and start again.'
  );
}
try {
  fs.accessSync(CLAUDE_RUNNER_BIN, fs.constants.X_OK);
} catch {
  fail(`CLAUDE_RUNNER_BIN="${CLAUDE_RUNNER_BIN}" does not exist or is not executable.`);
}

// The shared secret has to exist for the comparison in isAuthorized() to mean
// anything; refuse to start without one rather than silently rejecting every
// caller (or, worse, comparing against `undefined`).
const CLAUDE_RUNNER_TOKEN = process.env.CLAUDE_RUNNER_TOKEN;
if (!CLAUDE_RUNNER_TOKEN) {
  fail('CLAUDE_RUNNER_TOKEN is not set. Refusing to start without a shared secret.');
}

// 🔴 Card 18 (two stations, one code path): which account the spawned
// `claude` process logs in as follows ENTIRELY from its own `CLAUDE_CONFIG_DIR`
// — and this machine's own shell profile (`~/.bashrc`/`~/.profile`) already
// exports a *global* `CLAUDE_CONFIG_DIR` for the agent farm's own CLI calls
// (currently pointed at the `redman` account — see HANDOFF_TO_OFFICE_SERVER.md).
// Letting the child inherit `process.env` implicitly would make EVERY runner
// instance silently log in as whichever account happens to be ambient in the
// parent shell at the moment it was started — exactly the Saeed-subscription
// mix-up this card exists to prevent. So this is required, like
// CLAUDE_RUNNER_BIN/TOKEN above (refuse to start, not "start and guess"), and
// is re-asserted explicitly on the child's own `env` at spawn time below
// rather than relied on via inheritance.
const CLAUDE_CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR;
if (!CLAUDE_CONFIG_DIR) {
  fail(
    'CLAUDE_CONFIG_DIR is not set. Each runner instance must name its own station ' +
      '(e.g. /home/saeed/.claude or /home/saeed/.claude-redman) explicitly — ' +
      'refusing to start and silently inherit whatever the launching shell has set.'
  );
}

// Card 32: which profile this instance runs as (`owner`, the default, or
// `readonly`), and the `cwd`/extra CLI args that follow from it. Resolved
// once at startup, same timing and the same "fail() and exit, never start
// and guess" contract as the required-env checks above — see
// `profiles.js` for why this is a separate module rather than a branch in
// `config.js`.
const { profile: CLAUDE_RUNNER_PROFILE, cwd: RUNNER_CWD, extraArgs: PROFILE_EXTRA_ARGS } =
  resolveProfile(fail);

// `claude` (default) or `gapcode`: which CLI this station spawns. See gapcode-backend.js.
const CLAUDE_RUNNER_BACKEND = process.env.CLAUDE_RUNNER_BACKEND || 'claude';
if (CLAUDE_RUNNER_BACKEND !== 'claude' && CLAUDE_RUNNER_BACKEND !== 'gapcode') {
  fail(`CLAUDE_RUNNER_BACKEND="${CLAUDE_RUNNER_BACKEND}" is not recognised. Use "claude" or "gapcode".`);
}
const IS_GAPCODE = CLAUDE_RUNNER_BACKEND === 'gapcode';

const HOST = process.env.CLAUDE_RUNNER_HOST || '127.0.0.1';
// Not in the card's env-var list (only HOST is), but the manager needs to run
// a second, real-binary instance alongside a stub instance on this same
// machine for the acceptance test, and the card's default (4030) must stay
// the safe, documented default. CLAUDE_RUNNER_PORT lets a second instance
// bind elsewhere (e.g. 4031) without touching the default.
const PORT = Number(process.env.CLAUDE_RUNNER_PORT) || 4030;

let busy = false;

function timingSafeTokenEquals(received, expected) {
  // Hash both sides to a fixed 32-byte digest first: timingSafeEqual throws
  // on a length mismatch, and comparing raw strings of different lengths any
  // other way (e.g. short-circuiting on .length) leaks the token's length
  // through timing. Hashing first keeps the comparison itself constant-time
  // regardless of the received token's length.
  const a = crypto.createHash('sha256').update(String(received), 'utf8').digest();
  const b = crypto.createHash('sha256').update(String(expected), 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function isAuthorized(req) {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) return false;
  const token = header.slice('Bearer '.length);
  if (!token) return false;
  return timingSafeTokenEquals(token, CLAUDE_RUNNER_TOKEN);
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/run') {
    res.writeHead(404);
    res.end();
    return;
  }

  // Auth before anything else, including the concurrency check — an
  // unauthenticated caller should not be able to learn whether the runner is
  // currently busy. No body detail on failure, by design (card 6).
  if (!isAuthorized(req)) {
    res.writeHead(401);
    res.end();
    req.resume(); // drain so the socket doesn't hang on an unread body
    return;
  }

  // 🔴 Concurrency 1, enforced, not advisory. Node runs one JS callback at a
  // time, so this check-then-set has no race window even when two requests
  // arrive "together": the second request's callback cannot run until this
  // one returns control to the event loop, by which point `busy` is already
  // true. No queueing — the second caller gets 409 immediately and no second
  // child process is ever spawned.
  if (busy) {
    res.writeHead(409, { 'content-type': 'text/plain' });
    res.end('busy: route 1 allows exactly one in-flight run');
    req.resume();
    return;
  }
  busy = true;

  let released = false;
  function release() {
    if (!released) {
      released = true;
      busy = false;
    }
  }

  readJsonBody(req, 1_000_000)
    .then((body) => {
      const prompt = body && typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (!prompt) {
        release();
        res.writeHead(400, { 'content-type': 'text/plain' });
        res.end('missing "prompt"');
        return;
      }
      const sessionId =
        body && typeof body.sessionId === 'string' && body.sessionId ? body.sessionId : null;

      // 🔴 Card 18's whole point: without `--include-partial-messages`, a
      // whole assistant message arrives in one `assistant` line at the end
      // of generation — "not live". With it, the CLI additionally emits
      // `stream_event` lines (raw Anthropic Messages-API streaming events,
      // `content_block_delta`/`text_delta` among them) as text is produced,
      // and the adapter (`stream-json.ts`) maps those, not the later whole
      // message, to `text_delta`.
      const args = IS_GAPCODE
        ? buildGapcodeArgs({ prompt, sessionId, profile: CLAUDE_RUNNER_PROFILE })
        : [
            '-p',
            prompt,
            '--output-format',
            'stream-json',
            '--verbose',
            '--include-partial-messages',
          ];
      if (!IS_GAPCODE && sessionId) {
        args.push('--resume', sessionId);
      }
      // Profile-specific flags (card 32): `owner` appends exactly the two
      // conditional flags this instance always appended before this card
      // (from `config.js`, via `profiles.js`); `readonly` appends
      // `--restricted`/`--tools`/… instead. See `profiles.js`.
      if (!IS_GAPCODE) args.push(...PROFILE_EXTRA_ARGS);

      let child;
      try {
        child = spawn(CLAUDE_RUNNER_BIN, args, {
          cwd: RUNNER_CWD,
          stdio: ['ignore', 'pipe', 'pipe'],
          // Explicit, not inherited — see the CLAUDE_CONFIG_DIR check above.
          // `...process.env` still carries everything else (PATH, HOME,
          // etc.); only this one key is forced to this instance's own,
          // required value, overriding whatever the launching shell had.
          env: { ...process.env, CLAUDE_CONFIG_DIR },
        });
      } catch (err) {
        release();
        res.writeHead(502, { 'content-type': 'text/plain' });
        res.end('failed to spawn CLAUDE_RUNNER_BIN');
        console.error(`[claude-runner] spawn threw: ${err.message}`);
        return;
      }

      res.writeHead(200, { 'content-type': 'application/x-ndjson' });

      // If the caller disconnects mid-stream, kill the child rather than let
      // it run to completion (and hold the concurrency slot) for a response
      // nobody will read.
      const onClientClose = () => {
        if (!child.killed) child.kill();
      };
      req.on('close', onClientClose);

      const gapcodeTranslator = IS_GAPCODE
        ? createGapcodeTranslator((line) => {
            if (!res.writableEnded) res.write(line);
          })
        : null;

      child.stdout.on('data', (chunk) => {
        if (gapcodeTranslator) {
          gapcodeTranslator.push(chunk);
          return;
        }
        if (!res.writableEnded) res.write(chunk);
      });

      // 🔴 Card 21: measured on redman, 1405/07/22 — a quota/session-limit
      // failure prints ONLY here, never as a stdout `result` line, so until
      // now the adapter saw nothing at all for it and reported a bare
      // "stream ended without a result event". Buffered (not forwarded
      // chunk-by-chunk) so a message split across two `data` events still
      // arrives as one well-formed line, and written as ONE synthetic
      // NDJSON line at the very end (child.on('close') below) — its own
      // type (`claude_runner_stderr`), never merged into/mistaken for a
      // real stream-json line, so this stays a dumb pipe: the adapter
      // (stream-json.ts), not this file, decides what the text means.
      // Capped so a runaway/chatty child cannot grow this unboundedly.
      let stderrBuffer = '';
      const STDERR_CAP_BYTES = 8_000;
      child.stderr.on('data', (chunk) => {
        process.stderr.write(`[claude-runner] child stderr: ${chunk}`);
        if (stderrBuffer.length < STDERR_CAP_BYTES) {
          stderrBuffer += chunk.toString('utf8');
          if (stderrBuffer.length > STDERR_CAP_BYTES) {
            stderrBuffer = stderrBuffer.slice(0, STDERR_CAP_BYTES);
          }
        }
      });

      child.on('error', (err) => {
        console.error(`[claude-runner] child process error: ${err.message}`);
        release();
        req.removeListener('close', onClientClose);
        if (!res.writableEnded) res.end();
      });

      child.on('close', (code) => {
        if (code !== 0) {
          console.error(`[claude-runner] child exited with code ${code}`);
        }
        // 🔴 Busy flag release — unconditional, regardless of `code`. This
        // is the one thing card 21 asks us to re-verify is really true (the
        // false "busy" symptom it reports): it always has been, in every
        // path that ends the request (here, and in the `error` handler
        // above) — see services/claude-runner/__checks__/busy-release.check.sh
        // for the forced-failure repro that proves it, run on every change
        // to this file from now on.
        release();
        req.removeListener('close', onClientClose);
        if (gapcodeTranslator) gapcodeTranslator.end(code, stderrBuffer);
        if (!res.writableEnded) {
          if (stderrBuffer && !gapcodeTranslator) {
            res.write(JSON.stringify({ type: 'claude_runner_stderr', text: stderrBuffer }) + '\n');
          }
          res.end();
        }
      });
    })
    .catch((err) => {
      release();
      res.writeHead(400, { 'content-type': 'text/plain' });
      res.end('invalid request body');
      console.error(`[claude-runner] bad request: ${err.message}`);
    });
});

server.listen(PORT, HOST, () => {
  console.log(
    `[claude-runner] listening on http://${HOST}:${PORT} ` +
      `(backend=${CLAUDE_RUNNER_BACKEND}, profile=${CLAUDE_RUNNER_PROFILE}, cwd=${RUNNER_CWD}, bin=${CLAUDE_RUNNER_BIN})`
  );
});
