#!/usr/bin/env node
'use strict';

/**
 * transcriber — card 19 (docs/smart-org/tasks/chat/PACK.md), route-2 voice
 * brief (docs/smart-org/tasks/chat/ROUTE2_BRIEF.md, decision 1/2/3).
 *
 * Localhost-only wrapper around the UNCHANGED `aatilis_ops/tools/transcribe`
 * CLI (faster-whisper/CTranslate2). The panel (`svc-smart-org`, uid 999)
 * cannot read `/home/saeed`, where the Python env and model weights live —
 * so, exactly like `services/session-console` (4033) and
 * `services/claude-runner` (4030-4032), this runs as `saeed` and the panel
 * talks to it over loopback HTTP with a shared bearer token. Same shape,
 * same auth primitives (`fail()`, `timingSafeTokenEquals`/`isAuthorized`),
 * copied from `services/claude-runner/server.js`.
 *
 * Why a fresh process per request, not a resident model: measured by the
 * architect on this LXC (card's own `>` block) — faster-whisper's peak RSS
 * is 1.8-3+ GB depending on model, this LXC has no swap and routinely under
 * 2 GiB available (shared with the manager/worker agent farm and several
 * `next-server` processes), and a resident model would hold that RAM
 * forever instead of returning it between requests. One spawn of the
 * unchanged CLI per request keeps this service's OWN footprint near zero
 * between requests — all of the risk is confined to the lifetime of the
 * child process, which is exactly what the OOM/nice guards below are for.
 *
 * Concurrency is 1 + up to TRANSCRIBER_MAX_WAITING FIFO waiters (unlike
 * claude-runner's concurrency-1-no-queue: a voice message is not a 429 the
 * composer should surface to a typing user the instant two messages land
 * close together — card's own `must:`). A memory gate runs immediately
 * before every spawn (not just at startup) because availability on a
 * shared host moves between the time a request arrives and the time its
 * turn comes up.
 *
 * No database, no Prisma, no Redis, zero npm runtime dependencies (same
 * rule as claude-runner, card 6) — the queue lives in one in-memory array.
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');

const { loadEnvironmentVariables } = require('./env-loader');
const { readS3ConfigFromEnv } = require('./s3-client');
const { createJobsManager } = require('./jobs');

loadEnvironmentVariables();

function fail(message) {
  console.error(`[transcriber] ${message}`);
  process.exit(1);
}

// ───────────────────────────────────────────── required config, fail fast

const TRANSCRIBER_TOKEN = process.env.TRANSCRIBER_TOKEN;
if (!TRANSCRIBER_TOKEN || TRANSCRIBER_TOKEN.length < 32) {
  fail(
    'TRANSCRIBER_TOKEN is not set or shorter than 32 characters. Refusing to ' +
      'start without a real shared secret (same rule as NEXTAUTH_SECRET/SESSION_CONSOLE_TOKEN).'
  );
}

// 🔴 Card's hard limit, same pattern as services/session-console/config.js:12-18
// (the one thing this card's `copy:` line names from that file). This
// service is reachable from ANY local uid on this shared LXC today (the
// token is the only wall — see HANDOFF_TO_OFFICE_SERVER.md) — binding
// anything but loopback would hand that same exposure to the whole LAN.
const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);
const HOST = process.env.TRANSCRIBER_HOST || '127.0.0.1';
if (!ALLOWED_HOSTS.has(HOST)) {
  fail(
    `TRANSCRIBER_HOST="${HOST}" is not a loopback address. This service must bind ` +
      "loopback only (127.0.0.1 / localhost / ::1) — refusing to start, not binding and hoping."
  );
}

const PORT = Number(process.env.TRANSCRIBER_PORT) || 4036;

const TRANSCRIBER_PYTHON = process.env.TRANSCRIBER_PYTHON;
if (!TRANSCRIBER_PYTHON) {
  fail(
    'TRANSCRIBER_PYTHON is not set. Point it at the interpreter that actually has ' +
      'faster-whisper installed (measured on dev: /usr/bin/python3\'s OWN user site-packages — ' +
      'NOT ~/.venvs/aatilis-tools, which only has cv2/numpy/PIL) and start again.'
  );
}
try {
  fs.accessSync(TRANSCRIBER_PYTHON, fs.constants.X_OK);
} catch {
  fail(`TRANSCRIBER_PYTHON="${TRANSCRIBER_PYTHON}" does not exist or is not executable.`);
}

const TRANSCRIBER_TOOL_DIR = process.env.TRANSCRIBER_TOOL_DIR;
if (!TRANSCRIBER_TOOL_DIR) {
  fail('TRANSCRIBER_TOOL_DIR is not set. Point it at aatilis_ops/tools/transcribe and start again.');
}
const TRANSCRIBE_PY = path.join(TRANSCRIBER_TOOL_DIR, 'transcribe.py');
const HF_FETCH_PY = path.join(TRANSCRIBER_TOOL_DIR, 'hf_fetch.py');
for (const p of [TRANSCRIBE_PY, HF_FETCH_PY]) {
  if (!fs.existsSync(p)) {
    fail(`TRANSCRIBER_TOOL_DIR="${TRANSCRIBER_TOOL_DIR}" is missing ${path.basename(p)}.`);
  }
}

// Policy knobs — all overridable, defaults are the numbers measured by this
// card on this dev LXC (see README.md "Measured" section for the raw
// numbers and how they were derived; re-measure before trusting them on a
// different machine).
const TRANSCRIBER_MAX_WAITING = Number(process.env.TRANSCRIBER_MAX_WAITING) || 2;
// Measured (README.md): one successful fa-turbo run on the 9s FLEURS
// fixture sampled peak RSS at ~1860 MB mid-load; two further attempts under
// heavier concurrent host load were OOM-killed (safely — see below) in the
// 1.3-1.5 GB range while still climbing toward that same peak. 1860 + 512
// rounds up to 2560 — NOT the fa-large number from the card's own `>` block
// (3.08 GB), which is a different, larger model.
const TRANSCRIBER_MIN_AVAILABLE_MB = Number(process.env.TRANSCRIBER_MIN_AVAILABLE_MB) || 2560;
// Measured: the 9s clip took ~12s wall (model load + decode, cpu/int8,
// 0.75x realtime). Extrapolated (NOT independently measured at 60s/120s —
// see README.md "what could not be safely measured" for why) to a worst
// case of load(~5s) + 90s audio / 0.75 ≈ 125s for the card's own 90s voice
// cap, +25s margin.
const TRANSCRIBER_TIMEOUT_MS = Number(process.env.TRANSCRIBER_TIMEOUT_MS) || 150_000;
// Independent ceiling on this service's own input, regardless of what the
// panel already enforces (card's own layered-defence shape) — one notch
// above Next 16's silent proxyClientMaxBodySize default (10,485,760) so a
// body this service would refuse is never one the proxy already truncated
// first.
const TRANSCRIBER_MAX_BYTES = Number(process.env.TRANSCRIBER_MAX_BYTES) || 10_485_760;
// Not named in the card's env list, but every endpoint needs SOME model
// when the caller omits `?model=` — `fa-turbo` is the brief's own default
// (ROUTE2_BRIEF.md scope 1) and the tool's own DEFAULT_MODEL.
const TRANSCRIBER_DEFAULT_MODEL = process.env.TRANSCRIBER_DEFAULT_MODEL || 'fa-turbo';

const CONFIGURED_MODEL_NAMES = (process.env.TRANSCRIBER_MODELS || 'fa-turbo,fa-large')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// ──────────────────────────────────────────────────── live sessions, config
// Card 1 (docs/smart-org/tasks/meeting-assistant/PLAN.md §2.2, §4) — one
// resident `worker/live_worker.py` child per live session, never more than
// one at a time (second `POST /live` ⇒ 409 `live_busy`). See the "live
// session" section below for the implementation; everything here is just
// the knobs, same spirit as the clip policy knobs above.

// Overridable so __checks__ can point this at a fake worker with no real
// model (same idea as TRANSCRIBER_HOST_MEMAVAIL_FILE below) — the real
// default is this service's own worker/live_worker.py.
const TRANSCRIBER_LIVE_WORKER_PATH =
  process.env.TRANSCRIBER_LIVE_WORKER_PATH || path.join(__dirname, 'worker', 'live_worker.py');
if (!fs.existsSync(TRANSCRIBER_LIVE_WORKER_PATH)) {
  fail(`TRANSCRIBER_LIVE_WORKER_PATH="${TRANSCRIBER_LIVE_WORKER_PATH}" does not exist.`);
}

// Separate from TRANSCRIBER_MIN_AVAILABLE_MB: a live session holds its
// model resident for the whole meeting, not just one spawn — see
// README.md "Live sessions" for the measured peak RSS this default is
// derived from (re-measure before trusting it on a different machine).
const TRANSCRIBER_LIVE_MIN_AVAILABLE_MB = Number(process.env.TRANSCRIBER_LIVE_MIN_AVAILABLE_MB) || 3700;
// Measured 1405-08-20: fa-large holds a 10 s chunk at median 5.0 s / p90 5.5 s
// with 4 threads on this LXC (fa-turbo 3.6 s / 7.0 s) — fa-large is the live
// default because it is the better model on noisy meeting audio.
const TRANSCRIBER_LIVE_DEFAULT_MODEL = process.env.TRANSCRIBER_LIVE_DEFAULT_MODEL || 'fa-large';
// Card: "idle close after TRANSCRIBER_LIVE_IDLE_MS (default 60000) kills
// the child" — reset on every chunk, not just at session start.
const TRANSCRIBER_LIVE_IDLE_MS = Number(process.env.TRANSCRIBER_LIVE_IDLE_MS) || 60_000;
// Card's own measurement sweep (4/6/8); this is the thread count a
// `POST /live` call gets when it omits `threads`.
const TRANSCRIBER_LIVE_THREADS = Number(process.env.TRANSCRIBER_LIVE_THREADS) || 4;
// Nominal chunk duration, passed straight through to the worker's own
// `--chunk-ms` (used there only to size a gap when a seq is missing) and
// used here identically for the same purpose in the lag calculation below
// — the two MUST agree, hence one env var feeding both sides instead of
// two numbers that could drift apart.
const TRANSCRIBER_LIVE_CHUNK_MS = Number(process.env.TRANSCRIBER_LIVE_CHUNK_MS) || 10_000;
// Model load can legitimately take a while (a few seconds for fa-turbo,
// more under memory pressure) — generous on purpose; a slow load is not
// the same failure as a wedged worker (see TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS).
const TRANSCRIBER_LIVE_READY_TIMEOUT_MS = Number(process.env.TRANSCRIBER_LIVE_READY_TIMEOUT_MS) || 60_000;
// 🔴 Not in the card's own list — added because the window cap (12s)
// bounds the worker's own DECODE time but not wall-clock time if it gets
// CPU-starved or wedges; without a per-chunk timeout here, a hung worker
// would hold the one live slot forever with no way for a caller to
// recover short of restarting this whole service. On timeout, the worker
// is killed and the session torn down (see sendChunkToWorker/closeLiveSession).
const TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS = Number(process.env.TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS) || 20_000;
// Protocol constant, not a knob: the card fixes the wire format as "raw
// PCM s16le mono 16 kHz" — changing this number alone would silently
// mis-decode every chunk, so it is not read from the environment.
const LIVE_SAMPLE_RATE = 16000;

// ──────────────────────────────────────────────────── batch jobs, config
// Card 6 (SMO-M49, docs/smart-org/tasks/meeting-assistant/PLAN.md §4) —
// `POST/GET /jobs`: the second (`fa-large`) pass over a meeting's archived
// Opus parts. See jobs.js for the state machine; these are just its knobs,
// same spirit as the live-session knobs above. Deliberately NOT read or
// validated at startup (unlike TRANSCRIBER_TOKEN etc.) — every existing
// check (run.js, host-memavail.check.js, live.check.js) spawns this server
// with no TRANSCRIBER_S3_*/TRANSCRIBER_JOBS_* env at all, and the card's
// own pass criterion is that those stay green untouched. `createJobsManager`
// below reads `getS3Config()` lazily, per job, and fails that ONE job with
// `jobs_not_configured` rather than refusing to start the whole service.
const TRANSCRIBER_JOBS_DEFAULT_MODEL = process.env.TRANSCRIBER_JOBS_DEFAULT_MODEL || 'fa-large';
// Same rationale as TRANSCRIBER_LIVE_MIN_AVAILABLE_MB (README "Live
// sessions": fa-large peak RSS measured ~3030 MB) — a SEPARATE constant on
// purpose, not a reuse of that one, since a batch job's own peak could in
// principle diverge from the resident-session number if the CLI's
// transient memory profile ever differs; re-measure both independently
// before trusting either on a different machine.
const TRANSCRIBER_JOBS_MIN_AVAILABLE_MB = Number(process.env.TRANSCRIBER_JOBS_MIN_AVAILABLE_MB) || 3700;
// Card: "retry, give up after 6h" — wall time spent in waiting_live or
// waiting_memory (combined, not reset by flipping between the two — see
// jobs.js's `markWaiting`).
const TRANSCRIBER_JOBS_MAX_WAIT_MS = Number(process.env.TRANSCRIBER_JOBS_MAX_WAIT_MS) || 6 * 60 * 60 * 1000;
// How often the queue re-checks live/memory gates and dispatches the next
// FIFO job. 5s is frequent enough that "a second job while the first
// runs ⇒ queued" is visible almost immediately, cheap enough (one
// /proc/meminfo read + a liveSession null-check) to not matter on a
// shared host.
const TRANSCRIBER_JOBS_POLL_MS = Number(process.env.TRANSCRIBER_JOBS_POLL_MS) || 5_000;
// `.runtime/` is already gitignored (see `.runtime/.gitignore`) and is
// where this service keeps every other piece of local, restart-surviving
// state.
const TRANSCRIBER_JOBS_STATE_FILE = process.env.TRANSCRIBER_JOBS_STATE_FILE || path.join(__dirname, '.runtime', 'jobs-state.json');

