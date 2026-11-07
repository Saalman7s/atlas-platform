#!/usr/bin/env node
'use strict';

/**
 * services/transcriber/__checks__/run.js — card 19's own acceptance test
 * entry point: `node services/transcriber/__checks__/run.js`.
 *
 * Starts a SCRATCH instance of ../server.js against a fake tool dir (stub
 * transcribe.py/hf_fetch.py in __checks__/fake-tool — never faster-whisper,
 * never a real model, never the saeed/redman/zeynali runners or any other
 * live port on this machine) on its own port, and drives it through every
 * case the card names: busy, queue, timeout, abort, 413, 422/no-output,
 * plus model_unavailable and auth as sturdier additions. Ends by asserting
 * zero leftover `/tmp/transcriber-*` directories — the same assertion the
 * card's own `pass:` line makes from the shell.
 *
 * No test framework (same spirit as claude-runner's
 * busy-release.check.sh/fake-claude.sh) — a numbered PASS/FAIL report and
 * a non-zero exit code on any failure.
 */

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');

const DIR = path.resolve(__dirname, '..');
const FAKE_TOOL_DIR = path.join(__dirname, 'fake-tool');
const PORT = 14136;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const TOKEN = 'run-js-check-token-at-least-32-characters-long';
const TIMEOUT_MS = 1200;

