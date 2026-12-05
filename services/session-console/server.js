#!/usr/bin/env node
'use strict';

/**
 * session-console — card 27 of docs/smart-org/tasks/chat/PACK.md, spec
 * docs/smart-org/features/session-console/DESIGN.md. The READ half of the
 * "panel instead of Remote Control" service: `GET /stations`, `/sessions`,
 * `/sessions/:station/:short/timeline`, `/sessions/:station/:short/transcript`,
 * `/chains`, `/roles` (card 54 — the EXC-owned role registry, read-only).
 * Write verbs (message/stop/successor) are card 30's, into the
 * SAME file (DESIGN.md §۴: "کد را از runner کپی می‌کنیم … پروسه را نه" — one
 * process, this file, grows across both cards).
 *
 * Shares services/claude-runner's SHAPE deliberately (card 27's `copy:`
 * line), not its process or its port: auth via a single shared-secret
 * Bearer token compared with crypto.timingSafeEqual, refuse-to-start
 * (`fail()`) on any missing/invalid required env, `readJsonBody` with a
 * size cap (unused by the GET-only routes in THIS card, kept for card 30's
 * POST verbs to reuse without re-deriving it), and `CLAUDE_CONFIG_DIR`
 * asserted explicitly on every spawned child's own `env` — never left to
 * shell inheritance (see lib/claude-cli.js's own comment).
 *
 * It does NOT share claude-runner's concurrency-1 `busy` flag: the card is
 * explicit that reads must never 409 each other ("بی هم‌زمانی ۱ (برعکس
 * runner)"). The only throttle here is a 60-reads/minute-per-token sliding
 * window (lib/rate-limit.js) — unrelated to, and much looser than, the
 * runner's single in-flight slot.
 *
 * No argv, no flag, no shell command is EVER built from an HTTP input.
 * `station` is a closed-vocabulary key into a server-side Map (never a
 * filesystem path); `short` is validated against a closed regex before it
 * touches `path.join`, and the joined path is re-checked with
 * `path.resolve` to stay under the station's own `CLAUDE_CONFIG_DIR`
 * (lib/path-guard.js) as a second, independent layer. `spawn` is always
 * called with a fixed argv array (lib/claude-cli.js) — never `shell: true`,
 * never a string built by concatenation.
 */

const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');

const { loadEnvironmentVariables } = require('./env-loader');
const config = require('./config');
const { parseStations } = require('./lib/stations');
const { listAllSessions } = require('./lib/sessions');
const { buildChains } = require('./lib/chains');
const { readJobState, jobDir } = require('./lib/session-state');
const { listAgents } = require('./lib/claude-cli');
const gapcode = require('./lib/gapcode');
const { movability, moveSession, waitUntilMovable } = require('./lib/move');
const { safeJoin, assertContains } = require('./lib/path-guard');
const { readContextTokens } = require('./lib/context-tokens');
const {
  tailMessages,
  tailSystemEvents,
  extractSendUserFilePaths,
  mimeFromExtension,
  findPendingAskUserQuestion,
} = require('./lib/transcript');
const { extractTasks } = require('./lib/tasks');
const { extractSubagents } = require('./lib/subagents');
const {
  hashQuestionBlock,
  computeAnswerKeys,
  computeAnswerSubmitTimeoutMs,
  resolveQuestionShapes,
  peekQuestionShapes,
  runAttachAnswer,
  pollUntilBlockCleared,
  submitAnswerWithRetry,
  tryAcquireAnswerLock,
  releaseAnswerLock,
} = require('./lib/answer');
const { getCachedQuestionShapes, setCachedQuestionShapes } = require('./lib/question-shape-cache');
const { ReadRateLimiter, WriteRateLimiter } = require('./lib/rate-limit');
const { isConsoleOff } = require('./lib/kill-switch');
const { verifyUnlockToken } = require('./lib/unlock-token');
const { writeSecretTempFile, removeTempFile } = require('./lib/tempfile');
const { sendMessage, pollForDeliveryEvidence, timelineBaselineBytes } = require('./lib/messenger');
const { runAttachSend } = require('./lib/attach-send');
const { interruptSession } = require('./lib/interrupt');
const { stopSession } = require('./lib/stop');
const {
  planSuccessor,
  spawnSuccessor,
  substituteName,
  applyRcPolicy,
  extractTopicFromDeadName,
  buildClosedChainName,
} = require('./lib/successor');
const { claimLedgerCode } = require('./lib/ledger-claim');
const { hasValidRespawnFlags, decideNotRunningRoute, attemptWake, pollForWakeEvidence } = require('./lib/wake');
const { memAvailableMb } = require('./lib/mem-gate');
const { listRoles } = require('./lib/roles');
const { saveRawUpload, UPLOAD_MAX_BYTES } = require('./lib/uploads');

loadEnvironmentVariables();

function fail(message) {
  console.error(`[session-console] ${message}`);
  process.exit(1);
}

// --- Required env, refuse-to-start (claude-runner's pattern) --------------

const SESSION_CONSOLE_TOKEN = process.env.SESSION_CONSOLE_TOKEN;
if (!SESSION_CONSOLE_TOKEN) {
  fail('SESSION_CONSOLE_TOKEN is not set. Refusing to start without a shared secret.');
}

// 🔴 Card: the console's token must be a DIFFERENT secret from the
// runner's — the runner's token guards "spawn a real Claude Code turn
// that spends quota"; the console's guards "read every session's state
// and, from card 30 on, message/stop them". Equal tokens would mean
// whoever has one has the other. Only checked when CLAUDE_RUNNER_TOKEN
// actually happens to be set in this process's own env (it usually
// won't be — these are two separate services with two separate .env
// files); if it is, and the two values are equal, refuse to start, with
// an explicit message, same spirit as the X_OK check below.
const CLAUDE_RUNNER_TOKEN_IN_ENV = process.env.CLAUDE_RUNNER_TOKEN;
if (CLAUDE_RUNNER_TOKEN_IN_ENV && CLAUDE_RUNNER_TOKEN_IN_ENV === SESSION_CONSOLE_TOKEN) {
  fail(
    'SESSION_CONSOLE_TOKEN is equal to CLAUDE_RUNNER_TOKEN. These must be two ' +
      'different secrets — the console can stop/message sessions (from card 30 ' +
      'on) and must not be reachable with the runner\'s token, or vice versa.'
  );
}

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

let STATIONS;
try {
  STATIONS = parseStations(process.env.SESSION_CONSOLE_STATIONS);
} catch (err) {
  fail(`SESSION_CONSOLE_STATIONS is invalid: ${err.message}`);
}

// --- Optional env, validated defaults --------------------------------------

const HOST = process.env.SESSION_CONSOLE_HOST || config.defaultHost;
// 🔴 Card's hard limit, enforced here (not just documented): never
// 0.0.0.0, never 172.17.0.1 (the runner's own bridge address), never any
// other non-loopback spelling. This is this service's ONE job to get
// right — a panel on the same host only ever needs loopback.
if (!config.allowedHosts.has(HOST)) {
  fail(
    `SESSION_CONSOLE_HOST="${HOST}" is not a loopback address. This service must ` +
      `bind only to one of: ${Array.from(config.allowedHosts).join(', ')}. Refusing to start.`
  );
}

const PORT = Number(process.env.SESSION_CONSOLE_PORT) || config.defaultPort;
const STATE_FILE = process.env.SESSION_CONSOLE_STATE_FILE || config.defaultStateFile;

const rateLimiter = new ReadRateLimiter();
const writeRateLimiter = new WriteRateLimiter();

// --- Move (SMO-M37/m3) -------------------------------------------------
//
// `moveLocks`: one entry per `${station}/${short}` currently moving —
// held from the moment a POST .../move request passes every up-front
// check (target valid, not already there, not already locked) until the
// move is fully resolved (done or failed), covering BOTH the immediate
// (movable-now, synchronous) path and the queued (`wait:true`,
// background `waitUntilMovable` then `moveSession`) path. A second
// request for the same session while either is in flight is the card's
// own `move_in_progress` 409 — never two `moveSession` calls racing the
// same `jobs/<short>` dir and the same target `claude --bg --resume`.
//
// `moveLog`: in-memory ring of the last 50 move outcomes (card's own
// cap), served read-only by `GET /moves`. Lost on a service restart —
// deliberately: this is a live-status feed for the panel/CLI, not an
// audit trail (`ConsoleAuditLog`'s `MOVE` verb, card m6, is that).
const moveLocks = new Set();
const moveLog = [];
const MOVE_LOG_SIZE = 50;

/**
 * Appends one `{at, from, to, short, status, reason?}` record to the
 * ring (oldest dropped past `MOVE_LOG_SIZE`) and prints the matching
 * `console.log` line the card asks for — ONE call site for both, so a
 * transition is never logged without also landing in `GET /moves`, or
 * vice versa.
 */
function recordMove(entry) {
  const record = { at: new Date().toISOString(), ...entry };
  moveLog.push(record);
  if (moveLog.length > MOVE_LOG_SIZE) moveLog.shift();
  const reasonSuffix = record.reason ? ` (${record.reason})` : '';
  console.log(
    `[session-console] move ${record.from}/${record.short} -> ${record.to}: ${record.status}${reasonSuffix}`
  );
  return record;
}

// --- Auth (claude-runner's pattern, verbatim) ------------------------------

function timingSafeTokenEquals(received, expected) {
  const a = crypto.createHash('sha256').update(String(received), 'utf8').digest();
  const b = crypto.createHash('sha256').update(String(expected), 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function extractBearerToken(req) {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length);
  return token || null;
}

function isAuthorized(req) {
  const token = extractBearerToken(req);
  if (!token) return false;
  return timingSafeTokenEquals(token, SESSION_CONSOLE_TOKEN);
}

/**
 * Card 30 bullet 10: "هر سه هدر X-Console-Unlock با کلاس درست می‌خواهند و
 * **سرویس** خودش HMAC کارت ۲۹ را چک می‌کند." — independent re-check, not a
 * re-trust of the app's own cookie-based gate: `Authorization: Bearer`
 * alone (the token every GET route also accepts) must never be enough to
 * message/stop/spawn. Returns the verified `{ userId, verbClass, exp }` or
 * `null`; `requiredClass` is fixed per-route, never taken from the header
 * itself (a token stamped `read` can't just claim to be `destructive`).
 */
function extractUnlockToken(req) {
  const header = req.headers['x-console-unlock'];
  return typeof header === 'string' && header ? header : null;
}

function verifyUnlock(req, requiredClass) {
  const token = extractUnlockToken(req);
  return verifyUnlockToken(token, requiredClass, SESSION_CONSOLE_TOKEN);
}

// Kept for card 30's POST verbs to reuse — this card's routes are all GET
// and never read a body, but the cap-and-reject shape belongs here, next
// to the auth helpers it shares a header with, not reinvented per-card.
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
// --- Small response helpers -------------------------------------------------

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(payload);
}

function sendEmpty(res, status) {
  res.writeHead(status);
  res.end();
}

/**
 * Splits a raw request pathname into decoded segments. Each segment is
 * decoded INDIVIDUALLY — `%2F` inside one segment decodes to a literal
 * `/` in the resulting string but does NOT split it into two segments,
 * which is exactly the shape of the card's path-traversal test case
 * (`station=../../etc`, `short=../../..` arriving url-encoded so they
 * survive as one path component each). Throws on malformed percent-
 * encoding, which the caller turns into 400.
 */