// `ionice` wrapping (card: "ionice -c3 if available") — probed once,
// synchronously, same spirit as the model-dir probe below: a host without
// the binary (e.g. a minimal container) must not fail every batch job,
// just skip the io-priority step for all of them.
let ioniceAvailable = false;
try {
  const probe = spawnSync('ionice', ['-c3', '-n', '0', 'true'], { timeout: 3000 });
  ioniceAvailable = !probe.error && probe.status === 0;
} catch {
  ioniceAvailable = false;
}

// ───────────────────────────────────── model availability probe (startup)

/**
 * "Allowed = TRANSCRIBER_MODELS ∩ models whose .complete exists, probed
 * once at startup by importing transcribe.MODELS + hf_fetch.model_dir from
 * the tool dir (no copy of the table)" — card's own words. This service is
 * Node, so "importing" means spawning the interpreter once, synchronously,
 * at startup (never per-request — see the no-download-in-a-request rule
 * below) and asking it, in Python, for exactly those two things.
 */
function probeModelDirs() {
  const probeScript = [
    'import sys, json',
    `sys.path.insert(0, ${JSON.stringify(TRANSCRIBER_TOOL_DIR)})`,
    'import transcribe, hf_fetch',
    'print(json.dumps({k: str(hf_fetch.model_dir(v)) for k, v in transcribe.MODELS.items()}))',
  ].join('\n');
  const result = spawnSync(TRANSCRIBER_PYTHON, ['-c', probeScript], {
    cwd: TRANSCRIBER_TOOL_DIR,
    encoding: 'utf8',
    timeout: 30_000,
  });
  if (result.error || result.status !== 0) {
    fail(
      `model probe failed (importing transcribe.MODELS/hf_fetch.model_dir from ` +
        `${TRANSCRIBER_TOOL_DIR}): ${result.error ? result.error.message : result.stderr}`
    );
  }
  try {
    return JSON.parse(result.stdout.trim());
  } catch (err) {
    fail(`model probe printed non-JSON output: ${result.stdout}\n${err.message}`);
  }
}

