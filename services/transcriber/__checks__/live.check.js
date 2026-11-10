#!/usr/bin/env node
'use strict';

/**
 * services/transcriber/__checks__/live.check.js — card 1's own acceptance
 * test for the live-session endpoints (`POST /live`, `POST
 * /live/:id/chunk`, `DELETE /live/:id`, `GET /health`).
 *
 * Drives ../server.js against __checks__/fake-tool/live_worker.py (via
 * TRANSCRIBER_LIVE_WORKER_PATH) — no faster-whisper, no numpy, no real
 * model, same spirit as run.js's fake clip tool. Most cases share one
 * scratch instance (port 14231); a few need their own instance with a
 * different knob (insufficient_memory, idle close, chunk timeout, worker
 * load failure) so they get a dedicated `withServer()` call each.
 *
 * No test framework — numbered PASS/FAIL report, non-zero exit on failure.
 */

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');

const DIR = path.resolve(__dirname, '..');
const FAKE_TOOL_DIR = path.join(__dirname, 'fake-tool');
const FAKE_LIVE_WORKER = path.join(__dirname, 'fake-tool', 'live_worker.py');
const TOKEN = 'live-check-token-at-least-32-characters-long';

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

function waitForListening(child, timeoutMs = 8000) {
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
    setTimeout(() => reject(new Error(`server did not start within ${timeoutMs}ms: ${buf}`)), timeoutMs);
  });
}