function decodedSegments(pathname) {
  return pathname
    .split('/')
    .filter((s) => s.length > 0)
    .map((s) => decodeURIComponent(s));
}

// --- Route handlers ---------------------------------------------------------

function handleStations(req, res) {
  sendJson(res, 200, { stations: Array.from(STATIONS.keys()) });
}

function handleRoles(req, res) {
  let result;
  try {
    result = listRoles(STATIONS);
  } catch (err) {
    console.error(`[session-console] roles file read error: ${err.message}`);
    sendJson(res, 503, { error: 'roles_unavailable' });
    return;
  }
  sendJson(res, 200, { roles: result.roles, skipped: result.skipped });
}

async function handleSessions(req, res) {
  const sessions = await listAllSessions(CLAUDE_RUNNER_BIN, STATIONS);
  sendJson(res, 200, { sessions });
}

async function handleChains(req, res) {
  const sessions = await listAllSessions(CLAUDE_RUNNER_BIN, STATIONS);
  const chains = buildChains(sessions, STATIONS);
  sendJson(res, 200, { chains });
}

function validateStationAndShort(station, short) {
  if (!config.stationKeyPattern.test(station) || !STATIONS.has(station)) {
    return 'invalid_station';
  }
  if (!config.shortIdPattern.test(short)) {
    return 'invalid_session_id';
  }
  return null;
}

async function handleTimeline(req, res, station, short, query) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const offsetRaw = query.get('offset') || '0';
  if (!/^\d+$/.test(offsetRaw)) {
    sendJson(res, 400, { error: 'invalid_offset' });
    return;
  }
  const offset = Number(offsetRaw);

  const dir = STATIONS.get(station);
  let timelinePath;
  try {
    timelinePath = safeJoin(dir, 'jobs', short, 'timeline.jsonl');
  } catch {
    sendJson(res, 400, { error: 'invalid_session_id' });
    return;
  }

  let stat;
  try {
    stat = fs.statSync(jobDir(dir, short));
    if (!stat.isDirectory()) throw Object.assign(new Error('not a directory'), { code: 'ENOENT' });
  } catch (err) {
    if (err.code === 'ENOENT') {
      sendJson(res, 404, { error: 'session_not_found' });
      return;
    }
    throw err;
  }

  let timelineStat;
  try {
    timelineStat = fs.statSync(timelinePath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      // Job exists but has not written a timeline yet — empty, not an error.
      res.writeHead(200, {
        'content-type': 'application/x-ndjson',
        'x-session-console-next-offset': String(offset),
      });
      res.end();
      return;
    }
    throw err;
  }

  if (offset > timelineStat.size) {
    sendJson(res, 400, { error: 'offset_beyond_file_size' });
    return;
  }

  const end = Math.min(timelineStat.size, offset + config.maxTimelineChunkBytes) - 1;
  if (end < offset) {
    res.writeHead(200, {
      'content-type': 'application/x-ndjson',
      'x-session-console-next-offset': String(offset),
    });
    res.end();
    return;
  }

  const stream = fs.createReadStream(timelinePath, { start: offset, end });
  res.writeHead(200, {
    'content-type': 'application/x-ndjson',
    'x-session-console-next-offset': String(end + 1),
  });
  stream.pipe(res);
  stream.on('error', (err) => {
    console.error(`[session-console] timeline read error: ${err.message}`);
    if (!res.writableEnded) res.end();
  });
}

async function handleTranscript(req, res, station, short, query) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const tailRaw = query.get('tail');
  let tail = config.defaultTranscriptTail;
  if (tailRaw !== null) {
    if (!/^\d+$/.test(tailRaw) || Number(tailRaw) === 0) {
      sendJson(res, 400, { error: 'invalid_tail' });
      return;
    }
    tail = Math.min(Number(tailRaw), config.maxTranscriptTail);
  }

  const dir = STATIONS.get(station);
  if (gapcode.isAppServerDir(dir)) {
    try {
      const thread = await gapcode.findThread(dir, short);
      if (!thread) {
        sendJson(res, 404, { error: 'session_not_found' });
        return;
      }
      const body = { messages: await gapcode.gapcodeTranscript(dir, thread.sessionId, tail), events: [] };
      if (thread.contextTokens !== undefined) body.contextTokens = thread.contextTokens;
      sendJson(res, 200, body);
    } catch (err) {
      console.error(`[session-console] gapcode transcript error for ${station}/${short}: ${err.message}`);
      sendJson(res, 502, { error: 'transcript_read_failed' });
    }
    return;
  }
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }
  const transcriptPath = state.linkScanPath;
  if (!transcriptPath || typeof transcriptPath !== 'string') {
    sendJson(res, 404, { error: 'no_transcript_path' });
    return;
  }

  // Defense in depth, same as the `short`/`station` path-join above: even
  // though `linkScanPath` comes from a file this service itself wrote the
  // directory lookup for (not from HTTP), it is still re-validated to stay
  // under the station's own CLAUDE_CONFIG_DIR before being opened.
  let safeTranscriptPath;
  try {
    safeTranscriptPath = assertContains(dir, transcriptPath);
  } catch {
    sendJson(res, 502, { error: 'transcript_path_outside_station' });
    return;
  }

  let messages;
  try {
    messages = await tailMessages(safeTranscriptPath, tail);
  } catch (err) {
    if (err.code === 'ENOENT') {
      sendJson(res, 404, { error: 'transcript_not_found' });
      return;
    }
    console.error(`[session-console] transcript read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'transcript_read_failed' });
    return;
  }

  // SMO-M35/H: additive — `events` is a second, independent extraction
  // pass over the same transcript. A failure here must not fail the whole
  // request (today's consumers only read `messages`), so it degrades to an
  // empty array rather than a 502.
  let events = [];
  try {
    events = await tailSystemEvents(safeTranscriptPath, 60);
    if (messages.length > 0) {
      // Clip to the same window `messages` covers — otherwise, with a
      // small `tail`, events from hours before the oldest returned
      // message would sit at the top of the chat (card's own warning).
      const cutoff = messages[0].at;
      if (cutoff) events = events.filter((e) => !e.at || e.at >= cutoff);
    }
  } catch (err) {
    console.error(`[session-console] system-events read error for ${station}/${short}: ${err.message}`);
    events = [];
  }

  // SMO-M36/C: current context size (last main-thread assistant usage),
  // read from the file's tail only; absent when unknown, never 0.
  const contextTokens = readContextTokens(safeTranscriptPath);
  const body = { messages, events };
  if (contextTokens !== undefined) body.contextTokens = contextTokens;
  sendJson(res, 200, body);
}

/** Maximum file size (bytes) the /file endpoint will serve. */
const FILE_MAX_BYTES = 50 * 1024 * 1024; // 50 MB

/**
 * `GET /sessions/:station/:short/file?path=<absolute path urlencoded>`
 *
 * SMO-M29 (3A): serves a file that a session delivered via `SendUserFile`.
 *
 * Security model: the file is served ONLY if the requested `path` (after
 * realpath normalisation) appears verbatim in a `SendUserFile` tool_use
 * `input.files` entry in this session's own transcript.  Realpath is
 * compared on both sides so symlinks and `..` segments in the stored path
 * cannot be used to serve a different file.  If `realpath` fails on either
 * side (file removed, dangling symlink) the check fails closed → 404.
 *
 * Additional guards: the file must be a regular file (no device nodes, no
 * FIFOs) and ≤ 50 MB.  The auth and rate-limit layers are identical to the
 * transcript endpoint — this route sits in the same `READ_ROUTES` set.
 */
async function handleFile(req, res, station, short, query) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const rawPath = query.get('path');
  if (!rawPath || typeof rawPath !== 'string' || !rawPath.startsWith('/')) {
    sendJson(res, 400, { error: 'missing_or_relative_path' });
    return;
  }

  // Load transcript path from state.json (same as handleTranscript).
  const dir = STATIONS.get(station);
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }
  const transcriptPath = state.linkScanPath;
  if (!transcriptPath || typeof transcriptPath !== 'string') {
    sendJson(res, 404, { error: 'no_transcript_path' });
    return;
  }

  let safeTranscriptPath;
  try {
    safeTranscriptPath = assertContains(dir, transcriptPath);
  } catch {
    sendJson(res, 502, { error: 'transcript_path_outside_station' });
    return;
  }

  // Extract every path that this session legitimately sent via SendUserFile.
  let allowedPaths;
  try {
    allowedPaths = await extractSendUserFilePaths(safeTranscriptPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      sendJson(res, 404, { error: 'transcript_not_found' });
      return;
    }
    console.error(`[session-console] transcript read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'transcript_read_failed' });
    return;
  }

  // Normalise the requested path with realpath, then compare against each
  // allowed path (also normalised). Both realpaths must succeed — a missing
  // file fails closed, never open.
  let requestedReal;
  try {
    requestedReal = fs.realpathSync(rawPath);
  } catch {
    sendJson(res, 404, { error: 'file_not_found' });
    return;
  }

  let matched = false;
  for (const ap of allowedPaths) {
    let apReal;
    try {
      apReal = fs.realpathSync(ap);
    } catch {
      continue; // path stored in transcript no longer resolvable — skip
    }
    if (apReal === requestedReal) {
      matched = true;
      break;
    }
  }

  if (!matched) {
    // 404, not 403: do not confirm whether the path exists elsewhere.
    sendJson(res, 404, { error: 'file_not_in_session' });
    return;
  }

  // Stat the resolved path: must be a regular file, must be within the size cap.
  let stat;
  try {
    stat = fs.statSync(requestedReal);
  } catch {
    sendJson(res, 404, { error: 'file_not_found' });
    return;
  }
  if (!stat.isFile()) {
    sendJson(res, 404, { error: 'not_a_file' });
    return;
  }
  if (stat.size > FILE_MAX_BYTES) {
    sendJson(res, 413, { error: 'file_too_large' });
    return;
  }

  const name = require('node:path').basename(requestedReal);
  const mime = mimeFromExtension(name);
  const encoded = encodeURIComponent(name);

  res.writeHead(200, {
    'content-type': mime,
    'content-length': String(stat.size),
    'content-disposition': `inline; filename*=UTF-8''${encoded}`,
  });

  const stream = fs.createReadStream(requestedReal);
  stream.pipe(res);
  stream.on('error', (err) => {
    console.error(`[session-console] file read error for ${requestedReal}: ${err.message}`);
    if (!res.writableEnded) res.end();
  });
}