const modelDirsByName = probeModelDirs();
const allowedModels = new Set();
for (const name of CONFIGURED_MODEL_NAMES) {
  const dir = modelDirsByName[name];
  if (dir && fs.existsSync(path.join(dir, '.complete'))) {
    allowedModels.add(name);
  }
}
console.log(
  `[transcriber] models configured=[${CONFIGURED_MODEL_NAMES.join(',')}] ` +
    `ready=[${[...allowedModels].join(',')}]`
);

// ─────────────────────────────────────────────────────────── auth, as-is
// Copied verbatim from services/claude-runner/server.js (card's `copy:` line).

function timingSafeTokenEquals(received, expected) {
  const a = crypto.createHash('sha256').update(String(received), 'utf8').digest();
  const b = crypto.createHash('sha256').update(String(expected), 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function isAuthorized(req) {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) return false;
  const token = header.slice('Bearer '.length);
  if (!token) return false;
  return timingSafeTokenEquals(token, TRANSCRIBER_TOKEN);
}

// ───────────────────────────────────────────────────────────── FIFO queue

let busyCount = 0; // 0 or 1 — one run at a time
const waiting = []; // queued { req, res, model, ext }, FIFO

function queueDepth() {
  return waiting.length;
}

// ───────────────────────────────────────────────────────── memory gate

// Path where the Proxmox host pushes its own MemAvailable (kB) every ~10s
// via services/transcriber/scripts/host-memavail.sh + a systemd timer.
// Override with TRANSCRIBER_HOST_MEMAVAIL_FILE for tests.
const HOST_MEMAVAIL_FILE =
  process.env.TRANSCRIBER_HOST_MEMAVAIL_FILE || '/run/host-memavail';

// Warn only once so we don't flood the log on every request.
let _hostMemWarnedOnce = false;

/**
 * Read host MemAvailable (MB) from the file the host timer pushes into the CT.
 * Returns null when the file is absent, stale (>60s), or unparseable — the
 * caller falls back to CT-only in that case.
 */
function hostMemAvailableMb() {
  try {
    const stat = fs.statSync(HOST_MEMAVAIL_FILE);
    const ageMs = Date.now() - stat.mtimeMs;
    if (ageMs > 60_000) {
      if (!_hostMemWarnedOnce) {
        console.warn(
          `[transcriber] host-memavail file is stale (${Math.round(ageMs / 1000)}s old) — ` +
            'falling back to CT-only memory guard. Check that the host timer is running.'
        );
        _hostMemWarnedOnce = true;
      }
      return null;
    }
    const text = fs.readFileSync(HOST_MEMAVAIL_FILE, 'utf8').trim();
    const kb = Number(text);
    if (!Number.isFinite(kb) || kb < 0) {
      if (!_hostMemWarnedOnce) {
        console.warn(
          `[transcriber] host-memavail file contains unexpected value ${JSON.stringify(text)} — ` +
            'falling back to CT-only memory guard.'
        );
        _hostMemWarnedOnce = true;
      }
      return null;
    }
    _hostMemWarnedOnce = false; // reset if file becomes valid again
    return Math.floor(kb / 1024);
  } catch (err) {
    if (err.code !== 'ENOENT' && !_hostMemWarnedOnce) {
      console.warn(
        `[transcriber] could not read host-memavail file (${err.message}) — ` +
          'falling back to CT-only memory guard.'
      );
      _hostMemWarnedOnce = true;
    }
    return null;
  }
}

/**
 * Effective available memory in MB: min(CT MemAvailable, host MemAvailable).
 * If the host file is absent/stale/invalid, uses CT-only (existing behaviour).
 */
function memAvailableMb() {
  const text = fs.readFileSync('/proc/meminfo', 'utf8');
  const match = text.match(/^MemAvailable:\s+(\d+)\s*kB/m);
  if (!match) return null; // non-Linux / unreadable — caller treats as "unknown"
  const ctMb = Math.floor(Number(match[1]) / 1024);

  const hostMb = hostMemAvailableMb();
  if (hostMb === null) return ctMb; // no host data — CT-only (legacy behaviour)
  return Math.min(ctMb, hostMb);
}

// ─────────────────────────────────────────────────────────── srt/md parse

/** `HH:MM:SS,mmm` → ms. */
function srtTimeToMs(t) {
  const m = t.match(/(\d+):(\d{2}):(\d{2}),(\d{3})/);
  if (!m) return 0;
  const [, h, mi, s, ms] = m;
  return ((Number(h) * 60 + Number(mi)) * 60 + Number(s)) * 1000 + Number(ms);
}

/** Minimal SRT block parser — tolerant of a trailing blank line or not,
 * and of a multi-line caption (joined by a single space, same join rule
 * the overall `text` field uses). */
function parseSrt(content) {
  const segments = [];
  const blocks = content.replace(/\r\n/g, '\n').split(/\n\n+/);
  for (const block of blocks) {
    const lines = block.split('\n').filter((l) => l.length > 0);
    if (lines.length < 2) continue;
    const timeLine = lines[1].includes('-->') ? lines[1] : lines[0];
    const timeMatch = timeLine.match(/([\d:,]+)\s*-->\s*([\d:,]+)/);
    if (!timeMatch) continue;
    const textLines = lines.slice(lines[1].includes('-->') ? 2 : 1);
    const text = textLines.join(' ').trim();
    if (!text) continue;
    segments.push({
      startMs: srtTimeToMs(timeMatch[1]),
      endMs: srtTimeToMs(timeMatch[2]),
      text,
    });
  }
  return segments;
}

/** The front-matter this card's output format guarantees (`transcribe.py`
 * `write_outputs`): `مدت` as `mm:ss` (or `h:mm:ss`), `مدل`, `زبان`,
 * `زمان-پردازش-ثانیه`, optional `ناقص`. Tolerant parser — a front-matter
 * line this service doesn't recognise is simply ignored, never a crash. */
function parseMdFrontMatter(content) {
  const fm = {};
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return fm;
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    fm[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return fm;
}

/** `مدت` is `h:mm:ss` or `mm:ss` (clock() in transcribe.py) → ms, second
 * precision (card's own "say so in README" rule — this is why durationMs
 * is always a multiple of 1000). */
function durationFieldToMs(value) {
  if (!value) return null;
  const parts = value.split(':').map(Number);
  let seconds = 0;
  for (const p of parts) seconds = seconds * 60 + p;
  return seconds * 1000;
}

// ───────────────────────────────────────────────────────────── batch jobs
// Card 6 — `POST/GET /jobs`. `isLiveOpen` reads the module-level
// `liveSession` by closure even though that `let` is declared further
// below in this file: by the time any request handler (or the queue's own
// poll tick) actually CALLS this function, the whole module has already
// finished its top-to-bottom execution, so there is no temporal-dead-zone
// hazard — only a textual one.
const jobsManager = createJobsManager({
  pythonPath: TRANSCRIBER_PYTHON,
  toolDir: TRANSCRIBER_TOOL_DIR,
  transcribePy: TRANSCRIBE_PY,
  ioniceAvailable,
  allowedModels,
  defaultModel: TRANSCRIBER_JOBS_DEFAULT_MODEL,
  isLiveOpen: () => liveSession !== null,
  memAvailableMb,
  minAvailableMb: TRANSCRIBER_JOBS_MIN_AVAILABLE_MB,
  maxWaitMs: TRANSCRIBER_JOBS_MAX_WAIT_MS,
  pollMs: TRANSCRIBER_JOBS_POLL_MS,
  stateFilePath: TRANSCRIBER_JOBS_STATE_FILE,
  getS3Config: readS3ConfigFromEnv,
  parseSrt,
  parseMdFrontMatter,
  durationFieldToMs,
});

/** `POST /jobs` `{bucket, prefix, model?}` ⇒ `202 {jobId}`. */
async function handleCreateJob(req, res) {
  let body;
  try {
    body = await readJsonBody(req, 8192);
  } catch (err) {
    sendJson(res, err.code === 'TOO_LARGE' ? 413 : 400, {
      error: err.code === 'TOO_LARGE' ? 'payload_too_large' : 'bad_request',
      message: err.code === 'TOO_LARGE' ? 'بدنهٔ درخواست بیش از حد مجاز است.' : 'بدنهٔ درخواست JSON معتبر نیست.',
    });
    return;
  }
  const result = jobsManager.createJob({ bucket: body && body.bucket, prefix: body && body.prefix, model: body && body.model });
  if (!result.ok) {
    const status = result.error === 'model_unavailable' ? 503 : 400;
    sendJson(res, status, { error: result.error, message: result.message });
    return;
  }
  sendJson(res, 202, { jobId: result.job.id });
}

/** `GET /jobs/:id` ⇒ `{state, progress?, outputKeys?, error?}`. */
function handleGetJob(req, res, jobId) {
  req.resume();
  const job = jobsManager.getJob(jobId);
  if (!job) {
    sendJson(res, 404, { error: 'job_not_found', message: 'این کار پیدا نشد.' });
    return;
  }
  const body = { state: job.state };
  if (job.progress) body.progress = job.progress;
  if (job.outputKeys) body.outputKeys = job.outputKeys;
  if (job.error) body.error = job.error;
  sendJson(res, 200, body);
}

// ───────────────────────────────────────────────────────── one job's life

/** Validated once per request, before anything is queued or spawned. */
function pickModel(url) {
  const requested = url.searchParams.get('model');
  const model = requested && requested.trim() ? requested.trim() : TRANSCRIBER_DEFAULT_MODEL;
  return model;
}

const EXT_PATTERN = /^[a-z0-9]{1,8}$/;

function pickExt(url) {
  const requested = url.searchParams.get('ext');
  if (requested && EXT_PATTERN.test(requested)) return `.${requested}`;
  return '.bin';
}

/** Reads the request body into `destPath`, enforcing TRANSCRIBER_MAX_BYTES
 * while streaming (never buffering the whole thing in memory first) — the
 * same shape as claude-runner's readJsonBody, but to a file and counting
 * raw bytes instead of parsing JSON. Rejects (and destroys the request)
 * the instant the cap is crossed, so an oversized upload never reaches the
 * temp directory in a half-written state longer than necessary. */
function readBodyToFile(req, destPath, maxBytes) {
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(destPath);
    let size = 0;
    let rejected = false;
    req.on('data', (chunk) => {
      if (rejected) return;
      size += chunk.length;
      if (size > maxBytes) {
        rejected = true;
        out.destroy();
        // 🔴 NOT `req.destroy()` here: request and response share one
        // HTTP/1.1 socket, and destroying the request tears that socket
        // down before the 413 below ever reaches the client (measured —
        // the client saw a bare ECONNRESET, never the 413 body). The
        // `rejected` guard at the top of this listener makes every further
        // chunk a no-op, so the rest of the oversized body is simply
        // drained and discarded as it arrives, and the socket stays
        // intact for the real response.
        reject(Object.assign(new Error('body too large'), { code: 'TOO_LARGE' }));
        return;
      }
      out.write(chunk);
    });
    req.on('end', () => {
      if (rejected) return;
      out.end(() => resolve(size));
    });
    req.on('error', (err) => {
      if (rejected) return;
      rejected = true;
      out.destroy();
      reject(err);
    });
    out.on('error', (err) => {
      if (rejected) return;
      rejected = true;
      reject(err);
    });
  });
}