/** Starts one scratch server instance and returns {baseUrl, stop(), post(), del(), get()}. */
async function startServer(port, envOverrides) {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-live-check-model-cache-'));
  fs.mkdirSync(path.join(cacheDir, 'fake__fake-model-repo'), { recursive: true });
  fs.writeFileSync(path.join(cacheDir, 'fake__fake-model-repo', '.complete'), 'fake/fake-model-repo');

  const child = spawn(process.execPath, [path.join(DIR, 'server.js')], {
    cwd: DIR,
    env: {
      ...process.env,
      TRANSCRIBER_TOKEN: TOKEN,
      TRANSCRIBER_PYTHON: '/usr/bin/python3',
      TRANSCRIBER_TOOL_DIR: FAKE_TOOL_DIR,
      TRANSCRIBER_LIVE_WORKER_PATH: FAKE_LIVE_WORKER,
      TRANSCRIBER_HOST: '127.0.0.1',
      TRANSCRIBER_PORT: String(port),
      TRANSCRIBER_MODELS: 'fake-model,not-ready-model',
      TRANSCRIBER_MAX_WAITING: '2',
      TRANSCRIBER_MIN_AVAILABLE_MB: '1',
      TRANSCRIBER_LIVE_MIN_AVAILABLE_MB: '1',
      TRANSCRIBER_TIMEOUT_MS: '2000',
      TRANSCRIBER_MAX_BYTES: '2000000',
      TRANSCRIBER_LIVE_IDLE_MS: '60000',
      TRANSCRIBER_LIVE_READY_TIMEOUT_MS: '3000',
      TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS: '2000',
      AATILIS_WHISPER_DIR: cacheDir,
      ...envOverrides,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stderr.on('data', (chunk) => process.stderr.write(`[server:${port}] ${chunk}`));
  await waitForListening(child);

  const baseUrl = `http://127.0.0.1:${port}`;
  async function raw(method, pathAndQuery, body, { token = TOKEN } = {}) {
    const res = await fetch(`${baseUrl}${pathAndQuery}`, {
      method,
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body,
    });
    let json = null;
    try {
      json = await res.json();
    } catch {
      // some responses have no body
    }
    return { status: res.status, json };
  }

  return {
    post: (p, body, opts) => raw('POST', p, body, opts),
    del: (p, opts) => raw('DELETE', p, undefined, opts),
    get: (p, opts) => raw('GET', p, undefined, opts),
    stop: () => {
      fs.rmSync(cacheDir, { recursive: true, force: true });
      if (!child.killed) child.kill('SIGKILL');
    },
  };
}

function pcmChunk(ms = 500) {
  // s16le mono 16kHz silence — only the BYTE LENGTH matters to server.js's
  // own lag/timeline accounting; the fake worker never decodes it.
  return new Blob([new Uint8Array(Math.round((ms / 1000) * 16000) * 2)]);
}

async function main() {
  // ── main happy-path + validation suite ──────────────────────────────
  {
    const s = await startServer(14231, {});
    try {
      // auth
      {
        const r = await s.post('/live', JSON.stringify({ model: 'fake-model' }), { token: null });
        report('POST /live without auth -> 401', r.status === 401, JSON.stringify(r));
      }

      // model_unavailable
      {
        const r = await s.post('/live', JSON.stringify({ model: 'not-ready-model' }));
        report('POST /live with a not-ready model -> 503 model_unavailable', r.status === 503 && r.json?.error === 'model_unavailable', JSON.stringify(r));
      }

      // create
      let sessionId;
      {
        const r = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
        sessionId = r.json?.sessionId;
        report(
          'POST /live -> 200 {sessionId, model}',
          r.status === 200 && typeof sessionId === 'string' && sessionId.length > 0 && r.json.model === 'fake-model',
          JSON.stringify(r),
        );
      }

      // second session while one is active -> 409
      {
        const r = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
        report('a second POST /live while one is active -> 409 live_busy', r.status === 409 && r.json?.error === 'live_busy', JSON.stringify(r));
      }

      // health shows the live session
      {
        const r = await s.get('/health');
        report(
          'GET /health shows the active live session',
          r.status === 200 && r.json?.live?.sessionId === sessionId && r.json.live.model === 'fake-model',
          JSON.stringify(r),
        );
      }

      // ordered chunks
      {
        const r0 = await s.post(`/live/${sessionId}/chunk?seq=0`, pcmChunk());
        const r1 = await s.post(`/live/${sessionId}/chunk?seq=1`, pcmChunk());
        const r2 = await s.post(`/live/${sessionId}/chunk?seq=2`, pcmChunk());
        const ok =
          r0.status === 200 && r0.json?.segments?.[0]?.text === 'seq-0' && r0.json.gap === false &&
          r1.status === 200 && r1.json?.segments?.[0]?.text === 'seq-1' && r1.json.gap === false &&
          r2.status === 200 && r2.json?.segments?.[0]?.text === 'seq-2' && r2.json.gap === false &&
          typeof r0.json.lagMs === 'number' && typeof r0.json.processingMs === 'number';
        report('ordered chunks (seq 0,1,2) come back in order with the right text', ok, JSON.stringify({ r0, r1, r2 }));
      }

      // duplicate seq is idempotent
      {
        const r = await s.post(`/live/${sessionId}/chunk?seq=1`, pcmChunk());
        report('duplicate seq=1 -> 200, same cached segment (idempotent)', r.status === 200 && r.json?.segments?.[0]?.text === 'seq-1', JSON.stringify(r));
      }

      // gap (jump from 2 to 4)
      {
        const r = await s.post(`/live/${sessionId}/chunk?seq=4`, pcmChunk());
        report('missing seq (3) -> gap=true on the next chunk', r.status === 200 && r.json?.gap === true, JSON.stringify(r));
      }

      // bad seq
      {
        const r = await s.post(`/live/${sessionId}/chunk`, pcmChunk());
        report('chunk request with no ?seq= -> 400 bad_request', r.status === 400 && r.json?.error === 'bad_request', JSON.stringify(r));
      }
      {
        const r = await s.post(`/live/${sessionId}/chunk?seq=-1`, pcmChunk());
        report('chunk request with a negative seq -> 400 bad_request', r.status === 400 && r.json?.error === 'bad_request', JSON.stringify(r));
      }

      // unknown session id
      {
        const r = await s.post('/live/not-a-real-session/chunk?seq=0', pcmChunk());
        report('chunk for an unknown session id -> 404 session_not_found', r.status === 404 && r.json?.error === 'session_not_found', JSON.stringify(r));
      }

      // DELETE closes it
      {
        const r = await s.del(`/live/${sessionId}`);
        report('DELETE /live/:id -> 200 {ok:true}', r.status === 200 && r.json?.ok === true, JSON.stringify(r));
      }
      {
        const r = await s.get('/health');
        report('GET /health shows live:null after DELETE', r.status === 200 && r.json?.live === null, JSON.stringify(r));
      }
      {
        const r = await s.post(`/live/${sessionId}/chunk?seq=5`, pcmChunk());
        report('chunk against the now-deleted session id -> 404', r.status === 404 && r.json?.error === 'session_not_found', JSON.stringify(r));
      }

      // slot is free again — a new session can be created
      {
        const r = await s.post('/live', JSON.stringify({ model: 'fake-model', threads: 6 }));
        report('a new POST /live after DELETE succeeds (slot freed)', r.status === 200 && typeof r.json?.sessionId === 'string', JSON.stringify(r));
        await s.del(`/live/${r.json.sessionId}`);
      }
    } finally {
      s.stop();
    }
  }

  // ── insufficient_memory gate ─────────────────────────────────────────
  {
    const s = await startServer(14232, { TRANSCRIBER_LIVE_MIN_AVAILABLE_MB: '999999999' });
    try {
      const r = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
      report('POST /live with an impossible TRANSCRIBER_LIVE_MIN_AVAILABLE_MB -> 503 insufficient_memory', r.status === 503 && r.json?.error === 'insufficient_memory', JSON.stringify(r));
    } finally {
      s.stop();
    }
  }

  // ── worker load failure never occupies the slot ──────────────────────
  {
    const s = await startServer(14233, { FAKE_LIVE_FATAL: 'fake model load failure' });
    try {
      const r1 = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
      report('worker emitting fatal on load -> 500 live_start_failed', r1.status === 500 && r1.json?.error === 'live_start_failed', JSON.stringify(r1));
      const health = await s.get('/health');
      report('after a load failure, /health shows live:null (slot not held)', health.json?.live === null, JSON.stringify(health));
    } finally {
      s.stop();
    }
  }

  // ── idle close ─────────────────────────────────────────────────────
  {
    const s = await startServer(14234, { TRANSCRIBER_LIVE_IDLE_MS: '400' });
    try {
      const created = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
      const sessionId = created.json?.sessionId;
      await s.post(`/live/${sessionId}/chunk?seq=0`, pcmChunk());
      await sleep(900); // > TRANSCRIBER_LIVE_IDLE_MS since the last chunk
      const health = await s.get('/health');
      report('no chunk for > TRANSCRIBER_LIVE_IDLE_MS -> idle-closed, /health shows live:null', health.json?.live === null, JSON.stringify(health));
      const recreated = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
      report('after idle close, a new POST /live succeeds (child reaped, slot freed)', recreated.status === 200, JSON.stringify(recreated));
    } finally {
      s.stop();
    }
  }

  // ── idle timer must not fire while a chunk is still decoding (bug fix) ─
  // Measured on 103: one real fa-large chunk decoded for 32.7s. Before the
  // fix, the idle timer was reset only when a chunk ARRIVED, so a decode
  // slower than TRANSCRIBER_LIVE_IDLE_MS raced its own in-flight request —
  // `closeLiveSession` tore the session down mid-decode and the caller got
  // a misleading `worker_died`. IDLE_MS here (300) is well inside the fake
  // worker's own CHUNK_DELAY (900ms), and CHUNK_TIMEOUT_MS (5000) is well
  // above it, isolating this from the separate chunk-timeout mechanism.
  {
    const s = await startServer(14236, {
      TRANSCRIBER_LIVE_IDLE_MS: '300',
      TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS: '5000',
      FAKE_LIVE_CHUNK_DELAY_S: '0.9',
    });
    try {
      const created = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
      const sessionId = created.json?.sessionId;
      const r = await s.post(`/live/${sessionId}/chunk?seq=0`, pcmChunk());
      report(
        'a chunk decoding for 900ms with a 300ms idle timeout still returns its real result (not worker_died)',
        r.status === 200 && r.json?.segments?.[0]?.text === 'seq-0',
        JSON.stringify(r),
      );
      const healthRightAfter = await s.get('/health');
      report(
        'the session survives a decode longer than the idle window',
        healthRightAfter.json?.live?.sessionId === sessionId,
        JSON.stringify(healthRightAfter),
      );
      // Idle resumes counting from chunk COMPLETION (processLiveChunk's
      // `finally` calls resetLiveIdleTimer again) — so with no further
      // chunks, the session must still idle-close after another
      // TRANSCRIBER_LIVE_IDLE_MS.
      await sleep(700);
      const healthAfterIdle = await s.get('/health');
      report(
        'idle close still happens once the chunk is done and no new chunk arrives',
        healthAfterIdle.json?.live === null,
        JSON.stringify(healthAfterIdle),
      );
    } finally {
      s.stop();
    }
  }

  // ── chunk timeout tears the session down ─────────────────────────────
  {
    const s = await startServer(14235, { TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS: '300', FAKE_LIVE_CHUNK_DELAY_S: '2' });
    try {
      const created = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
      const sessionId = created.json?.sessionId;
      const t0 = Date.now();
      const r = await s.post(`/live/${sessionId}/chunk?seq=0`, pcmChunk());
      const elapsed = Date.now() - t0;
      report('a chunk the worker never answers -> 504 timeout, well under its own 2s delay', r.status === 504 && r.json?.error === 'timeout' && elapsed < 1500, `status=${r.status} elapsed=${elapsed}`);
      // closeLiveSession's own grace period is 2s (graceful "close" message,
      // then SIGKILL) — the fake worker is still asleep inside its 2s
      // FAKE_LIVE_CHUNK_DELAY_S and can't even read that message until it
      // wakes up, so this needs to comfortably clear both.
      await sleep(2600);
      const health = await s.get('/health');
      report('after a chunk timeout, the session is torn down (slot freed)', health.json?.live === null, JSON.stringify(health));
    } finally {
      s.stop();
    }
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