/**
 * `GET /sessions/:station/:short/question` — SMO-M29 (6A).
 *
 * Auth/scope identical to `handleTranscript`/`handleFile` above: a read
 * verb, no `verifyUnlock`, gated only by the shared Bearer token + the
 * per-token read rate limiter at dispatch time (this route sits in the same
 * `READ_ROUTES` set).
 *
 * `state.json`'s own `block` (per the card's spike) carries only
 * `question`/`options` per question — `header`/`multiSelect` are read from
 * the transcript's own pending `AskUserQuestion` tool_use via
 * `findPendingAskUserQuestion`. If that lookup fails or finds nothing,
 * `header`/`multiSelect` are reported `null` rather than guessed — the
 * card's own "اگر پیدا نشد، multiSelect:null" rule.
 *
 * `snapshot` is `hashQuestionBlock(block)` (SMO-M33/3; `lib/answer.js` —
 * see that function's own docstring for the measured real shape of
 * `block` and why the hash is a semantic projection, not a raw
 * `JSON.stringify`) — the exact value `POST .../answer` must echo back,
 * so a block that changed between this read and that write is caught,
 * never silently answered against stale options.
 *
 * SMO-M33/3 item 2, generalised by SMO-M33/7: `multiSelect` is never
 * guessed. Per question, in order: the transcript's own pending
 * `AskUserQuestion` (`pending[i].multiSelect`, real-time but can lag, see
 * `resolveQuestionShapes`'s own docstring in `lib/answer.js`); else the
 * shape cache (`lib/question-shape-cache.js`) for this exact snapshot —
 * filled by an earlier GET's own peek below, or by `handleAnswer`'s POST
 * peek, whichever ran first; else `null`, UNRESOLVED. This route never
 * peeks SYNCHRONOUSLY — the panel polls it every 3s while blocked
 * (`session-chat.tsx`'s `questionPollRef`), and a peek is a real pty
 * `claude attach` that must serialize with `handleAnswer`'s own attaches
 * via `tryAcquireAnswerLock`. Instead, the first response that still has
 * an unresolved question kicks off exactly ONE background peek (never
 * awaited — the response is sent first, with `multiSelect: null` for
 * whatever is still unknown) that fills the cache for the NEXT poll tick
 * to pick up. `tryAcquireAnswerLock` itself is what stops a second
 * concurrent peek: a kickoff that can't acquire the lock (another peek
 * already running, or `handleAnswer` mid-POST) simply does nothing this
 * tick rather than queuing or retrying — the poll loop tries again in 3s
 * regardless. `multiSelect: null` reaching the panel means render radio
 * (never checkboxes) for it — the previous "null/true ⇒ checkboxes"
 * default was the reported bug (a real single-select question rendered as
 * checkboxes).
 */
async function handleQuestion(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const dir = STATIONS.get(station);
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  const block = state.block;
  if (!block || !Array.isArray(block.questions) || block.questions.length === 0) {
    sendEmpty(res, 204);
    return;
  }

  const snapshot = hashQuestionBlock(block);

  let pending = null;
  const transcriptPath = state.linkScanPath;
  if (transcriptPath && typeof transcriptPath === 'string') {
    try {
      const safeTranscriptPath = assertContains(dir, transcriptPath);
      pending = await findPendingAskUserQuestion(safeTranscriptPath);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.error(`[session-console] question transcript lookup failed for ${station}/${short}: ${err.message}`);
      }
      // Missing/unreadable/outside-station transcript: fall through with
      // header/multiSelect left null below, never guessed.
    }
  }

  // SMO-M33/7: per-question fallback chain — transcript, then cache; a
  // cache miss (or a cache hit for the WRONG snapshot, already evicted by
  // `getCachedQuestionShapes` itself) leaves `multiSelect: null` and marks
  // `needsPeek` so exactly one background peek is kicked off below, never
  // inline — see this function's own docstring for why.
  const cached = getCachedQuestionShapes(station, short, snapshot);
  let needsPeek = false;
  const questions = block.questions.map((q, i) => {
    const t = pending && pending[i];
    let multiSelect = t && typeof t.multiSelect === 'boolean' ? t.multiSelect : null;
    if (multiSelect === null && cached && cached[i] && typeof cached[i].multiSelect === 'boolean') {
      multiSelect = cached[i].multiSelect;
    }
    if (multiSelect === null) needsPeek = true;
    return {
      question: q && q.question,
      header: t && typeof t.header === 'string' ? t.header : null,
      multiSelect,
      options: Array.isArray(q && q.options)
        ? q.options.map((o) => ({ label: o && o.label, description: o && o.description }))
        : [],
    };
  });

  sendJson(res, 200, { questions, snapshot });

  if (needsPeek) {
    // Fire-and-forget, strictly AFTER the response above — never let a
    // slow/stuck peek hold up this poll tick. `tryAcquireAnswerLock` is
    // the single gate against a second concurrent peek (or racing
    // `handleAnswer`'s own attach) for this session; a failed acquire
    // here means skip silently, the next poll (3s) tries again.
    const lockKey = `${station}/${short}`;
    if (tryAcquireAnswerLock(lockKey)) {
      peekQuestionShapes({ claudeBin: CLAUDE_RUNNER_BIN, stationDir: dir, short, block, snapshot, config })
        .then((peeked) => {
          if (peeked.ok) setCachedQuestionShapes(station, short, snapshot, peeked.questions);
        })
        .catch((err) => {
          console.error(`[session-console] background question shape peek failed for ${station}/${short}: ${err.message}`);
        })
        .finally(() => releaseAnswerLock(lockKey));
    }
  }
}

/**
 * `GET /sessions/:station/:short/tasks` (SMO-M31/11b) — the session's own
 * task-list card in the panel's chat. Derived purely from the transcript's
 * `TodoWrite`/`TaskCreate`/`TaskUpdate` tool_use calls (`lib/tasks.js`); no
 * state.json field is involved, same posture as `/question` reading the
 * transcript for `header`/`multiSelect`. A session with no such calls yet
 * simply has an empty list — not an error.
 */
async function handleTasks(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const dir = STATIONS.get(station);
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  const transcriptPath = state.linkScanPath;
  if (!transcriptPath || typeof transcriptPath !== 'string') {
    // No transcript yet (brand-new session) ⇒ no tasks yet, not an error.
    sendJson(res, 200, { tasks: [] });
    return;
  }

  let safeTranscriptPath;
  try {
    safeTranscriptPath = assertContains(dir, transcriptPath);
  } catch {
    sendJson(res, 502, { error: 'transcript_path_outside_station' });
    return;
  }

  let tasks;
  try {
    tasks = await extractTasks(safeTranscriptPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      sendJson(res, 200, { tasks: [] });
      return;
    }
    console.error(`[session-console] tasks read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'tasks_read_failed' });
    return;
  }

  sendJson(res, 200, { tasks });
}

/**
 * `GET /sessions/:station/:short/subagents` (SMO-M35/E). Same posture as
 * `handleTasks` above: GET, no unlock header, the generic read rate
 * bucket, always `200` with `{subagents: []}` when there is nothing yet —
 * a session with no `Agent` tool calls is not an error. Derived purely
 * from the transcript (`lib/subagents.js`); no `state.json` field used.
 */
async function handleSubagents(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const dir = STATIONS.get(station);
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  const transcriptPath = state.linkScanPath;
  if (!transcriptPath || typeof transcriptPath !== 'string') {
    sendJson(res, 200, { subagents: [] });
    return;
  }

  let safeTranscriptPath;
  try {
    safeTranscriptPath = assertContains(dir, transcriptPath);
  } catch {
    sendJson(res, 502, { error: 'transcript_path_outside_station' });
    return;
  }

  let subagents;
  try {
    subagents = await extractSubagents(safeTranscriptPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      sendJson(res, 200, { subagents: [] });
      return;
    }
    console.error(`[session-console] subagents read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'subagents_read_failed' });
    return;
  }

  sendJson(res, 200, { subagents });
}

/**
 * SMO-M37/m3 — composes the exact `{state, detail, startedAt, stopped,
 * subagents}` shape `lib/move.js`'s `movability` (and, unmodified, its
 * `rowLoader(stationDir, short)` parameter for `waitUntilMovable`) take,
 * from the SAME two sources `handleStop`/`handleSubagents` above already
 * read — never a second, divergent reader of `state.json` or the
 * transcript. Also carries the raw `row` (`listAgents`'s own entry —
 * `sessionId`/`cwd`/`startedAt`) and `rawState` (the full `state.json`
 * object `moveSession` itself needs for `.respawnFlags`/`.linkScanPath`),
 * so one call here is enough for both the movability check AND, once it
 * says `ok:true`, the move itself — no second listing, no second
 * `readJobState`.
 *
 * Resolves `null` when the row or its `state.json` is gone (job dir
 * raced away under a stop/archive, or a bad `listAgents` call) —
 * `waitUntilMovable`'s own contract already treats that as "not movable
 * this tick", never a terminal error; `handleMove`'s own direct call
 * treats it as `session_not_found`.
 */
async function loadMovabilityRow(dir, short) {
  if (gapcode.isAppServerDir(dir)) {
    try {
      const row = await gapcode.findThread(dir, short);
      if (!row) return null;
      return {
        row,
        rawState: { state: row.state, sessionId: row.sessionId, cwd: row.cwd },
        state: row.state,
        detail: row.detail,
        startedAt: row.startedAt,
        stopped: row.state === 'stopped',
        subagents: [],
      };
    } catch (err) {
      console.error(`[session-console] move: GapCode lookup failed for ${short}: ${err.message}`);
      return null;
    }
  }
  let listResult;
  try {
    listResult = await listAgents(CLAUDE_RUNNER_BIN, dir);
  } catch {
    return null;
  }
  if (!listResult.ok) return null;
  const row = listResult.agents.find(
    (agent) => agent && agent.kind === 'background' && agent.id === short
  );
  if (!row) return null;

  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] move: state.json read error for ${short}: ${err.message}`);
    return null;
  }
  if (!state) return null;

  let subagents = [];
  const transcriptPath = state.linkScanPath;
  if (typeof transcriptPath === 'string' && transcriptPath) {
    try {
      const safeTranscriptPath = assertContains(dir, transcriptPath);
      subagents = await extractSubagents(safeTranscriptPath);
    } catch (err) {
      // Same posture as `handleSubagents`: a missing transcript is simply
      // "no subagents yet", never an error that should block a move.
      // Anything else (path escaping the station, a read failure) is
      // logged but still treated as "none seen" — `movability`'s own
      // default for an absent list is permissive, and the transcript
      // path is not something a caller can fix by retrying `/move`.
      if (!err || err.code !== 'ENOENT') {
        console.error(`[session-console] move: subagents read error for ${short}: ${err && err.message}`);
      }
      subagents = [];
    }
  }

  return {
    row,
    rawState: state,
    state: state.state,
    detail: state.detail,
    startedAt: row.startedAt,
    stopped: state.state === 'stopped',
    subagents,
  };
}

async function moveToStation({ from, to, short, loaded }) {
  const fromDir = STATIONS.get(from);
  const toDir = STATIONS.get(to);
  if (!fromDir || !toDir) return { ok: false, error: 'unknown_station' };
  if (!gapcode.isAppServerDir(toDir)) {
    if (gapcode.isAppServerDir(fromDir)) return { ok: false, error: 'app_server_to_claude_move_unsupported' };
    return moveSession({
      claudeBin: CLAUDE_RUNNER_BIN,
      stations: STATIONS,
      from,
      to,
      row: loaded.row,
      state: loaded.rawState,
      continuePrompt: config.moveContinuePromptTemplate(from, to),
    });
  }

  const sessionId = loaded.rawState?.sessionId || loaded.row?.sessionId;
  const cwd = loaded.rawState?.cwd || loaded.row?.cwd;
  if (!sessionId || !cwd) return { ok: false, error: 'missing_session_metadata' };

  let messages;
  try {
    if (gapcode.isAppServerDir(fromDir)) {
      messages = await gapcode.gapcodeTranscript(fromDir, sessionId, 60);
    } else {
      const transcriptPath = loaded.rawState?.linkScanPath;
      if (typeof transcriptPath !== 'string' || !transcriptPath) return { ok: false, error: 'missing_transcript_path' };
      messages = await tailMessages(assertContains(fromDir, transcriptPath), 60);
    }
  } catch (err) {
    return { ok: false, error: `transfer_transcript_failed: ${err.message}` };
  }

  try {
    const result = await gapcode.gapcodeTransfer(toDir, {
      name: loaded.row.name || `انتقال از ${from} (${short})`,
      cwd,
      sourceStation: from,
      sourceShort: short,
      messages,
    });
    return { ok: true, ...result };
  } catch (err) {
    return { ok: false, error: err.message || 'gapcode_transfer_failed' };
  }
}

// --- Write verbs (card 30) ---------------------------------------------------
//
// Three, and only three — the card's own "واژگان بسته‌ی فعل‌ها" rule (§1
// decision 2) is as true for these as for the read verbs above. Every one
// follows the same order: validate station/short/code → verify the
// X-Console-Unlock header for the EXACT required class → per-user write
// rate limit(s) → parse body → do the one fixed thing. No argv, no flag,
// no shell command here is ever built from the HTTP body — `lib/
// messenger.js` and `lib/successor.js` both only ever interpolate a FILE
// PATH into their fixed prompt templates, never the body's own text
// (`pass:`'s own grep check).