/** Same streaming-with-a-cap shape as readBodyToFile, but collecting into
 * memory for the small JSON bodies `POST /live` takes (never a file —
 * there is nothing to clean up on this path). */
function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let rejected = false;
    req.on('data', (chunk) => {
      if (rejected) return;
      size += chunk.length;
      if (size > maxBytes) {
        rejected = true;
        reject(Object.assign(new Error('body too large'), { code: 'TOO_LARGE' }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (rejected) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', (err) => {
      if (!rejected) {
        rejected = true;
        reject(err);
      }
    });
  });
}

/** Same shape again, for the raw-PCM `POST /live/:id/chunk` body — kept in
 * memory (never a file) because it needs to become base64 for the
 * worker's stdin, and a ~10s mono 16kHz chunk (~320KB) is tiny next to
 * TRANSCRIBER_MAX_BYTES. */
function readBodyToBuffer(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let rejected = false;
    req.on('data', (chunk) => {
      if (rejected) return;
      size += chunk.length;
      if (size > maxBytes) {
        rejected = true;
        reject(Object.assign(new Error('body too large'), { code: 'TOO_LARGE' }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!rejected) resolve(Buffer.concat(chunks));
    });
    req.on('error', (err) => {
      if (!rejected) {
        rejected = true;
        reject(err);
      }
    });
  });
}