let pass = 0;
let fail = 0;
function report(label, ok, detail) {
  if (ok) {
    pass += 1;
    console.log(`PASS — ${label}`);
  } else {
    fail += 1;
    console.log(`FAIL — ${label}${detail ? `: ${detail}` : ''}`);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function post(pathAndQuery, body, { token = TOKEN, signal } = {}) {
  const res = await fetch(`${BASE_URL}${pathAndQuery}`, {
    method: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body,
    signal,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    // some responses (404/401) have no body
  }
  return { status: res.status, json };
}

function bodyOf(bytes) {
  return new Blob([new Uint8Array(bytes)]);
}

const FAKE_OK_BODY = bodyOf(Buffer.from('fake audio bytes'));

async function waitForListening(child) {
  return new Promise((resolve, reject) => {
    let buf = '';
    const onData = (chunk) => {
      buf += chunk.toString('utf8');
      if (buf.includes('listening on')) {
        child.stdout.off('data', onData);
        resolve();
      }
    };
    child.stdout.on('data', onData);
    child.on('exit', (code) => reject(new Error(`server exited early with code ${code}: ${buf}`)));
    setTimeout(() => reject(new Error(`server did not start within 10s: ${buf}`)), 10_000);
  });
}

async function main() {
  // Scratch model cache: fake-model is "ready" (.complete present),
  // not-ready-model deliberately is not — exercises 503 model_unavailable
  // without needing a second fake tool dir.
  // Deliberately NOT a `transcriber-*` prefix: the leftover-temp-dir
  // assertion below greps for exactly that prefix (the service's own job
  // tmp dirs under `os.tmpdir()`), and this harness's own scratch model
  // cache dir must never shadow that check by matching its own filter.
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-check-model-cache-'));
  fs.mkdirSync(path.join(cacheDir, 'fake__fake-model-repo'), { recursive: true });
  fs.writeFileSync(path.join(cacheDir, 'fake__fake-model-repo', '.complete'), 'fake/fake-model-repo');

  const child = spawn(
    process.execPath,
    [path.join(DIR, 'server.js')],
    {
      cwd: DIR,
      env: {
        ...process.env,
        TRANSCRIBER_TOKEN: TOKEN,
        TRANSCRIBER_PYTHON: '/usr/bin/python3',
        TRANSCRIBER_TOOL_DIR: FAKE_TOOL_DIR,
        TRANSCRIBER_HOST: '127.0.0.1',
        TRANSCRIBER_PORT: String(PORT),
        TRANSCRIBER_MODELS: 'fake-model,not-ready-model',
        TRANSCRIBER_MAX_WAITING: '2',
        // Low on purpose: this suite must pass on the real dev LXC's own
        // tight memory, same as every other job this service will ever
        // run — the fake tool uses negligible RAM, so this only tests the
        // gate's wiring, not a real memory ceiling.
        TRANSCRIBER_MIN_AVAILABLE_MB: '1',
        TRANSCRIBER_TIMEOUT_MS: String(TIMEOUT_MS),
        TRANSCRIBER_MAX_BYTES: '2000000',
        AATILIS_WHISPER_DIR: cacheDir,
        // Intentionally NOT set — the fake tool's own default (10s) is what
        // every ext=slow case relies on sleeping past, so the server's own
        // TRANSCRIBER_TIMEOUT_MS (not the fake script finishing early) is
        // what each of those cases is actually proving.
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  child.stderr.on('data', (chunk) => process.stderr.write(`[server] ${chunk}`));

  const cleanup = () => {
    fs.rmSync(cacheDir, { recursive: true, force: true });
    if (!child.killed) child.kill('SIGKILL');
  };

  try {
    await waitForListening(child);

    // ── auth ──────────────────────────────────────────────────────────
    {
      const noToken = await post('/transcribe?ext=ok', FAKE_OK_BODY, { token: null });
      report('no Authorization header -> 401', noToken.status === 401, `status=${noToken.status}`);
    }
    {
      const badMethod = await fetch(`${BASE_URL}/transcribe`, { method: 'GET' });
      report('GET /transcribe -> 404 (POST-only)', badMethod.status === 404, `status=${badMethod.status}`);
    }

    // ── baseline success ─────────────────────────────────────────────
    {
      const r = await post('/transcribe?model=fake-model&ext=ok', FAKE_OK_BODY);
      const ok =
        r.status === 200 &&
        r.json &&
        r.json.text === 'سلام دنیا این یک رونویسی آزمایشی است' &&
        r.json.model === 'fake-model' &&
        r.json.durationMs === 4000 &&
        Array.isArray(r.json.segments) &&
        r.json.segments.length === 2;
      report('baseline success -> 200 with parsed text/segments/durationMs', ok, JSON.stringify(r));
    }

    // ── model_unavailable ────────────────────────────────────────────
    {
      const r = await post('/transcribe?model=not-ready-model&ext=ok', FAKE_OK_BODY);
      report('model without .complete -> 503 model_unavailable', r.status === 503 && r.json?.error === 'model_unavailable', JSON.stringify(r));
    }
    {
      const r = await post('/transcribe?model=totally-unknown&ext=ok', FAKE_OK_BODY);
      report('unknown model name -> 503 model_unavailable (not a crash)', r.status === 503, JSON.stringify(r));
    }

    // ── 413 ──────────────────────────────────────────────────────────
    {
      const big = bodyOf(Buffer.alloc(3_000_000, 1));
      const r = await post('/transcribe?model=fake-model&ext=ok', big);
      report('body over TRANSCRIBER_MAX_BYTES -> 413', r.status === 413 && r.json?.error === 'payload_too_large', JSON.stringify(r));
    }

    // ── 422 / no-output ──────────────────────────────────────────────
    {
      const r = await post('/transcribe?model=fake-model&ext=fail', FAKE_OK_BODY);
      report('child exits 0 but writes no .srt/.md -> 422 decode_failed', r.status === 422 && r.json?.error === 'decode_failed', JSON.stringify(r));
    }

    // ── queue (busy, then a second request queues and still succeeds) ──
    {
      const slowP = post('/transcribe?model=fake-model&ext=medium', FAKE_OK_BODY);
      await sleep(150); // let the medium job actually start (occupy the slot)
      const queuedP = post('/transcribe?model=fake-model&ext=ok', FAKE_OK_BODY);
      const [slowR, queuedR] = await Promise.all([slowP, queuedP]);
      report(
        'a request arriving while busy is queued (FIFO), not rejected',
        slowR.status === 200 && queuedR.status === 200,
        `slow=${JSON.stringify(slowR)} queued=${JSON.stringify(queuedR)}`,
      );
    }

    // ── busy: queue full -> 429 ──────────────────────────────────────
    {
      const occupying = post('/transcribe?model=fake-model&ext=slow', FAKE_OK_BODY);
      await sleep(150);
      const waiters = [
        post('/transcribe?model=fake-model&ext=slow', FAKE_OK_BODY),
        post('/transcribe?model=fake-model&ext=slow', FAKE_OK_BODY),
      ];
      await sleep(50);
      const overflow = await post('/transcribe?model=fake-model&ext=ok', FAKE_OK_BODY);
      report('queue already at TRANSCRIBER_MAX_WAITING -> 429 busy immediately', overflow.status === 429 && overflow.json?.error === 'busy', JSON.stringify(overflow));
      await Promise.all([occupying, ...waiters]); // drain before the next case
    }

    // ── timeout ──────────────────────────────────────────────────────
    {
      const t0 = Date.now();
      // ext=slow with no FAKE_SLOW_SECONDS override sleeps 10s by default in
      // the fake tool, well past TRANSCRIBER_TIMEOUT_MS (1.2s) — the real
      // assertion is that the SERVER's own timeout fires and kills it, not
      // that the fake script finishes on its own.
      const r = await post('/transcribe?model=fake-model&ext=slow', FAKE_OK_BODY);
      const elapsed = Date.now() - t0;
      report(
        'run exceeding TRANSCRIBER_TIMEOUT_MS -> 504, killed well under its own 10s sleep',
        r.status === 504 && r.json?.error === 'timeout' && elapsed < 8000,
        `status=${r.status} elapsed=${elapsed}ms`,
      );
    }

    // ── abort (client disconnect) releases the slot ───────────────────
    {
      const controller = new AbortController();
      const abortedP = post('/transcribe?model=fake-model&ext=slow', FAKE_OK_BODY, { signal: controller.signal }).catch((e) => ({ aborted: true, name: e.name }));
      await sleep(150);
      controller.abort();
      await abortedP;
      await sleep(300); // give the server's own close handler time to kill+release
      const r = await post('/transcribe?model=fake-model&ext=ok', FAKE_OK_BODY);
      report('client disconnect releases the busy slot for the next request', r.status === 200, JSON.stringify(r));
    }

    // ── temp cleanup ───────────────────────────────────────────────────
    {
      const leftover = fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('transcriber-'));
      report('no leftover /tmp/transcriber-* directories after the whole suite', leftover.length === 0, JSON.stringify(leftover));
    }
  } finally {
    cleanup();
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
