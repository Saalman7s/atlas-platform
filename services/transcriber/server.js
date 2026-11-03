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