function sendJson(res, status, body) {
  if (res.writableEnded) return;
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

/** Runs one transcription job end to end: memory gate, temp dir, spawn,
 * timeout/abort kill paths, output parsing, cleanup, slot release, and
 * (always) kicking off the next FIFO waiter. Never throws — every failure
 * path resolves by writing to `res` itself. */
async function runJob(req, res, model, ext) {
  busyCount = 1;
  const jobStartedAt = Date.now();
  let tmpDir = null;
  let child = null;
  let timedOut = false;
  let clientClosed = false;
  let killTimer = null;
  let hardKillTimer = null;

  function release() {
    if (killTimer) clearTimeout(killTimer);
    if (hardKillTimer) clearTimeout(hardKillTimer);
    if (tmpDir) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch (err) {
        console.error(`[transcriber] temp cleanup failed for ${tmpDir}: ${err.message}`);
      }
    }
    busyCount = 0;
    const next = waiting.shift();
    if (next) {
      runJob(next.req, next.res, next.model, next.ext);
    }
  }

  function killChild(signal) {
    if (!child || child.killed) return;
    try {
      child.kill(signal);
    } catch {
      // already gone
    }
  }

  const onClientClose = () => {
    clientClosed = true;
    killChild('SIGINT');
    hardKillTimer = setTimeout(() => killChild('SIGKILL'), 5000);
  };

  try {
    const availableMb = memAvailableMb();
    if (availableMb !== null && availableMb < TRANSCRIBER_MIN_AVAILABLE_MB) {
      sendJson(res, 503, {
        error: 'insufficient_memory',
        message: `حافظهٔ آزاد کافی نیست (${availableMb} مگابایت از ${TRANSCRIBER_MIN_AVAILABLE_MB} مگابایت لازم).`,
      });
      release();
      return;
    }

    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'transcriber-'));
    const audioPath = path.join(tmpDir, `audio${ext}`);

    try {
      await readBodyToFile(req, audioPath, TRANSCRIBER_MAX_BYTES);
    } catch (err) {
      if (err.code === 'TOO_LARGE') {
        sendJson(res, 413, { error: 'payload_too_large', message: 'فایل صوتی بیش از حد مجاز است.' });
      } else {
        sendJson(res, 400, { error: 'bad_request', message: 'بدنهٔ درخواست خوانده نشد.' });
      }
      release();
      return;
    }

    // 🔴 NOT `req.destroyed` here — on a normal, fully-read request, Node
    // marks the IncomingMessage `destroyed` once its stream has ended, so
    // that flag is true on the ordinary success path too and is not a
    // signal of client abandonment. `clientClosed` (this function's own
    // flag, set only by the `close` listener below) is the real one; it
    // can't have fired yet at this exact line since the listener is
    // attached right here, so this only matters for the event's natural
    // firing later in the request's life (timeout/abort branches already
    // check it before using a response).
    req.on('close', onClientClose);

    child = spawn(
      TRANSCRIBER_PYTHON,
      [TRANSCRIBE_PY, audioPath, '-o', tmpDir, '-m', model, '--device', 'cpu', '-f'],
      { cwd: TRANSCRIBER_TOOL_DIR, stdio: ['ignore', 'pipe', 'pipe'], env: process.env }
    );

    try {
      os.setPriority(child.pid, 10);
    } catch (err) {
      console.error(`[transcriber] setPriority(10) failed for pid ${child.pid}: ${err.message}`);
    }
    // 🔴 Must: the OOM victim must be the transcription child, never a
    // colleague's next-server. Set BEFORE the child has done any real
    // allocation (right after spawn, same turn) — best-effort (logged, not
    // fatal, since the memory gate above and concurrency=1 are the primary
    // defences), but measured working in this card's own report.
    try {
      fs.writeFileSync(`/proc/${child.pid}/oom_score_adj`, '1000');
    } catch (err) {
      console.error(`[transcriber] oom_score_adj=1000 failed for pid ${child.pid}: ${err.message}`);
    }

    killTimer = setTimeout(() => {
      timedOut = true;
      killChild('SIGINT');
      hardKillTimer = setTimeout(() => killChild('SIGKILL'), 5000);
    }, TRANSCRIBER_TIMEOUT_MS);

    let stderrBuf = '';
    child.stderr.on('data', (chunk) => {
      if (stderrBuf.length < 4000) stderrBuf += chunk.toString('utf8');
    });

    const exitCode = await new Promise((resolve) => {
      child.on('error', (err) => {
        console.error(`[transcriber] child spawn/runtime error: ${err.message}`);
        resolve(null);
      });
      child.on('close', (code) => resolve(code));
    });

    req.removeListener('close', onClientClose);
    if (killTimer) clearTimeout(killTimer);
    if (hardKillTimer) clearTimeout(hardKillTimer);

    if (clientClosed) {
      // Nobody is listening for the response — just clean up.
      release();
      return;
    }

    if (timedOut) {
      // 🔴 Card: "Timeout ⇒ SIGINT, SIGKILL after 5s, 504" — unconditional,
      // regardless of whether the SIGINT happened to leave a usable
      // partial .srt/.md behind (transcribe.py's own KeyboardInterrupt
      // path can). The client asked for a result by a deadline; a late
      // partial one is still a timeout.
      sendJson(res, 504, { error: 'timeout', message: 'زمان رونویسی به پایان رسید.' });
      release();
      return;
    }

    const base = path.join(tmpDir, 'audio');
    const srtPath = `${base}.srt`;
    const mdPath = `${base}.md`;
    // 🔴 Card: success = .srt + .md exist, NOT the exit code — transcribe.py
    // catches per-file errors and exits 0 either way.
    if (!fs.existsSync(srtPath) || !fs.existsSync(mdPath)) {
      console.error(
        `[transcriber] decode_failed: exit=${exitCode} stderr=${stderrBuf.slice(0, 500)}`
      );
      sendJson(res, 422, { error: 'decode_failed', message: 'فایل صوتی رمزگشایی نشد.' });
      release();
      return;
    }

    const segments = parseSrt(fs.readFileSync(srtPath, 'utf8'));
    const frontMatter = parseMdFrontMatter(fs.readFileSync(mdPath, 'utf8'));
    const text = segments.map((s) => s.text).join(' ');
    const durationMs = durationFieldToMs(frontMatter['مدت']);
    const processingMs = Date.now() - jobStartedAt;

    sendJson(res, 200, {
      text,
      model: frontMatter['مدل'] || model,
      durationMs,
      processingMs,
      segments,
    });
    release();
  } catch (err) {
    console.error(`[transcriber] unexpected job error: ${err.stack || err.message}`);
    sendJson(res, 500, { error: 'internal_error', message: 'خطای داخلی سرویس رونویسی.' });
    release();
  }
}

// ──────────────────────────────────────────────────────────── live sessions
//
// At most one `LiveSession` at a time, tracked in the module-level
// `liveSession` variable (null when idle). `liveSessionStarting` closes the
// race where a second `POST /live` arrives while the first child is still
// spawning/loading — Node runs one callback at a time so this is a simple
// flag, not a mutex.
//
// Protocol with the child (worker/live_worker.py, documented in full
// there): newline-delimited JSON over stdin/stdout. Node writes exactly one
// `{"type":"chunk",...}` line per `POST /live/:id/chunk` and relies on
// STRICT FIFO ORDER to match the one response line that comes back to the
// request that caused it — never on `seq` (a duplicate `seq` gets its own
// response line too, just a cached one). `session.writeLock` is a promise
// chain that serializes "write this chunk's line, then await its matching
// response" per session, so two chunk requests racing on the network can
// never interleave their writes out of order.
let liveSession = null;
let liveSessionStarting = false;

/** Feeds `session.child`'s stdout through a line splitter and hands each
 * parsed JSON line to `session.onLine` — swapped out once, by the caller,
 * from "waiting for ready/fatal" to "dispatch to the next pending chunk". */
function wireLiveStdout(session) {
  session.child.stdout.on('data', (chunk) => {
    session.stdoutBuf += chunk.toString('utf8');
    let idx;
    while ((idx = session.stdoutBuf.indexOf('\n')) !== -1) {
      const line = session.stdoutBuf.slice(0, idx);
      session.stdoutBuf = session.stdoutBuf.slice(idx + 1);
      if (!line.trim()) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch (err) {
        console.error(`[transcriber] live session ${session.id} emitted a non-JSON stdout line: ${line.slice(0, 300)}`);
        continue;
      }
      try {
        session.onLine(msg);
      } catch (err) {
        console.error(`[transcriber] live session ${session.id} onLine handler threw: ${err.stack || err.message}`);
      }
    }
  });
}

/** Normal-operation line handler (installed once `ready` has fired): every
 * line after that point is the response to exactly the oldest still-pending
 * chunk request, in order — see the big comment above. */
function dispatchLiveLine(session, msg) {
  const pending = session.pendingChunks.shift();
  if (!pending) {
    console.error(`[transcriber] live session ${session.id} emitted a line with no pending chunk request: ${JSON.stringify(msg)}`);
    return;
  }
  pending.resolve(msg);
}

/** Writes one chunk request line and resolves/rejects with the worker's
 * matching response line (FIFO — see dispatchLiveLine). Rejects with a
 * `CHUNK_TIMEOUT`-coded error if nothing comes back within
 * TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS — the caller is responsible for tearing
 * the session down in that case (a worker that misses one deadline cannot
 * be trusted to answer the next one either, and must not keep the single
 * live slot occupied). */
function sendChunkToWorker(session, seq, pcmBase64) {
  return new Promise((resolve, reject) => {
    const entry = {
      resolve: (msg) => {
        clearTimeout(entry.timer);
        resolve(msg);
      },
      reject: (err) => {
        clearTimeout(entry.timer);
        reject(err);
      },
      timer: null,
    };
    entry.timer = setTimeout(() => {
      const idx = session.pendingChunks.indexOf(entry);
      if (idx !== -1) session.pendingChunks.splice(idx, 1);
      reject(Object.assign(new Error('live worker did not respond in time'), { code: 'CHUNK_TIMEOUT' }));
    }, TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS);
    session.pendingChunks.push(entry);
    try {
      session.child.stdin.write(`${JSON.stringify({ type: 'chunk', seq, pcm: pcmBase64 })}\n`);
    } catch (err) {
      const idx = session.pendingChunks.indexOf(entry);
      if (idx !== -1) session.pendingChunks.splice(idx, 1);
      entry.reject(err);
    }
  });
}