async function handleMessage(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const unlock = verifyUnlock(req, 'write');
  if (!unlock) {
    sendEmpty(res, 401);
    return;
  }

  if (!writeRateLimiter.tryWrite(unlock.userId)) {
    sendJson(res, 429, { error: 'write_rate_limited' });
    return;
  }
  if (!writeRateLimiter.tryMessageDay(unlock.userId)) {
    sendJson(res, 429, { error: 'message_daily_limit' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req, config.maxWriteBodyBytes);
  } catch {
    sendJson(res, 400, { error: 'invalid_body' });
    return;
  }
  const text = typeof body.text === 'string' ? body.text : '';
  if (!text) {
    sendJson(res, 400, { error: 'missing_text' });
    return;
  }

  // SMO-M35/A: optional `mode: 'wait' | 'urgent'` — missing/invalid falls
  // back to `'wait'` (today's behaviour, unchanged). `'urgent'` is only
  // meaningful on the `attach` path below (it interrupts the target's own
  // pty before typing); the `messenger` fallback branch has no pty to
  // interrupt and ignores it.
  const mode = body.mode === 'urgent' ? 'urgent' : 'wait';

  // 🔴 Card bullet 11: the recipient is addressed by NAME, read from a
  // FRESH `claude agents --json --all` taken THIS request — never from
  // the HTTP body, which never carries a name at all.
  const sessions = await listAllSessions(CLAUDE_RUNNER_BIN, STATIONS);
  const target = sessions.find((s) => s.station === station && s.id === short);
  if (!target || !target.name) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  const dir = STATIONS.get(station);

  if (gapcode.isAppServerDir(dir)) {
    try {
      sendJson(res, 200, await gapcode.gapcodeSend(dir, target.sessionId, text, mode));
    } catch (err) {
      console.error(`[session-console] gapcode message error for ${station}/${short}: ${err.message}`);
      sendJson(res, 200, { delivered: false, reason: err.message });
    }
    return;
  }

  // SMO-M30/9: `messenger` (the original one-shot `claude -p` + SendMessage
  // path) is now the FALLBACK ONLY, behind `SESSION_CONSOLE_MESSAGE_MODE`.
  // Default/`attach` types the text straight into the target's own
  // `claude attach` pty — see `handleMessageViaAttach` below for why.
  if (config.messageMode === 'messenger') {
    try {
      const result = await sendMessage({
        claudeBin: CLAUDE_RUNNER_BIN,
        stationDir: dir,
        short,
        targetName: target.name,
        text,
      });
      sendJson(res, 200, result);
    } catch (err) {
      console.error(`[session-console] message error for ${station}/${short}: ${err.stack || err.message}`);
      sendJson(res, 500, { error: 'internal_error' });
    }
    return;
  }

  await handleMessageViaAttach(res, station, short, dir, target, text, mode);
}

/**
 * SMO-M30/9: delivers `text` as a REAL user turn in the target's own
 * session — typed into `claude attach <short>`'s pty, exactly like
 * `lib/answer.js` already does to answer a question, generalised by
 * `lib/attach-send.js`/`lib/attach_send.py` to type free text instead of a
 * fixed key sequence. Replaces the one-shot `claude -p` + SendMessage
 * round trip (now the `messenger` fallback above): no extra model call,
 * no `<cross-session-message>` wrapper, no reply routed back to a socket
 * that may no longer exist.
 *
 * Shares `lib/answer.js`'s per-`${station}/${short}` lock with
 * `POST .../answer` — both now drive the SAME pty mechanism on the same
 * session, and a concurrent answer + message would otherwise race two
 * `claude attach` clients' keystrokes into one input box.
 *
 * SMO-M35/A: `mode === 'urgent'` interrupts the target's CURRENT turn
 * (`lib/interrupt.js`'s `interruptSession`) before typing — under the SAME
 * lock as the send below, since both drive the one shared pty. A
 * successful interrupt flips `wasAlreadyWorking` to `false` (the target is
 * no longer mid-turn, so `pollForDeliveryEvidence`'s short window applies
 * again); a FAILED interrupt does not block the send — the card's own
 * rule is "send anyway, report `interrupt: {ok:false, evidence}`, never
 * a 502" — so the text still goes in and `wasAlreadyWorking` is left as
 * originally captured.
 */
async function handleMessageViaAttach(res, station, short, dir, target, text, mode) {
  // 🔴 Re-read state fresh, never trust the `listAllSessions` enrichment
  // for this: an open `AskUserQuestion` (`state.block`) must block typing
  // regardless of how recently the panel's own GET ran — same "never
  // guess" posture `handleAnswer`'s own snapshot re-check uses.
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  // SMO-M31/9b: captured BEFORE the wake branch below can change it — "was
  // this target already working on its OWN turn before we typed anything"
  // decides whether `pollForDeliveryEvidence` may trust a bare
  // `state === 'working'` snapshot as evidence (it may not, if so: that
  // was already true and this message may just be sitting queued).
  const wasAlreadyWorking = state.state === 'working';

  // SMO-M31/9c: computed once, reused by both the unconditional check right
  // below (open question blocks typing regardless of running state) and
  // `decideNotRunningRoute` further down (so that pure function stays
  // correct on its own terms, never by relying on this early return having
  // already run).
  const hasOpenQuestion = Boolean(
    state.block && Array.isArray(state.block.questions) && state.block.questions.length > 0
  );

  if (hasOpenQuestion) {
    // Card bullet 1: "blocked + status=waiting (an open AskUserQuestion):
    // don't type." Typing free text into an open question's option list
    // would corrupt it instead of delivering a message — the panel's job
    // here is to show the question card (`GET .../question`), not retry.
    sendJson(res, 409, { error: 'question_open' });
    return;
  }

  const running = typeof target.pid === 'number';
  if (!running) {
    // SMO-M31/9c (fix): previously `target.state === 'blocked'` short-
    // circuited straight to `409 session_blocked_needs_wake` here, on the
    // theory that a dead-but-blocked session is the SAME ambiguity
    // `handleWake`'s own rule 7 guards ("stuck on a prompt" vs "genuinely
    // idle, no process"). That ambiguity requires a LIVE process — with no
    // pid there is none, and the one real ambiguity (an open question) was
    // already ruled out by `hasOpenQuestion` above. A real secretary
    // session observed `state=blocked`, no pid, no open question, just
    // waiting for an ordinary chat message — and got stuck behind this
    // 409 forever, since nothing here ever retries with `confirmNoProcess`
    // the way the panel's own `/wake` button does. `decideNotRunningRoute`
    // now routes `blocked` through the SAME wake path as `stopped`/`done`/
    // `failed`.
    const route = decideNotRunningRoute(target.state, hasOpenQuestion, config.wakeableStates);
    if (route.route === 'reject') {
      sendJson(
        res,
        409,
        route.error === 'not_wakeable' ? { error: 'not_wakeable', state: target.state } : { error: route.error }
      );
      return;
    }

    const availableMb = memAvailableMb();
    if (availableMb === null || availableMb < config.wakeMinAvailableMb) {
      sendJson(res, 503, {
        error: 'insufficient_memory',
        availableMb,
        requiredMb: config.wakeMinAvailableMb,
      });
      return;
    }

    if (!hasValidRespawnFlags(state.respawnFlags)) {
      sendJson(res, 409, { error: 'missing_respawn_flags' });
      return;
    }

    const originalState = target.state;
    const wakeResult = await attemptWake({
      claudeBin: CLAUDE_RUNNER_BIN,
      stationDir: dir,
      short,
      cwd: state.cwd,
      sessionId: target.sessionId,
      respawnFlags: state.respawnFlags,
    });
    if (!wakeResult.ok) {
      if (wakeResult.error === 'missing_respawn_flags') {
        sendJson(res, 409, { error: 'missing_respawn_flags' });
        return;
      }
      const errorBody = { error: wakeResult.error };
      if (wakeResult.quota) errorBody.quota = wakeResult.quota;
      sendJson(res, 502, errorBody);
      return;
    }
    const evidence = await pollForWakeEvidence(CLAUDE_RUNNER_BIN, STATIONS, station, short, originalState);
    if (!evidence.woken) {
      sendJson(res, 502, { error: 'wake_failed_before_message', reason: evidence.reason });
      return;
    }
  }

  const lockKey = `${station}/${short}`;
  if (!tryAcquireAnswerLock(lockKey)) {
    sendJson(res, 409, { error: 'attach_in_progress' });
    return;
  }

  try {
    // SMO-M35/A: under the SAME lock as the send below — interrupt and
    // send both drive the one shared pty, and a concurrent GET/answer
    // attach must never race either of them.
    let interruptResult = null;
    let effectiveWasAlreadyWorking = wasAlreadyWorking;
    if (mode === 'urgent') {
      interruptResult = await interruptSession({ claudeBin: CLAUDE_RUNNER_BIN, stationDir: dir, short });
      if (interruptResult.ok) {
        // No longer mid-turn — the short poll window applies again, same
        // as a target that was idle to begin with.
        effectiveWasAlreadyWorking = false;
      }
      // A failed interrupt does NOT block the send (card's own rule) —
      // `effectiveWasAlreadyWorking` is left as originally captured.
    }

    const baselineBytes = timelineBaselineBytes(dir, short);
    const filePath = writeSecretTempFile('session-console-message', text);
    try {
      const sendResult = await runAttachSend({
        claudeBin: CLAUDE_RUNNER_BIN,
        stationDir: dir,
        short,
        textFilePath: filePath,
        timeoutMs: config.messageAttachTimeoutMs,
      });
      if (!sendResult.ok) {
        const body = { delivered: false, reason: sendResult.error };
        if (interruptResult) body.interrupt = interruptResult;
        sendJson(res, 200, body);
        return;
      }
      // SMO-M31/9b: `wasAlreadyWorking` makes the poll widen its window
      // and require an actual matching user turn (`message_matched`)
      // instead of trusting a `state === 'working'` snapshot that was
      // already true before this message existed — see
      // `lib/messenger.js`'s own comment on `pollForDeliveryEvidence`.
      const delivery = await pollForDeliveryEvidence(dir, short, baselineBytes, {
        wasAlreadyWorking: effectiveWasAlreadyWorking,
        sentText: text,
        transcriptPath: state.linkScanPath || null,
      });
      const body = { delivered: delivery.delivered, evidence: delivery.evidence, queued: delivery.queued };
      if (interruptResult) body.interrupt = interruptResult;
      sendJson(res, 200, body);
    } finally {
      removeTempFile(filePath);
    }
  } catch (err) {
    console.error(`[session-console] message (attach) error for ${station}/${short}: ${err.stack || err.message}`);
    if (!res.writableEnded) sendJson(res, 500, { error: 'internal_error' });
  } finally {
    releaseAnswerLock(lockKey);
  }
}

async function handleStop(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const unlock = verifyUnlock(req, 'destructive');
  if (!unlock) {
    sendEmpty(res, 401);
    return;
  }

  if (!writeRateLimiter.tryWrite(unlock.userId)) {
    sendJson(res, 429, { error: 'write_rate_limited' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req, config.maxWriteBodyBytes);
  } catch {
    sendJson(res, 400, { error: 'invalid_body' });
    return;
  }
  const confirmWorking = body.confirmWorking === true;

  const dir = STATIONS.get(station);
  if (gapcode.isAppServerDir(dir)) {
    try {
      const thread = await gapcode.findThread(dir, short);
      if (!thread) {
        sendJson(res, 404, { error: 'session_not_found' });
        return;
      }
      if (thread.state === 'working' && !confirmWorking) {
        sendJson(res, 409, { error: 'session_working', state: 'working' });
        return;
      }
      await gapcode.gapcodeStop(dir, thread.sessionId);
      sendJson(res, 200, { state: 'stopped' });
    } catch (err) {
      console.error(`[session-console] gapcode stop error for ${station}/${short}: ${err.message}`);
      sendJson(res, 500, { error: 'internal_error' });
    }
    return;
  }
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  // Card's T9 control: never `stop` a `working` session without the
  // caller explicitly having shown the human a second confirmation
  // ("می‌دانم در حال کار است") — `confirmWorking` is that confirmation,
  // never assumed.
  if (state.state === 'working' && !confirmWorking) {
    sendJson(res, 409, { error: 'session_working', state: state.state });
    return;
  }

  try {
    const result = await stopSession(CLAUDE_RUNNER_BIN, dir, short);
    if (!result.ok) {
      sendJson(res, 502, { error: result.error });
      return;
    }
    sendJson(res, 200, { state: 'stopped' });
  } catch (err) {
    console.error(`[session-console] stop error for ${station}/${short}: ${err.stack || err.message}`);
    sendJson(res, 500, { error: 'internal_error' });
  }
}

/**
 * Runs the queued half of a move after a `202 {queued:true}` response has
 * already gone out: waits for `movability` to say `ok:true` three
 * consecutive reads in a row (`lib/move.js`'s own `waitUntilMovable`),
 * then runs `moveSession` exactly like the immediate path does. Every
 * transition — queued (already recorded by the caller before this runs),
 * `moving`, `done`/`failed` — goes through `recordMove`. `moveLocks` is
 * released in a `finally` no matter how this resolves, so a session that
 * fails here is immediately eligible for a fresh `/move` call, not stuck
 * behind a lock nobody will ever clear.
 */
async function runQueuedMove(station, to, short, dir) {
  const moveKey = `${station}/${short}`;
  try {
    const waited = await waitUntilMovable(dir, short, loadMovabilityRow, {
      timeoutMs: config.moveWaitTimeoutMs,
      intervalMs: config.moveWaitIntervalMs,
    });
    if (!waited.ok) {
      recordMove({ from: station, to, short, status: 'failed', reason: waited.reason });
      return;
    }

    recordMove({ from: station, to, short, status: 'moving' });

    const loaded = await loadMovabilityRow(dir, short);
    if (!loaded) {
      recordMove({ from: station, to, short, status: 'failed', reason: 'session_not_found' });
      return;
    }

    const result = await moveToStation({ from: station, to, short, loaded });

    if (!result.ok) {
      recordMove({
        from: station,
        to,
        short,
        status: 'failed',
        reason: result.error,
        quota: result.quota,
        stoppedOnly: result.stoppedOnly,
      });
      return;
    }

    recordMove({
      from: station,
      to,
      short,
      status: 'done',
      sessionId: result.sessionId,
      idle: result.idle,
      archiveError: result.archiveError,
      sourcePreserved: result.sourcePreserved,
      transferMode: result.transferMode,
    });
  } catch (err) {
    console.error(`[session-console] move ${moveKey} -> ${to}: unhandled error: ${err.stack || err.message}`);
    recordMove({ from: station, to, short, status: 'failed', reason: 'internal_error' });
  } finally {
    moveLocks.delete(moveKey);
  }
}

/**
 * `POST /sessions/:station/:short/move` — SMO-M37/m3, wire contract
 * STATION_MOVE_PACK.md Decision 7. `copy:`'s own order: validate
 * station/short → `verifyUnlock(req, 'destructive')` → per-user write
 * rate limit → `readJsonBody` → the one fixed thing (here: either move
 * now, or queue and move once `movability` says so).
 *
 * `to` must be a key of `STATIONS` (`unknown_target_station`, 400) and
 * different from `station` (`already_on_station`, 409) BEFORE the
 * `moveLocks` check — an obviously-bad request must never take the lock
 * away from a real move already in flight. `moveLocks` then makes "one
 * move per `${station}/${short}` at a time" true for both branches below,
 * not just the queued one.
 */
async function handleMove(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const unlock = verifyUnlock(req, 'destructive');
  if (!unlock) {
    sendEmpty(res, 401);
    return;
  }

  if (!writeRateLimiter.tryWrite(unlock.userId)) {
    sendJson(res, 429, { error: 'write_rate_limited' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req, config.maxWriteBodyBytes);
  } catch {
    sendJson(res, 400, { error: 'invalid_body' });
    return;
  }

  const to = typeof body.to === 'string' ? body.to : null;
  const wait = body.wait === true;

  if (!to || !config.stationKeyPattern.test(to) || !STATIONS.has(to)) {
    sendJson(res, 400, { error: 'unknown_target_station' });
    return;
  }
  if (to === station) {
    sendJson(res, 409, { error: 'already_on_station' });
    return;
  }

  const moveKey = `${station}/${short}`;
  if (moveLocks.has(moveKey)) {
    sendJson(res, 409, { error: 'move_in_progress' });
    return;
  }
  moveLocks.add(moveKey);

  const dir = STATIONS.get(station);
  let loaded;
  try {
    loaded = await loadMovabilityRow(dir, short);
  } catch (err) {
    moveLocks.delete(moveKey);
    console.error(`[session-console] move load error for ${moveKey}: ${err.stack || err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!loaded) {
    moveLocks.delete(moveKey);
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  const verdict = movability(
    { state: loaded.state, detail: loaded.detail, startedAt: loaded.startedAt, stopped: loaded.stopped },
    loaded.subagents
  );

  if (!verdict.ok) {
    if (!wait) {
      moveLocks.delete(moveKey);
      sendJson(res, 409, { error: 'session_busy', reason: verdict.reason });
      return;
    }

    recordMove({ from: station, to, short, status: 'queued', reason: verdict.reason });
    sendJson(res, 202, { queued: true, reason: verdict.reason });
    // Lock stays held — `runQueuedMove` releases it in its own `finally`,
    // whichever way the wait/move ends up resolving.
    runQueuedMove(station, to, short, dir);
    return;
  }

  let result;
  try {
    result = await moveToStation({ from: station, to, short, loaded });
  } catch (err) {
    moveLocks.delete(moveKey);
    console.error(`[session-console] move ${moveKey} -> ${to}: unhandled error: ${err.stack || err.message}`);
    sendJson(res, 500, { error: 'internal_error' });
    return;
  }
  moveLocks.delete(moveKey);

  if (!result.ok) {
    recordMove({
      from: station,
      to,
      short,
      status: 'failed',
      reason: result.error,
      quota: result.quota,
      stoppedOnly: result.stoppedOnly,
    });
    sendJson(res, 502, { error: result.error, quota: result.quota, stoppedOnly: result.stoppedOnly });
    return;
  }

  recordMove({
    from: station,
    to,
    short,
    status: 'done',
    sessionId: result.sessionId,
    idle: result.idle,
    archiveError: result.archiveError,
    sourcePreserved: result.sourcePreserved,
    transferMode: result.transferMode,
  });
  sendJson(res, 200, {
    moved: true,
    from: station,
    to,
    short,
    sessionId: result.sessionId,
    idle: result.idle,
    shortId: result.shortId,
    sourcePreserved: result.sourcePreserved,
    transferMode: result.transferMode,
  });
}

/**
 * `GET /moves` — read-only tail of the last `MOVE_LOG_SIZE` move
 * outcomes (card's own cap), newest last, same ordering as `moveLog`
 * itself. In-memory only (see `moveLog`'s own comment) — restart clears
 * it, deliberately.
 */
function handleMoves(req, res) {
  sendJson(res, 200, { moves: moveLog.slice() });
}

/**
 * `POST /sessions/:station/:short/interrupt` — SMO-M35/A. Sends `esc` into
 * the target's own pty (`lib/interrupt.js`'s `interruptSession`) to stop
 * the CURRENT turn without ending the session, unlike `handleStop` above.
 * Guards: `validateStationAndShort` + write rate-limit, same as
 * `handleStop`'s own; and the SAME per-`${station}/${short}` lock
 * `handleAnswer`/`handleMessageViaAttach` already share, since this drives
 * the one pty they do.
 *
 * Deliberate improvement over the card's own guard list: an open
 * `AskUserQuestion` (`state.block`) is refused with the SAME
 * `409 question_open` `handleMessageViaAttach` already uses — `esc` typed
 * into an open question's option list has never been measured and could
 * as easily cancel/corrupt it as interrupt anything; there is no running
 * turn there to interrupt in the first place (a question IS the pause).
 */
async function handleInterrupt(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const unlock = verifyUnlock(req, 'write');
  if (!unlock) {
    sendEmpty(res, 401);
    return;
  }

  if (!writeRateLimiter.tryWrite(unlock.userId)) {
    sendJson(res, 429, { error: 'write_rate_limited' });
    return;
  }

  try {
    await readJsonBody(req, config.maxWriteBodyBytes);
  } catch {
    sendJson(res, 400, { error: 'invalid_body' });
    return;
  }

  const dir = STATIONS.get(station);
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  const hasOpenQuestion = Boolean(
    state.block && Array.isArray(state.block.questions) && state.block.questions.length > 0
  );
  if (hasOpenQuestion) {
    sendJson(res, 409, { error: 'question_open' });
    return;
  }

  const lockKey = `${station}/${short}`;
  if (!tryAcquireAnswerLock(lockKey)) {
    sendJson(res, 409, { error: 'attach_in_progress' });
    return;
  }

  try {
    const result = await interruptSession({ claudeBin: CLAUDE_RUNNER_BIN, stationDir: dir, short });
    sendJson(res, 200, result);
  } catch (err) {
    console.error(`[session-console] interrupt error for ${station}/${short}: ${err.stack || err.message}`);
    if (!res.writableEnded) sendJson(res, 500, { error: 'internal_error' });
  } finally {
    releaseAnswerLock(lockKey);
  }
}

/**
 * Card 55 bullet 11 ("`slug` را نساز، پیدا کن"): `ledger.sh claim --app`
 * only accepts a slug it finds in `apps.tsv` (measured: `cmd_claim`'s own
 * `die` on a miss), so a chain's role CODE (e.g. `PMO`, the same string
 * this route's `:code` param already is) is resolved to a slug by
 * reversing `apps.tsv`'s own columns (col1 slug -> col2 code, here read
 * col2 -> col1). Reads the file fresh every call, same posture as
 * `lib/roles.js`'s `listRoles` — EXC/ORG may add a row between requests.
 * Returns `null` on no match (caller's `409 role_not_in_ledger`); throws
 * on a missing/unreadable file (caller's `503`, a setup fault, not a
 * "this code isn't registered" answer).
 */
function resolveSlugForCode(code) {
  const appsFilePath = process.env.SESSION_CONSOLE_APPS_FILE || config.defaultAppsFile;
  const raw = fs.readFileSync(appsFilePath, 'utf8'); // throws ENOENT -> caller's 503
  const upper = code.toUpperCase();
  for (const line of raw.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const cols = line.split('\t');
    if (cols.length < 2) continue;
    if (cols[1].trim().toUpperCase() === upper) return cols[0].trim();
  }
  return null;
}

async function handleSuccessor(req, res, code) {
  if (!config.chainCodePattern.test(code)) {
    sendJson(res, 400, { error: 'invalid_code' });
    return;
  }

  const unlock = verifyUnlock(req, 'spawn');
  if (!unlock) {
    sendEmpty(res, 401);
    return;
  }

  if (!writeRateLimiter.tryWrite(unlock.userId)) {
    sendJson(res, 429, { error: 'write_rate_limited' });
    return;
  }
  if (!writeRateLimiter.trySuccessorDay(unlock.userId)) {
    sendJson(res, 429, { error: 'successor_daily_limit' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req, config.maxWriteBodyBytes);
  } catch {
    sendJson(res, 400, { error: 'invalid_body' });
    return;
  }
  const userPrompt = typeof body.prompt === 'string' ? body.prompt : '';
  if (!userPrompt) {
    sendJson(res, 400, { error: 'missing_prompt' });
    return;
  }

  // A3: optional preferred station from the panel. The panel already
  // validated it against the caller instance's allowed list; here it is
  // re-checked against this service's own closed-vocabulary STATIONS map
  // (planSuccessor returns `invalid_station` otherwise). Never a
  // pass-through: an unknown value is a 400, not a guess.
  const preferredStation = typeof body.station === 'string' && body.station.trim() ? body.station.trim() : null;

  // 🔴 Card bullet 14: "هیچ سشنی با آن CODE نباشد ⇒ 422 no_such_chain
  // (زنجیره‌ی تازه کار سعید است)." This service never creates a chain
  // from nothing — `planSuccessor` only ever derives from an existing
  // live self OR (card 55 م‌۸) the newest DEAD member of an otherwise
  // fully closed chain.
  const sessions = await listAllSessions(CLAUDE_RUNNER_BIN, STATIONS);
  let plan = planSuccessor(sessions, STATIONS, code, preferredStation);
  if (!plan.ok) {
    if (plan.error === 'no_such_chain') {
      sendJson(res, 422, { error: 'no_such_chain' });
      return;
    }
    if (plan.error === 'invalid_station') {
      sendJson(res, 400, { error: 'invalid_station' });
      return;
    }
    // respawnFlags missing/empty/malformed — never guessed (card's 🔴 rule).
    sendJson(res, 409, { error: plan.error });
    return;
  }

  // Card 55 م‌۸/م‌۹: a fully closed chain needs a FRESH code from the
  // ledger (never `nextName`) before `flags`/`newName` can be computed —
  // `planSuccessor` deliberately stopped short of that above, since it
  // must stay synchronous and never shell out. م‌۷'s live-chain path
  // (`plan.closedChain === false`) skips all of this — same behavior as
  // before this card, no `claim` call, no ledger write.
  if (plan.closedChain) {
    let slug;
    try {
      slug = resolveSlugForCode(plan.roleCode);
    } catch (err) {
      console.error(`[session-console] apps.tsv read error: ${err.message}`);
      sendJson(res, 503, { error: 'apps_file_unavailable' });
      return;
    }
    if (!slug) {
      sendJson(res, 409, { error: 'role_not_in_ledger' });
      return;
    }

    let roleRow = null;
    try {
      roleRow = listRoles(STATIONS).roles.find((r) => r.code === plan.roleCode) || null;
    } catch {
      // roles.json unavailable/malformed is NOT fatal on this path — the
      // only thing it is used for here is the title/name text, which has
      // a safe `label`/bare-code fallback below (bullet 11 only requires
      // station/cwd/model when BUILDING a chain from nothing, which this
      // path never does — those already came from the dead member).
      roleRow = null;
    }

    const titleTemplate = roleRow && typeof roleRow.titleTemplate === 'string' ? roleRow.titleTemplate : null;
    const label = (roleRow && typeof roleRow.label === 'string' && roleRow.label) || plan.roleCode;
    const topic = extractTopicFromDeadName(titleTemplate, plan.deadMemberName);
    const claimTitle = topic || label;

    const claim = await claimLedgerCode(slug, claimTitle);
    if (!claim.ok) {
      console.error(`[session-console] ledger claim failed for ${plan.roleCode}: ${claim.error}`);
      sendJson(res, 409, { error: 'ledger_claim_failed' });
      return;
    }

    const newName = buildClosedChainName(titleTemplate, claim.code, topic) || `${label} (${claim.code})`;
    const rawFlags = substituteName(plan.respawnFlags, newName, config.remoteControlMode);
    if (!rawFlags) {
      // `-n` missing from the dead member's own respawnFlags — never
      // guessed (same 🔴 rule as every other branch of this route).
      sendJson(res, 409, { error: 'missing_respawn_flags' });
      return;
    }
    // SMO-M30: strip --remote-control when the policy is 'off' (default).
    const flags = applyRcPolicy(rawFlags, config.remoteControlMode);

    plan = { ...plan, newName, flags };
  }

  // 🔴 Approval (DESIGN.md §۴-۱ step ۶) is the CALLER's job, not this
  // service's: this process has no database and no `PermissionGrant` —
  // by the time this route is ever reached, `apps/smart-org/app/api/
  // console/actions/successor` has already confirmed the actor holds
  // `console.successor.approve` (or auto-approved with `selfApproved`)
  // and logged the `SPAWN_REQUEST`/`approved`/`queued` outcome itself. A
  // request that is only "queued" at the app layer never reaches here at
  // all — so this handler only ever executes.
  const preamble = config.successorPreamble + userPrompt;
  const filePath = writeSecretTempFile('session-console-successor', preamble);
  // 🔴 Measured bug (see config.js's own comment on
  // `successorTempFileLingerMs`): `claude --bg` resolves as soon as the
  // new DETACHED session is registered, well before that session's own
  // first turn has actually opened this file. Deleting it in a `finally`
  // here — correct for the synchronous messenger, wrong for `--bg` — raced
  // the successor's own read and lost. Only a successfully spawned
  // successor gets the delayed cleanup; every other exit path (spawn
  // failure, validation error, exception) never started a process that
  // could read the file, so it is removed immediately, same as before.
  let lingered = false;
  try {
    const promptArgv = config.successorPromptTemplate(filePath);
    const result = await spawnSuccessor(CLAUDE_RUNNER_BIN, plan.stationDir, plan.cwd, plan.flags, promptArgv);
    if (!result.ok) {
      sendJson(res, 502, { error: result.error });
      return;
    }
    lingered = true;
    setTimeout(() => removeTempFile(filePath), config.successorTempFileLingerMs);
    sendJson(res, 200, { name: plan.newName, shortId: result.shortId, station: plan.station });
  } catch (err) {
    console.error(`[session-console] successor error for chain ${code}: ${err.stack || err.message}`);
    sendJson(res, 500, { error: 'internal_error' });
  } finally {
    if (!lingered) removeTempFile(filePath);
  }
}

/**
 * `POST /sessions/:station/:short/wake` — card 47. Unlock class `spawn`
 * (same class as `successor`, per the card's 🔴 rule: no new unlock class).
 * Body is `{ confirmNoProcess?: boolean }` ONLY — no flag, no name, no
 * model, no cwd ever comes from HTTP (verified: `lib/wake.js` never reads
 * `body` at all; the only body field this handler itself reads is
 * `confirmNoProcess`).
 *
 * Nine ordered checks, card's own table, each a distinct code:
 *   1. station/short pattern            -> 400
 *   2. X-Console-Unlock class `spawn`   -> 401
 *   3. write rate buckets               -> 429
 *   4. fresh listAllSessions lookup     -> 404 session_not_found
 *   5. already alive (`working`/`pid`)  -> 409 session_running (never resume a live session — a copy forks history)
 *   6. state not in the wakeable set    -> 409 not_wakeable
 *   7. `blocked` without confirmation   -> 409 needs_confirmation
 *   8. memory gate                      -> 503 insufficient_memory
 *   9. missing/incomplete respawnFlags  -> 409 missing_respawn_flags
 */
async function handleWake(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const unlock = verifyUnlock(req, 'spawn');
  if (!unlock) {
    sendEmpty(res, 401);
    return;
  }

  if (!writeRateLimiter.tryWrite(unlock.userId)) {
    sendJson(res, 429, { error: 'write_rate_limited' });
    return;
  }
  if (!writeRateLimiter.tryWakeMinute(unlock.userId)) {
    sendJson(res, 429, { error: 'wake_rate_limited' });
    return;
  }
  if (!writeRateLimiter.tryWakeDay(unlock.userId)) {
    sendJson(res, 429, { error: 'wake_daily_limit' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req, config.maxWriteBodyBytes);
  } catch {
    sendJson(res, 400, { error: 'invalid_body' });
    return;
  }
  const confirmNoProcess = body.confirmNoProcess === true;

  // Rule 4: the session row comes from a FRESH listing taken THIS request —
  // never the body (which never carries one), never a cache (card's own
  // "شاهد، نه ادعا" posture, same as handleMessage's own target lookup).
  const sessions = await listAllSessions(CLAUDE_RUNNER_BIN, STATIONS);
  const target = sessions.find((s) => s.station === station && s.id === short);
  if (!target) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }

  // Rule 5, 🔴 non-negotiable: never resume a session that is already
  // alive. `claude --help`'s own text says resuming a running session
  // "starts a copy" — two managers on one history. `state === 'working'`
  // OR a numeric `pid` either one is sufficient to refuse; this check is
  // deliberately BEFORE the state-set check below so a `working` row can
  // never fall through to any other branch.
  if (target.state === 'working' || typeof target.pid === 'number') {
    sendJson(res, 409, { error: 'session_running' });
    return;
  }

  // Rule 6.
  if (!config.wakeableStates.has(target.state)) {
    sendJson(res, 409, { error: 'not_wakeable', state: target.state });
    return;
  }

  // Rule 7: a `blocked` session (stuck on a prompt with no live process) is
  // only woken when the caller has shown the human it has no pid — the
  // panel's own job, never assumed here.
  if (target.state === 'blocked' && !confirmNoProcess) {
    sendJson(res, 409, { error: 'needs_confirmation' });
    return;
  }

  // Rule 8: the memory gate, checked BEFORE any spawn — never after. Fails
  // CLOSED on an unreadable number (`memAvailableMb() === null`), same
  // posture as `lib/kill-switch.js`'s own fail-closed read-error handling:
  // an ungated wake on a 20GB swapless LXC can OOM-kill a DIFFERENT
  // manager's process, not just its own.
  const availableMb = memAvailableMb();
  if (availableMb === null || availableMb < config.wakeMinAvailableMb) {
    sendJson(res, 503, {
      error: 'insufficient_memory',
      availableMb,
      requiredMb: config.wakeMinAvailableMb,
    });
    return;
  }

  const stationDir = STATIONS.get(station);
  if (gapcode.isAppServerDir(stationDir)) {
    try {
      const result = await gapcode.gapcodeWake(stationDir, short);
      if (!result.ok) {
        const status = result.error === 'session_not_found' ? 404 : result.error === 'session_running' ? 409 : 502;
        sendJson(res, status, { error: result.error });
        return;
      }
      sendJson(res, 200, { woken: true, state: result.state });
    } catch (err) {
      console.error(`[session-console] GapCode wake error for ${station}/${short}: ${err.message}`);
      sendJson(res, 500, { error: 'internal_error' });
    }
    return;
  }

  // Rule 9: read the job's own state.json (never trust the enrichment
  // already folded into `target` above for this check — read it fresh,
  // same file `handleStop`/`handleSuccessor` read) and validate
  // `respawnFlags` carries a real, complete respawn command.
  const dir = STATIONS.get(station);
  let state;
  try {
    state = readJobState(dir, short);
  } catch (err) {
    console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
    sendJson(res, 502, { error: 'state_read_failed' });
    return;
  }
  if (!state) {
    sendJson(res, 404, { error: 'session_not_found' });
    return;
  }
  if (!hasValidRespawnFlags(state.respawnFlags)) {
    sendJson(res, 409, { error: 'missing_respawn_flags' });
    return;
  }

  const originalState = target.state;
  try {
    const result = await attemptWake({
      claudeBin: CLAUDE_RUNNER_BIN,
      stationDir: dir,
      short,
      cwd: state.cwd,
      sessionId: target.sessionId,
      respawnFlags: state.respawnFlags,
    });

    if (!result.ok) {
      if (result.error === 'missing_respawn_flags') {
        sendJson(res, 409, { error: 'missing_respawn_flags' });
        return;
      }
      const errorBody = { error: result.error };
      if (result.quota) errorBody.quota = result.quota;
      sendJson(res, 502, errorBody);
      return;
    }

    // "شاهد، نه ادعا": a successful spawn exit is not proof the session is
    // back — poll for real evidence before ever saying `woken: true`.
    const evidence = await pollForWakeEvidence(CLAUDE_RUNNER_BIN, STATIONS, station, short, originalState);
    if (evidence.woken) {
      sendJson(res, 200, { woken: true, state: evidence.state, pid: evidence.pid });
    } else {
      sendJson(res, 200, { woken: false, reason: evidence.reason });
    }
  } catch (err) {
    console.error(`[session-console] wake error for ${station}/${short}: ${err.stack || err.message}`);
    sendJson(res, 500, { error: 'internal_error' });
  }
}

// --- Upload verb (card SMO-M29/4) --------------------------------------------
//
// `POST /sessions/:station/:short/upload` — receives a single binary file per
// request (panel sends multiple requests in sequence, one per file).  Auth is
// identical to handleMessage: `verifyUnlock(req, 'write')` + per-minute write
// rate limit.  The filename comes from the `X-File-Name` header (URL-decoded
// by the HTTP parser; the panel sets it to encodeURIComponent(file.name)).
// Body is streamed directly to disk — never buffered — via `lib/uploads.js`.
// Returns `{ path, name, size }` on success.

async function handleUpload(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    req.resume();
    return;
  }

  const unlock = verifyUnlock(req, 'write');
  if (!unlock) {
    sendEmpty(res, 401);
    req.resume();
    return;
  }

  if (!writeRateLimiter.tryWrite(unlock.userId)) {
    sendJson(res, 429, { error: 'write_rate_limited' });
    req.resume();
    return;
  }

  // First-pass size guard from Content-Length — saves disk I/O for obviously
  // oversized requests.  Never trusted alone: `saveRawUpload` enforces the cap
  // by counting actual bytes during streaming.
  const declaredLength = Number(req.headers['content-length'] || 0);
  if (declaredLength > UPLOAD_MAX_BYTES) {
    sendJson(res, 413, { error: 'file_too_large' });
    req.resume();
    return;
  }

  // X-File-Name is set by the panel to encodeURIComponent(file.name); decode it
  // so sanitizeFilename sees the original Unicode name.
  const rawHeaderName = req.headers['x-file-name'] || 'file';
  let rawName;
  try {
    rawName = decodeURIComponent(rawHeaderName);
  } catch {
    rawName = rawHeaderName;
  }

  const homeDir = os.homedir();
  try {
    const result = await saveRawUpload(homeDir, short, rawName, req, UPLOAD_MAX_BYTES);
    sendJson(res, 200, result);
  } catch (err) {
    if (err.code === 'FILE_TOO_LARGE') {
      sendJson(res, 413, { error: 'file_too_large' });
      return;
    }
    console.error(`[session-console] upload error for ${station}/${short}: ${err.stack || err.message}`);
    sendJson(res, 500, { error: 'internal_error' });
  }
}

// --- Answer verb (card SMO-M29/6A) -------------------------------------------
//
// `POST /sessions/:station/:short/answer` — answers (or cancels) the
// session's current `AskUserQuestion` block via `claude attach` in a pty
// (`lib/attach_answer.py`; `SendMessage` does not reach it — the spike's own
// finding). Guards identical to `handleMessage`: `verifyUnlock(req,
// 'write')`, `writeRateLimiter.tryWrite`, `validateStationAndShort`. Body is
// `{answers: number[][], freeTexts?: (string|null)[], snapshot}` or
// `{cancel: true, snapshot}` — `freeTexts[i]` (SMO-M31/10b) carries question
// i's "دیگر" option text when that option was chosen for it, `null`/absent
// otherwise.
//
// Order matters here: the per-short lock is acquired BEFORE the state is
// re-read, so two concurrent POSTs can never both pass the snapshot check
// and then race each other's keys into the same pty.

async function handleAnswer(req, res, station, short) {
  const invalid = validateStationAndShort(station, short);
  if (invalid) {
    sendJson(res, 400, { error: invalid });
    return;
  }

  const unlock = verifyUnlock(req, 'write');
  if (!unlock) {
    sendEmpty(res, 401);
    return;
  }

  if (!writeRateLimiter.tryWrite(unlock.userId)) {
    sendJson(res, 429, { error: 'write_rate_limited' });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req, config.maxWriteBodyBytes);
  } catch {
    sendJson(res, 400, { error: 'invalid_body' });
    return;
  }

  const snapshotExpected = typeof body.snapshot === 'string' && body.snapshot ? body.snapshot : null;
  if (!snapshotExpected) {
    sendJson(res, 400, { error: 'missing_snapshot' });
    return;
  }

  const cancel = body.cancel === true;
  let rawAnswers = null;
  let rawFreeTexts = null;
  if (!cancel) {
    if (
      !Array.isArray(body.answers) ||
      !body.answers.every((row) => Array.isArray(row) && row.every((n) => Number.isInteger(n) && n >= 0))
    ) {
      sendJson(res, 400, { error: 'invalid_answers' });
      return;
    }
    rawAnswers = body.answers;

    // SMO-M31/10b: `freeTexts[i]` carries the "دیگر" option's typed text for
    // question i, or `null`/`undefined` when that question did not use it.
    // Optional on the wire (older/simpler callers never send it), but once
    // present it must line up 1:1 with `answers` — a mismatched length is
    // the same "stale/wrong-shape UI" failure `answers_length_mismatch`
    // below already guards against, just caught earlier. Each present
    // entry must be non-empty (card: "اگر «دیگر» انتخاب شده متن خالی نباشد")
    // and at most `config.maxFreeTextChars` — a human typing in a panel
    // field, nowhere near a resource-exhaustion vector, but still a fixed
    // ceiling rather than an open one.
    if (body.freeTexts !== undefined) {
      if (
        !Array.isArray(body.freeTexts) ||
        body.freeTexts.length !== rawAnswers.length ||
        !body.freeTexts.every(
          (t) => t === null || t === undefined || (typeof t === 'string' && t.length > 0 && t.length <= config.maxFreeTextChars),
        )
      ) {
        sendJson(res, 400, { error: 'invalid_free_texts' });
        return;
      }
      rawFreeTexts = body.freeTexts;
    }
  }

  const lockKey = `${station}/${short}`;
  if (!tryAcquireAnswerLock(lockKey)) {
    sendJson(res, 409, { error: 'answer_in_progress' });
    return;
  }

  try {
    const dir = STATIONS.get(station);

    // 🔴 Card's own rule: re-read state RIGHT BEFORE sending keys. A block
    // that changed (new question, different options) or vanished (already
    // answered, or the session moved on) between the panel's GET and this
    // POST must fail closed — never guess which question the stale UI was
    // showing.
    let state;
    try {
      state = readJobState(dir, short);
    } catch (err) {
      console.error(`[session-console] state.json read error for ${station}/${short}: ${err.message}`);
      sendJson(res, 502, { error: 'state_read_failed' });
      return;
    }
    const block = state && state.block;
    if (!block || !Array.isArray(block.questions) || block.questions.length === 0) {
      sendJson(res, 409, { error: 'question_changed' });
      return;
    }
    const snapshotNow = hashQuestionBlock(block);
    if (snapshotNow !== snapshotExpected) {
      sendJson(res, 409, { error: 'question_changed' });
      return;
    }

    let keys;
    if (cancel) {
      keys = computeAnswerKeys({ cancel: true });
    } else {
      if (rawAnswers.length !== block.questions.length) {
        sendJson(res, 400, { error: 'answers_length_mismatch' });
        return;
      }

      // multiSelect per question, same transcript lookup as the GET
      // endpoint. SMO-M31/10e: measured live (station zeynali, session
      // 1cd43c85) that `state.json`'s `block` never carries `multiSelect` —
      // confirmed mid-block, with the transcript JSONL still at ZERO
      // `AskUserQuestion` lines 70+ seconds into an open question the CLI's
      // own TUI was already rendering. The transcript is therefore the
      // ONLY source for `multiSelect`, and when it has not caught up yet
      // there is no second source to fall back to — only a correct refusal.
      // The previous `multiSelect: false` default here was unsafe: it
      // picks the NO-tab-bar key sequence for a question that may actually
      // need one, corrupting the attach and leaving the question open.
      let pending = null;
      const transcriptPath = state.linkScanPath;
      if (transcriptPath && typeof transcriptPath === 'string') {
        try {
          const safeTranscriptPath = assertContains(dir, transcriptPath);
          pending = await findPendingAskUserQuestion(safeTranscriptPath);
        } catch {
          // fall through — pending stays null, resolveQuestionShapes below
          // reports `ok: false` for it, never a guessed boolean.
        }
      }
      // SMO-M31/10b: `optionCount` is `state.json`'s own `block.questions[i]
      // .options.length` — the CLI's synthetic "Type something." entry sits
      // right after the last REAL option at this same index, never reported
      // in `block` itself (card's own measured finding, see `computeAnswerKeys`'s
      // docstring in lib/answer.js).
      let shapes = resolveQuestionShapes({ blockQuestions: block.questions, pending });

      // SMO-M33/7: before paying for a live peek, try the cache — a GET
      // poll or an earlier attempt on THIS exact question may have already
      // filled it (`getCachedQuestionShapes` only ever returns a hit for
      // the CURRENT `snapshotNow`; anything stamped with a different
      // snapshot was already evicted on the way, see
      // `lib/question-shape-cache.js`). `.length` is re-checked rather than
      // trusted blindly — belt-and-suspenders against a cache entry from a
      // same-length-but-different question (can't happen given the
      // snapshot stamp, but the check is free).
      if (!shapes.ok) {
        const cached = getCachedQuestionShapes(station, short, snapshotNow);
        if (Array.isArray(cached) && cached.length === block.questions.length) {
          shapes = { ok: true, questions: cached };
        }
      }

      // SMO-M31/10f, generalised by SMO-M33/7: 10e's transcript-only fix
      // fails EVERY answer closed the moment the transcript lags, including
      // a plain single-select question that used to just work on the old
      // (unsafe) `multiSelect: false` guess — a measured regression.
      // Before giving up, make ONE read-only "peek" attach and read
      // `multiSelect` off the live screen itself instead of the transcript
      // — ground truth, not a guess. `peekQuestionShapes` picks the
      // single-screen peek for one question or the per-tab peek
      // (`lib/attach_peek_tabs.py`) for N>=2, and re-verifies the snapshot
      // itself right after — a question that changed or cleared underneath
      // the peek is never answered against a stale shape. This POST
      // already holds `tryAcquireAnswerLock` for `${station}/${short}` for
      // its whole duration (acquired above), so the peek it runs here can
      // never race a concurrent answer attach or a concurrent GET-triggered
      // peek for the SAME session — both of those would fail to acquire
      // the same lock and skip their own peek instead.
      if (!shapes.ok) {
        const peeked = await peekQuestionShapes({
          claudeBin: CLAUDE_RUNNER_BIN,
          stationDir: dir,
          short,
          block,
          snapshot: snapshotNow,
          config,
        });
        if (peeked.ok) {
          shapes = peeked;
          setCachedQuestionShapes(station, short, snapshotNow, peeked.questions);
        }
      }

      if (!shapes.ok) {
        // 409, not 500/400: the question itself is fine (`block` is valid
        // and unchanged — `snapshotNow` matched above), it is only this
        // service's OWN view of it that is momentarily incomplete, even
        // after the cache check and the live peek above. The panel already
        // treats 409 as "re-fetch and retry" for `question_changed`
        // (`client.ts`'s `postAnswer`); reusing that path here needs no
        // panel change, and `question_shape_unknown` in the body still
        // tells the difference apart in logs/metrics.
        sendJson(res, 409, { error: 'question_shape_unknown' });
        return;
      }

      try {
        keys = computeAnswerKeys({ questions: shapes.questions, answers: rawAnswers, freeTexts: rawFreeTexts });
      } catch (err) {
        sendJson(res, 400, { error: 'invalid_answers', detail: err.message });
        return;
      }
    }

    // SMO-M31/10g: one bounded retry when the attach exits clean but the
    // block doesn't clear — see submitAnswerWithRetry's own docstring for
    // why resending is only safe once re-verified as the SAME open
    // question.
    //
    // SMO-M33/10: `submitTimeoutMs` scales with `block.questions.length` —
    // `computeAnswerKeys`'s own rewrite sends far more keys for N>1 (and
    // for any multiSelect/free-text question) than the flat 20s base was
    // ever sized for; see `config.answerSubprocessTimeoutMsFor`'s own
    // comment for the measured key-count math.
    const submitResult = await submitAnswerWithRetry({
      runAttachAnswer,
      pollUntilBlockCleared,
      readJobState,
      claudeBin: CLAUDE_RUNNER_BIN,
      stationDir: dir,
      short,
      keys,
      freeTexts: rawFreeTexts,
      snapshotExpected,
      submitTimeoutMs: computeAnswerSubmitTimeoutMs({ questionCount: block.questions.length, freeTexts: rawFreeTexts }, config),
      pollTimeoutMs: config.answerPollTimeoutMs,
      pollIntervalMs: config.answerPollIntervalMs,
    });
    sendJson(res, 200, submitResult.ok ? { ok: true } : { ok: false, reason: submitResult.reason });
  } catch (err) {
    console.error(`[session-console] answer error for ${station}/${short}: ${err.stack || err.message}`);
    if (!res.writableEnded) sendJson(res, 500, { error: 'internal_error' });
  } finally {
    releaseAnswerLock(lockKey);
  }
}

// --- Request dispatch --------------------------------------------------------

const server = http.createServer((req, res) => {
  // 🔴 Kill switch first, before auth, before routing, before anything else
  // touches the filesystem on behalf of this request — "هر درخواست" per the
  // card, no exceptions for a bad token or an unknown path.
  if (isConsoleOff(STATE_FILE)) {
    sendJson(res, 503, { error: 'console_disabled' });
    req.resume();
    return;
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    sendEmpty(res, 404);
    req.resume();
    return;
  }

  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    sendEmpty(res, 400);
    req.resume();
    return;
  }

  let segments;
  try {
    segments = decodedSegments(url.pathname);
  } catch {
    sendJson(res, 400, { error: 'invalid_path_encoding' });
    req.resume();
    return;
  }

  // Resolve which route this is BEFORE auth, so an unknown path is a plain
  // 404 regardless of token — same ordering claude-runner uses. The closed
  // vocabulary is now 17 routes total (5 GET from card 27, 1 GET `roles`
  // from card 54, 1 GET `question` from card SMO-M29/6A, 1 GET `tasks` from
  // card SMO-M31/11b, 3 POST from card 30, 1 POST `wake` from card 47, 1
  // POST `upload` from card SMO-M29/4, 1 POST `answer` from card
  // SMO-M29/6A, 1 POST `interrupt` from card SMO-M35/A, 1 POST `move` + 1
  // GET `moves` from card SMO-M37/m3) — no write verb for
  // `roles` is ever matched here, by
  // construction (card 54's own `pass:` check: `POST /roles` must fall
  // through to the same 404 every other unmatched path gets).
  let route = null;
  if (req.method === 'GET') {
    if (segments.length === 1 && segments[0] === 'stations') {
      route = { name: 'stations' };
    } else if (segments.length === 1 && segments[0] === 'sessions') {
      route = { name: 'sessions' };
    } else if (segments.length === 1 && segments[0] === 'chains') {
      route = { name: 'chains' };
    } else if (segments.length === 1 && segments[0] === 'roles') {
      route = { name: 'roles' };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'timeline') {
      route = { name: 'timeline', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'transcript') {
      route = { name: 'transcript', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'file') {
      route = { name: 'file', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'question') {
      route = { name: 'question', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'tasks') {
      route = { name: 'tasks', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'subagents') {
      route = { name: 'subagents', station: segments[1], short: segments[2] };
    } else if (segments.length === 1 && segments[0] === 'moves') {
      route = { name: 'moves' };
    }
  } else if (req.method === 'POST') {
    if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'message') {
      route = { name: 'message', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'stop') {
      route = { name: 'stop', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'interrupt') {
      route = { name: 'interrupt', station: segments[1], short: segments[2] };
    } else if (segments.length === 3 && segments[0] === 'chains' && segments[2] === 'successor') {
      route = { name: 'successor', code: segments[1] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'wake') {
      route = { name: 'wake', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'upload') {
      route = { name: 'upload', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'answer') {
      route = { name: 'answer', station: segments[1], short: segments[2] };
    } else if (segments.length === 4 && segments[0] === 'sessions' && segments[3] === 'move') {
      route = { name: 'move', station: segments[1], short: segments[2] };
    }
  }

  if (!route) {
    sendEmpty(res, 404);
    req.resume();
    return;
  }

  if (!isAuthorized(req)) {
    sendEmpty(res, 401);
    req.resume();
    return;
  }

  const READ_ROUTES = new Set(['stations', 'sessions', 'chains', 'roles', 'timeline', 'transcript', 'file', 'question', 'tasks', 'subagents', 'moves']);
  if (READ_ROUTES.has(route.name)) {
    // Unchanged from card 27: the 60/minute-per-token read bucket, and the
    // request carries no body worth reading.
    const token = extractBearerToken(req);
    if (!rateLimiter.tryConsume(token)) {
      sendJson(res, 429, { error: 'rate_limited' });
      req.resume();
      return;
    }
    req.resume();
  }
  // 🔴 Write routes (message/stop/interrupt/successor) must NOT be `req.resume()`d
  // here: each handler reads the JSON body itself via `readJsonBody`,
  // which attaches its own `data`/`end` listeners. Calling `resume()`
  // first would switch the stream to flowing mode before those listeners
  // exist and could drop bytes — the handler owns body consumption
  // end-to-end, same as claude-runner's own POST route.

  const handlers = {
    stations: () => handleStations(req, res),
    sessions: () => handleSessions(req, res),
    chains: () => handleChains(req, res),
    roles: () => handleRoles(req, res),
    timeline: () => handleTimeline(req, res, route.station, route.short, url.searchParams),
    transcript: () => handleTranscript(req, res, route.station, route.short, url.searchParams),
    file: () => handleFile(req, res, route.station, route.short, url.searchParams),
    question: () => handleQuestion(req, res, route.station, route.short),
    tasks: () => handleTasks(req, res, route.station, route.short),
    subagents: () => handleSubagents(req, res, route.station, route.short),
    moves: () => handleMoves(req, res),
    message: () => handleMessage(req, res, route.station, route.short),
    stop: () => handleStop(req, res, route.station, route.short),
    interrupt: () => handleInterrupt(req, res, route.station, route.short),
    successor: () => handleSuccessor(req, res, route.code),
    wake: () => handleWake(req, res, route.station, route.short),
    upload: () => handleUpload(req, res, route.station, route.short),
    answer: () => handleAnswer(req, res, route.station, route.short),
    move: () => handleMove(req, res, route.station, route.short),
  };

  Promise.resolve()
    .then(handlers[route.name])
    .catch((err) => {
      console.error(`[session-console] unhandled error on ${route.name}: ${err.stack || err.message}`);
      if (!res.writableEnded) {
        sendJson(res, 500, { error: 'internal_error' });
      }
    });
});

server.listen(PORT, HOST, () => {
  console.log(
    `[session-console] listening on http://${HOST}:${PORT} ` +
      `(stations=${Array.from(STATIONS.keys()).join(',')}, bin=${CLAUDE_RUNNER_BIN}, stateFile=${STATE_FILE})`
  );
});

module.exports = { server, readJsonBody, isAuthorized, timingSafeTokenEquals };