function resetLiveIdleTimer(session) {
  session.lastActivityAt = Date.now();
  if (session.idleTimer) clearTimeout(session.idleTimer);
  session.idleTimer = setTimeout(() => checkLiveIdle(session), TRANSCRIBER_LIVE_IDLE_MS);
}

/** Fires when TRANSCRIBER_LIVE_IDLE_MS has elapsed since the timer was last
 * reset. 🔴 BUG FIX (found measuring fa-large: one chunk decoded for 32.7s):
 * the timer used to be reset only when a chunk request ARRIVED
 * (`resetLiveIdleTimer` at the top of `processLiveChunk`), so a decode that
 * ran longer than the idle window raced its own in-flight request —
 * `closeLiveSession` would reject the pending chunk with `SESSION_CLOSED`
 * and the caller saw a misleading `worker_died` for a worker that was
 * simply still thinking. "Idle" must mean "no chunk has been in flight for
 * this long", not "no chunk has ARRIVED for this long" — so this checks
 * `session.chunkInFlight` and, if a decode is still running, defers: it
 * does not close and does not reschedule itself, because
 * `processLiveChunk`'s `finally` calls `resetLiveIdleTimer` again the
 * moment that decode finishes (success or error), which both clears the
 * deferred window and starts the next one. A worker that never answers at
 * all is still caught by TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS, a separate
 * mechanism — this guard only ever widens the idle window, never narrows
 * the wedged-worker one. */
function checkLiveIdle(session) {
  if (session.chunkInFlight) {
    console.log(`[transcriber] live session ${session.id} idle timer fired while a chunk is in flight — deferring close`);
    return;
  }
  console.log(`[transcriber] live session ${session.id} idle for ${TRANSCRIBER_LIVE_IDLE_MS}ms — closing`);
  closeLiveSession(session, 'idle_timeout').catch((err) =>
    console.error(`[transcriber] live session ${session.id} idle close failed: ${err.message}`)
  );
}

/** Graceful shutdown: tells the child to close, gives it 2s, SIGKILLs if
 * it's still alive, then clears all session bookkeeping. Idempotent —
 * `session.closed` guards against running twice (e.g. idle timer firing
 * right as a DELETE request is also closing the same session). Any chunk
 * request still queued behind `session.writeLock` when this runs is
 * rejected, never left hanging. */
async function closeLiveSession(session, reason) {
  if (session.closed) return;
  session.closed = true;
  if (session.idleTimer) clearTimeout(session.idleTimer);
  for (const pending of session.pendingChunks) {
    pending.reject(Object.assign(new Error(`live session closed (${reason})`), { code: 'SESSION_CLOSED' }));
  }
  session.pendingChunks = [];
  try {
    session.child.stdin.write(`${JSON.stringify({ type: 'close' })}\n`);
  } catch {
    // stdin already gone — child is dead or dying, the kill-timer below covers it
  }
  await new Promise((resolve) => {
    if (session.child.exitCode !== null || session.child.signalCode !== null) {
      resolve();
      return;
    }
    const killTimer = setTimeout(() => {
      try {
        session.child.kill('SIGKILL');
      } catch {
        // already gone
      }
    }, 2000);
    session.child.once('exit', () => {
      clearTimeout(killTimer);
      resolve();
    });
  });
  if (liveSession === session) liveSession = null;
  console.log(`[transcriber] live session ${session.id} closed (${reason})`);
}

/** `POST /live` — spawns the resident worker, waits for its one `ready`
 * line (or a `fatal` line / early exit), and only THEN publishes the
 * session as the single global live slot. A worker that fails to load
 * never occupies that slot. */
async function handleCreateLiveSession(req, res) {
  if (liveSession || liveSessionStarting) {
    sendJson(res, 409, { error: 'live_busy', message: 'یک نشست زندهٔ رونویسی همین حالا در حال اجراست.' });
    req.resume();
    return;
  }
  liveSessionStarting = true;
  try {
    let body;
    try {
      body = await readJsonBody(req, 8192);
    } catch (err) {
      sendJson(res, err.code === 'TOO_LARGE' ? 413 : 400, {
        error: err.code === 'TOO_LARGE' ? 'payload_too_large' : 'bad_request',
        message: err.code === 'TOO_LARGE' ? 'بدنهٔ درخواست بیش از حد مجاز است.' : 'بدنهٔ درخواست JSON معتبر نیست.',
      });
      return;
    }

    const requestedModel = body && typeof body.model === 'string' ? body.model.trim() : '';
    const model = requestedModel || TRANSCRIBER_LIVE_DEFAULT_MODEL;
    if (!allowedModels.has(model)) {
      sendJson(res, 503, { error: 'model_unavailable', message: `مدل «${model}» آماده نیست.` });
      return;
    }

    let threads = TRANSCRIBER_LIVE_THREADS;
    if (body && body.threads !== undefined) {
      const t = Number(body.threads);
      if (Number.isInteger(t) && t > 0) threads = t;
    }

    // Same gate shape as the clip endpoint (min of CT/host MemAvailable),
    // but against the live-specific floor — a resident model is held for
    // the whole session, not released after one spawn.
    const availableMb = memAvailableMb();
    if (availableMb !== null && availableMb < TRANSCRIBER_LIVE_MIN_AVAILABLE_MB) {
      sendJson(res, 503, {
        error: 'insufficient_memory',
        message: `حافظهٔ آزاد کافی نیست (${availableMb} مگابایت از ${TRANSCRIBER_LIVE_MIN_AVAILABLE_MB} مگابایت لازم) برای بار کردن مدل زندهٔ «${model}».`,
      });
      return;
    }

    const id = crypto.randomUUID();
    const child = spawn(
      TRANSCRIBER_PYTHON,
      [
        TRANSCRIBER_LIVE_WORKER_PATH,
        '--tool-dir', TRANSCRIBER_TOOL_DIR,
        '--model', model,
        '--threads', String(threads),
        '--chunk-ms', String(TRANSCRIBER_LIVE_CHUNK_MS),
      ],
      { cwd: TRANSCRIBER_TOOL_DIR, stdio: ['pipe', 'pipe', 'pipe'], env: process.env }
    );

    try {
      // Card: "child nice 5" — live is more important than the second-pass
      // job (nice 10) but still below interactive work on this shared host.
      os.setPriority(child.pid, 5);
    } catch (err) {
      console.error(`[transcriber] live setPriority(5) failed for pid ${child.pid}: ${err.message}`);
    }
    try {
      // Same must as the clip endpoint: the OOM victim must be this
      // transcription worker, never a colleague's next-server.
      fs.writeFileSync(`/proc/${child.pid}/oom_score_adj`, '1000');
    } catch (err) {
      console.error(`[transcriber] live oom_score_adj=1000 failed for pid ${child.pid}: ${err.message}`);
    }

    const session = {
      id,
      child,
      model,
      threads,
      startedAt: 0,
      lastActivityAt: 0,
      idleTimer: null,
      pendingChunks: [],
      chunkInFlight: false,
      lastAccountedSeq: -1,
      audioTimelineMs: 0,
      chunksProcessed: 0,
      writeLock: Promise.resolve(),
      closed: false,
      stdoutBuf: '',
      onLine: null,
    };

    let stderrBuf = '';
    child.stderr.on('data', (chunk) => {
      const text = chunk.toString('utf8');
      if (stderrBuf.length < 4000) stderrBuf += text;
      process.stderr.write(`[transcriber] [live_worker ${id.slice(0, 8)}] ${text}`);
    });

    let readyResolve;
    let readyReject;
    const ready = new Promise((resolve, reject) => {
      readyResolve = resolve;
      readyReject = reject;
    });
    const readyTimer = setTimeout(
      () => readyReject(new Error('live worker did not become ready in time')),
      TRANSCRIBER_LIVE_READY_TIMEOUT_MS
    );

    session.onLine = (msg) => {
      clearTimeout(readyTimer);
      if (msg.type === 'ready') {
        session.onLine = (m) => dispatchLiveLine(session, m);
        readyResolve(msg);
      } else if (msg.type === 'fatal') {
        readyReject(Object.assign(new Error(msg.message || 'live worker failed to load'), { fatal: true }));
      } else {
        readyReject(new Error(`unexpected first line from live worker: ${JSON.stringify(msg)}`));
      }
    };
    wireLiveStdout(session);

    // Covers both "crashed before ever emitting a line" (rejects `ready`,
    // a no-op if it already settled) and "crashed later, mid-session"
    // (tears the published session down) — see closeLiveSession's own
    // `session.closed` guard for why the graceful-close path doesn't
    // double-run this.
    child.once('exit', (code, signal) => {
      clearTimeout(readyTimer);
      readyReject(new Error(`live worker exited before becoming ready (code=${code} signal=${signal})`));
      if (session.closed) return;
      session.closed = true;
      console.error(`[transcriber] live session ${id} worker exited unexpectedly (code=${code} signal=${signal})`);
      if (session.idleTimer) clearTimeout(session.idleTimer);
      for (const pending of session.pendingChunks) {
        pending.reject(Object.assign(new Error('live worker exited unexpectedly'), { code: 'WORKER_DIED' }));
      }
      session.pendingChunks = [];
      if (liveSession === session) liveSession = null;
    });

    try {
      await ready;
    } catch (err) {
      try {
        child.kill('SIGKILL');
      } catch {
        // already gone
      }
      console.error(
        `[transcriber] live session ${id} failed to start: ${err.message}${stderrBuf ? ` stderr=${stderrBuf.slice(0, 500)}` : ''}`
      );
      sendJson(res, 500, { error: 'live_start_failed', message: 'کارگر زندهٔ رونویسی بار نشد.' });
      return;
    }

    if (session.closed) {
      // Extremely unlikely but possible: the child emitted `ready` and then
      // died in the same tick, before this line ran. Never publish a dead
      // session as the live slot.
      sendJson(res, 500, { error: 'live_start_failed', message: 'کارگر زندهٔ رونویسی بار شد اما فوراً بسته شد.' });
      return;
    }

    session.startedAt = Date.now();
    resetLiveIdleTimer(session);
    liveSession = session;
    sendJson(res, 200, { sessionId: id, model });
  } finally {
    liveSessionStarting = false;
  }
}

/** One chunk's worth of work, always run inside `session.writeLock` so
 * writes to the worker's stdin happen in arrival order. Never throws —
 * every path resolves by writing to `res` (or returning early because the
 * session already closed out from under this queued call). */
async function processLiveChunk(session, seq, pcm, res) {
  try {
    if (session.closed) {
      sendJson(res, 404, { error: 'session_not_found', message: 'نشست زندهٔ پیش از این بسته شده است.' });
      return;
    }
    resetLiveIdleTimer(session);

    // Absolute-time bookkeeping for `lagMs`: wall-clock time elapsed since
    // the session became ready, minus the audio timeline accounted for so
    // far. Real chunks advance the timeline by their OWN decoded duration
    // (exact, from the PCM byte length — s16le mono LIVE_SAMPLE_RATE);
    // a missing seq advances it by the NOMINAL chunk duration instead
    // (there is no real audio to measure), same accounting the worker
    // itself does for `buffer_end_ms`. A duplicate/stale seq (<=
    // lastAccountedSeq) never double-advances it.
    const durationMs = (pcm.length / 2 / LIVE_SAMPLE_RATE) * 1000;
    if (seq > session.lastAccountedSeq) {
      const missing = seq - session.lastAccountedSeq - 1;
      if (missing > 0) session.audioTimelineMs += missing * TRANSCRIBER_LIVE_CHUNK_MS;
      session.audioTimelineMs += durationMs;
      session.lastAccountedSeq = seq;
    }

    let result;
    // 🔴 BUG FIX: mark the decode as in-flight BEFORE awaiting it, and
    // always clear it + reset the idle timer in `finally` — on every path
    // out of this await, not just the success one — so `checkLiveIdle`
    // never sees a stale `chunkInFlight=true` if the worker errors, and the
    // idle window restarts from the moment this decode actually finished
    // rather than from when it started (see `checkLiveIdle`'s own comment).
    session.chunkInFlight = true;
    try {
      try {
        result = await sendChunkToWorker(session, seq, pcm.toString('base64'));
      } catch (err) {
        if (err.code === 'CHUNK_TIMEOUT') {
          closeLiveSession(session, 'chunk_timeout').catch((closeErr) =>
            console.error(`[transcriber] live session ${session.id} close-after-timeout failed: ${closeErr.message}`)
          );
          sendJson(res, 504, { error: 'timeout', message: 'کارگر زندهٔ رونویسی به‌موقع پاسخ نداد.' });
        } else if (err.code === 'SESSION_CLOSED') {
          // Improvement over the card: this is not "the worker died" (it
          // may be perfectly healthy) — the session was closed out from
          // under this pending chunk by a concurrent DELETE or (before the
          // fix above) an idle timeout. A distinct 404 tells the caller
          // the session is simply gone, instead of the misleading 500
          // `worker_died` the old single `else` branch gave every
          // non-timeout rejection.
          sendJson(res, 404, { error: 'session_not_found', message: 'نشست زندهٔ رونویسی پیش از پاسخ این تکه بسته شد.' });
        } else {
          sendJson(res, 500, { error: 'worker_died', message: 'کارگر رونویسی زنده غیرمنتظره بسته شد.' });
        }
        return;
      }
    } finally {
      session.chunkInFlight = false;
      if (!session.closed) resetLiveIdleTimer(session);
    }

    if (result.type === 'error') {
      sendJson(res, 500, { error: 'chunk_failed', message: result.message || 'خطای پردازش تکه.' });
      return;
    }

    session.chunksProcessed += 1;
    const lagMs = Math.max(0, Date.now() - session.startedAt - session.audioTimelineMs);
    // 🔴 Improvement over the card's own response shape: it lists
    // `{segments, processingMs, lagMs}` but the Prisma plan (PLAN.md
    // §2.1, `MeetingLiveSegment.gap`) needs to know per-chunk whether this
    // was a jaafal (missing-seq) chunk to persist that flag — the worker
    // already computes it, so surfacing it here costs nothing and saves
    // card 4 from re-deriving it from seq gaps itself.
    sendJson(res, 200, {
      segments: Array.isArray(result.segments) ? result.segments : [],
      processingMs: result.processingMs,
      lagMs: Math.round(lagMs),
      gap: Boolean(result.gap),
    });
  } catch (err) {
    console.error(`[transcriber] live chunk handling error: ${err.stack || err.message}`);
    sendJson(res, 500, { error: 'internal_error', message: 'خطای داخلی سرویس رونویسی زنده.' });
  }
}

/** `POST /live/:id/chunk?seq=N` — validates the session id and seq, reads
 * the raw PCM body, then hands off to `processLiveChunk` inside the
 * session's write lock (see the big comment above `liveSession`). */
async function handleLiveChunk(req, res, sessionId, seqRaw) {
  if (!liveSession || liveSession.id !== sessionId) {
    sendJson(res, 404, { error: 'session_not_found', message: 'نشست زندهٔ یافت نشد یا پیش از این بسته شده.' });
    req.resume();
    return;
  }
  const session = liveSession;
  const seq = Number(seqRaw);
  if (seqRaw === null || !Number.isInteger(seq) || seq < 0) {
    sendJson(res, 400, { error: 'bad_request', message: 'پارامتر seq باید عدد صحیح نامنفی باشد.' });
    req.resume();
    return;
  }

  let pcm;
  try {
    pcm = await readBodyToBuffer(req, TRANSCRIBER_MAX_BYTES);
  } catch (err) {
    if (err.code === 'TOO_LARGE') {
      sendJson(res, 413, { error: 'payload_too_large', message: 'تکه‌ی صوتی بیش از حد مجاز است.' });
    } else {
      sendJson(res, 400, { error: 'bad_request', message: 'بدنهٔ درخواست خوانده نشد.' });
    }
    return;
  }

  session.writeLock = session.writeLock
    .then(() => processLiveChunk(session, seq, pcm, res))
    .catch((err) => console.error(`[transcriber] live session ${session.id} writeLock chain error: ${err.stack || err.message}`));
}

/** `DELETE /live/:id`. */
async function handleDeleteLiveSession(req, res, sessionId) {
  req.resume();
  if (!liveSession || liveSession.id !== sessionId) {
    sendJson(res, 404, { error: 'session_not_found', message: 'نشست زندهٔ یافت نشد.' });
    return;
  }
  const session = liveSession;
  await closeLiveSession(session, 'client_request');
  sendJson(res, 200, { ok: true, sessionId: session.id });
}

/** `GET /health` — same auth as every other endpoint (card: an
 * unauthenticated caller must not even learn service state), so this is
 * not a plain liveness probe a load balancer could hit anonymously. */
function handleHealth(req, res) {
  req.resume();
  sendJson(res, 200, {
    ok: true,
    models: { configured: CONFIGURED_MODEL_NAMES, ready: [...allowedModels] },
    clip: { busyCount, queueDepth: queueDepth() },
    live: liveSession
      ? {
          sessionId: liveSession.id,
          model: liveSession.model,
          threads: liveSession.threads,
          // 🔴 Not asked for by the card, added for the measurement sweep
          // (and for ops afterwards): without this, finding which process
          // to sample RSS/CPU for means grepping `ps` for the script path,
          // racy on a host that can have other python processes. /health
          // already requires the same bearer auth as every other
          // endpoint, so this does not widen what an unauthenticated
          // caller on the box can see.
          pid: liveSession.child.pid,
          startedAt: liveSession.startedAt,
          uptimeMs: Date.now() - liveSession.startedAt,
          lastActivityAt: liveSession.lastActivityAt,
          idleMsRemaining: Math.max(0, TRANSCRIBER_LIVE_IDLE_MS - (Date.now() - liveSession.lastActivityAt)),
          chunksProcessed: liveSession.chunksProcessed,
          lagMs: Math.round(Math.max(0, Date.now() - liveSession.startedAt - liveSession.audioTimelineMs)),
        }
      : null,
  });
}

// ──────────────────────────────────────────────────────────────── HTTP

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    res.writeHead(400);
    res.end();
    req.resume();
    return;
  }

  // ── live sessions (card 1) — matched before the /transcribe fallback ──
  if (req.method === 'GET' && url.pathname === '/health') {
    if (!isAuthorized(req)) {
      res.writeHead(401);
      res.end();
      req.resume();
      return;
    }
    handleHealth(req, res);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/live') {
    if (!isAuthorized(req)) {
      res.writeHead(401);
      res.end();
      req.resume();
      return;
    }
    handleCreateLiveSession(req, res).catch((err) => {
      console.error(`[transcriber] unexpected /live error: ${err.stack || err.message}`);
      sendJson(res, 500, { error: 'internal_error', message: 'خطای داخلی سرویس رونویسی.' });
    });
    return;
  }

  const liveChunkMatch = url.pathname.match(/^\/live\/([^/]+)\/chunk$/);
  if (req.method === 'POST' && liveChunkMatch) {
    if (!isAuthorized(req)) {
      res.writeHead(401);
      res.end();
      req.resume();
      return;
    }
    const sessionId = decodeURIComponent(liveChunkMatch[1]);
    const seqRaw = url.searchParams.get('seq');
    handleLiveChunk(req, res, sessionId, seqRaw).catch((err) => {
      console.error(`[transcriber] unexpected /live/:id/chunk error: ${err.stack || err.message}`);
      sendJson(res, 500, { error: 'internal_error', message: 'خطای داخلی سرویس رونویسی.' });
    });
    return;
  }

  const liveIdMatch = url.pathname.match(/^\/live\/([^/]+)$/);
  if (req.method === 'DELETE' && liveIdMatch) {
    if (!isAuthorized(req)) {
      res.writeHead(401);
      res.end();
      req.resume();
      return;
    }
    handleDeleteLiveSession(req, res, decodeURIComponent(liveIdMatch[1])).catch((err) => {
      console.error(`[transcriber] unexpected DELETE /live/:id error: ${err.stack || err.message}`);
      sendJson(res, 500, { error: 'internal_error', message: 'خطای داخلی سرویس رونویسی.' });
    });
    return;
  }

  // ── batch jobs (card 6) ──────────────────────────────────────────────
  if (req.method === 'POST' && url.pathname === '/jobs') {
    if (!isAuthorized(req)) {
      res.writeHead(401);
      res.end();
      req.resume();
      return;
    }
    handleCreateJob(req, res).catch((err) => {
      console.error(`[transcriber] unexpected POST /jobs error: ${err.stack || err.message}`);
      sendJson(res, 500, { error: 'internal_error', message: 'خطای داخلی سرویس رونویسی.' });
    });
    return;
  }

  const jobIdMatch = url.pathname.match(/^\/jobs\/([^/]+)$/);
  if (req.method === 'GET' && jobIdMatch) {
    if (!isAuthorized(req)) {
      res.writeHead(401);
      res.end();
      req.resume();
      return;
    }
    handleGetJob(req, res, decodeURIComponent(jobIdMatch[1]));
    return;
  }

  if (req.method !== 'POST' || url.pathname !== '/transcribe') {
    res.writeHead(404);
    res.end();
    req.resume();
    return;
  }

  // Auth before anything else (including the busy/queue check) — an
  // unauthenticated caller must not even learn whether the service is busy.
  if (!isAuthorized(req)) {
    res.writeHead(401);
    res.end();
    req.resume();
    return;
  }

  const model = pickModel(url);
  if (!allowedModels.has(model)) {
    // 🔴 Card: "Not ready ⇒ 503 model_unavailable; never download in a
    // request." Covers both "known model, weights not fetched yet" and "not
    // in TRANSCRIBER_MODELS at all" with the one response the card asks
    // for — a typo'd model name gets the same honest "can't do that right
    // now" rather than a different error code for a distinction the client
    // can't act on differently anyway.
    sendJson(res, 503, {
      error: 'model_unavailable',
      message: `مدل «${model}» آماده نیست.`,
    });
    req.resume();
    return;
  }

  const ext = pickExt(url);

  // 🔴 Concurrency 1 + up to TRANSCRIBER_MAX_WAITING FIFO waiters. Node runs
  // one JS callback at a time, so this check-then-set has no race window.
  if (busyCount >= 1) {
    if (queueDepth() >= TRANSCRIBER_MAX_WAITING) {
      sendJson(res, 429, { error: 'busy', message: 'سرویس رونویسی مشغول است؛ کمی بعد دوباره تلاش کنید.' });
      req.resume();
      return;
    }
    waiting.push({ req, res, model, ext });
    // If the queued caller disconnects before its turn ever comes, drop it
    // from the queue instead of running a job nobody will read.
    req.once('close', () => {
      const i = waiting.findIndex((w) => w.req === req);
      if (i !== -1) waiting.splice(i, 1);
    });
    return;
  }

  runJob(req, res, model, ext);
});

server.listen(PORT, HOST, () => {
  console.log(`[transcriber] listening on http://${HOST}:${PORT} (python=${TRANSCRIBER_PYTHON}, toolDir=${TRANSCRIBER_TOOL_DIR})`);
});
