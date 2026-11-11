#!/usr/bin/env node
'use strict';

/**
 * services/transcriber/__checks__/jobs.check.js — card 6b's own acceptance
 * test for the batch `POST/GET /jobs` endpoints (`../jobs.js`, read through
 * `../server.js`'s wiring and `../s3-client.js`).
 *
 * Drives a scratch `../server.js` instance against a FAKE S3 — one
 * `http.createServer` in this file answering exactly the three operations
 * `s3-client.js` ever calls from the job pipeline (`listObjects` ⇒
 * `GET ?list-type=2&prefix=`, `getObject` ⇒ `GET /<bucket>/<key>`,
 * `putObject` ⇒ `PUT /<bucket>/<key>`), never SigV4-checked — card's own
 * words: "امضای SigV4 را نسنج". Seeding the fake bucket is done by writing
 * straight into the in-memory `Map` this file owns (no HTTP round trip
 * needed for that — only `s3-client.js`'s own calls go over the wire).
 *
 * Audio "parts" use `fake-tool/transcribe.py`'s own `.wN` extension (see
 * that file's docstring): `part-0000.w19` decodes to a real 60.000s
 * duration (`3*(19+1)`), `part-0001.w9` to a real 30.000s duration
 * (`3*(9+1)`) — DIFFERENT, self-consistent numbers chosen so the second
 * part's offset (`startMs`) landing at exactly 60500 (seg_start_ms=500 +
 * 60000) proves `jobs.js` is offsetting by each part's REAL decoded
 * duration (via its own `مدت` front-matter field), not the nominal 60s
 * fallback (`NOMINAL_PART_MS`) that would also "pass" a same-named but
 * unreal 60s-per-part test.
 *
 * No test framework — numbered PASS/FAIL report, non-zero exit on failure.
 */

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const http = require('node:http');
const { spawn } = require('node:child_process');

const DIR = path.resolve(__dirname, '..');
const FAKE_TOOL_DIR = path.join(__dirname, 'fake-tool');
const FAKE_LIVE_WORKER = path.join(__dirname, 'fake-tool', 'live_worker.py');
const TOKEN = 'jobs-check-token-at-least-32-characters-long-xx';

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

// ─────────────────────────────────────────────────────── fake S3 server

/**
 * Starts a bare in-memory S3 stand-in. Implements only what the job
 * pipeline's own `s3-client.js` calls: `ListObjectsV2` (GET, no key,
 * `?list-type=2&prefix=`), `GetObject` (GET with a key, 404 when absent),
 * `PutObject` (PUT with a key). Everything else is a plain 400 — there is
 * no SigV4 verification here at all, per the card.
 */
function startFakeS3() {
  const store = new Map(); // `${bucket}/${key}` -> Buffer
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://fake-s3');
    const segs = u.pathname.split('/').filter((s) => s.length > 0).map(decodeURIComponent);
    const bucket = segs[0] || '';
    const key = segs.slice(1).join('/');
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);

      if (req.method === 'GET' && !key && u.searchParams.get('list-type') === '2') {
        const prefix = u.searchParams.get('prefix') || '';
        const keys = Array.from(store.keys())
          .filter((k) => k.startsWith(`${bucket}/`))
          .map((k) => k.slice(bucket.length + 1))
          .filter((k) => k.startsWith(prefix))
          .sort();
        const xml =
          '<?xml version="1.0" encoding="UTF-8"?><ListBucketResult>' +
          keys.map((k) => `<Contents><Key>${k.replace(/&/g, '&amp;')}</Key></Contents>`).join('') +
          '<IsTruncated>false</IsTruncated></ListBucketResult>';
        res.writeHead(200, { 'content-type': 'application/xml' });
        res.end(xml);
        return;
      }

      if (req.method === 'GET' && key) {
        const obj = store.get(`${bucket}/${key}`);
        if (!obj) {
          res.writeHead(404);
          res.end();
          return;
        }
        res.writeHead(200);
        res.end(obj);
        return;
      }

      if (req.method === 'PUT' && key) {
        store.set(`${bucket}/${key}`, body);
        res.writeHead(200);
        res.end();
        return;
      }

      res.writeHead(400);
      res.end();
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({
        port: server.address().port,
        put: (bucket, key, buffer) => store.set(`${bucket}/${key}`, buffer),
        get: (bucket, key) => store.get(`${bucket}/${key}`) || null,
        stop: () => server.close(),
      });
    });
  });
}

// ──────────────────────────────────────────────────────── server harness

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

/** Starts one scratch server instance wired to `fakeS3`, returns helpers. */
async function startServer(port, fakeS3, envOverrides) {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-check-model-cache-'));
  fs.mkdirSync(path.join(cacheDir, 'fake__fake-model-repo'), { recursive: true });
  fs.writeFileSync(path.join(cacheDir, 'fake__fake-model-repo', '.complete'), 'fake/fake-model-repo');
  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-check-state-'));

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
      TRANSCRIBER_MIN_AVAILABLE_MB: '1',
      TRANSCRIBER_LIVE_MIN_AVAILABLE_MB: '1',
      AATILIS_WHISPER_DIR: cacheDir,
      // S3 — fake-s3 above, loopback, no TLS; access/secret keys are never
      // checked (no SigV4 verification server-side), only that they are
      // non-empty so `readS3ConfigFromEnv` returns a config at all.
      TRANSCRIBER_S3_ENDPOINT: '127.0.0.1',
      TRANSCRIBER_S3_PORT: String(fakeS3.port),
      TRANSCRIBER_S3_USE_SSL: 'false',
      TRANSCRIBER_S3_ACCESS_KEY: 'fake-access-key',
      TRANSCRIBER_S3_SECRET_KEY: 'fake-secret-key',
      // Jobs — fast poll so the FIFO/queued/waiting_live assertions below
      // don't need generous sleeps to observe a state transition.
      TRANSCRIBER_JOBS_POLL_MS: '150',
      TRANSCRIBER_JOBS_MIN_AVAILABLE_MB: '1',
      TRANSCRIBER_JOBS_STATE_FILE: path.join(stateDir, 'jobs-state.json'),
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
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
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
    get: (p, opts) => raw('GET', p, undefined, opts),
    del: (p, opts) => raw('DELETE', p, undefined, opts),
    stop: () => {
      fs.rmSync(cacheDir, { recursive: true, force: true });
      fs.rmSync(stateDir, { recursive: true, force: true });
      if (!child.killed) child.kill('SIGKILL');
    },
  };
}

/** Polls `GET /jobs/:id` until `predicate(job)` is true or `timeoutMs` elapses. */
async function waitForJob(s, jobId, predicate, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const r = await s.get(`/jobs/${jobId}`);
    if (r.status === 200 && predicate(r.json)) return r.json;
    if (Date.now() > deadline) return r.json;
    await sleep(50);
  }
}

async function main() {
  const fakeS3 = await startFakeS3();
  const s = await startServer(14250, fakeS3);
  try {
    // ── auth ────────────────────────────────────────────────────────────
    {
      const r = await s.post('/jobs', JSON.stringify({ bucket: 'meetings', prefix: 'x/' }), { token: null });
      report('POST /jobs without auth -> 401', r.status === 401, JSON.stringify(r));
    }
    {
      const r = await s.post('/jobs', JSON.stringify({ bucket: 'meetings', prefix: 'x/' }), {
        token: 'wrong-token-that-is-also-at-least-32-chars-long',
      });
      report('POST /jobs with a wrong bearer token -> 401', r.status === 401, JSON.stringify(r));
    }
    {
      const r = await s.get('/jobs/some-id-that-does-not-matter-here', { token: null });
      report('GET /jobs/:id without auth -> 401', r.status === 401, JSON.stringify(r));
    }

    // ── happy path: two parts, real durations, contiguous offsets ───────
    let happyJobId;
    {
      const bucket = 'meetings';
      const prefix = 'scenario-happy/';
      // part-0000.w19 -> real duration 3*(19+1) = 60.000s (see fake-tool's
      // own docstring); part-0001.w9 -> real duration 3*(9+1) = 30.000s.
      // Deliberately different from each other and from the nominal 60s
      // fallback, so a correct offset can only come from the REAL decoded
      // duration jobs.js reads back from each part's own `مدت` field.
      fakeS3.put(bucket, `${prefix}part-0000.w19`, Buffer.from('fake-audio-part-0'));
      fakeS3.put(bucket, `${prefix}part-0001.w9`, Buffer.from('fake-audio-part-1'));

      const created = await s.post('/jobs', JSON.stringify({ bucket, prefix, model: 'fake-model' }));
      happyJobId = created.json?.jobId;
      report(
        'POST /jobs {bucket,prefix} -> 202 {jobId}',
        created.status === 202 && typeof happyJobId === 'string' && happyJobId.length > 0,
        JSON.stringify(created),
      );

      const job = await waitForJob(s, happyJobId, (j) => j.state === 'done' || j.state === 'failed');
      report('GET /jobs/:id reaches done', job.state === 'done', JSON.stringify(job));

      const expectedKeys = { json: `${prefix}transcript.json`, md: `${prefix}transcript.md`, srt: `${prefix}transcript.srt` };
      report(
        'done job reports the three output keys under the same prefix',
        job.outputKeys && job.outputKeys.json === expectedKeys.json && job.outputKeys.md === expectedKeys.md && job.outputKeys.srt === expectedKeys.srt,
        JSON.stringify(job),
      );

      const jsonBuf = fakeS3.get(bucket, expectedKeys.json);
      const mdBuf = fakeS3.get(bucket, expectedKeys.md);
      const srtBuf = fakeS3.get(bucket, expectedKeys.srt);
      report('transcript.json/.md/.srt were actually PUT into the fake S3 bucket', Boolean(jsonBuf) && Boolean(mdBuf) && Boolean(srtBuf), JSON.stringify({ jsonBuf: Boolean(jsonBuf), mdBuf: Boolean(mdBuf), srtBuf: Boolean(srtBuf) }));

      const transcript = JSON.parse(jsonBuf.toString('utf8'));
      report('transcript.json has one segment per part, in order', Array.isArray(transcript.segments) && transcript.segments.length === 2, JSON.stringify(transcript));
      const seg0 = transcript.segments[0];
      const seg1 = transcript.segments[1];
      report(
        'first segment (part-0000.w19) keeps its own real-duration timing (500..59500ms)',
        seg0 && seg0.startMs === 500 && seg0.endMs === 59500 && seg0.text === 'قطعهٔ شمارهٔ 19',
        JSON.stringify(seg0),
      );
      report(
        'second segment (part-0001.w9) is offset by part-0000\'s REAL 60000ms duration, not a nominal 60s coincidence (starts at 60500ms)',
        seg1 && seg1.startMs === 60500 && seg1.endMs === 89500 && seg1.text === 'قطعهٔ شمارهٔ 9',
        JSON.stringify(seg1),
      );
      report('transcript.json\'s total durationMs is the real sum of both parts (60000+30000)', transcript.durationMs === 90000, JSON.stringify(transcript));
    }

    // ── a second job created while the first is still running -> queued ─
    {
      const bucket = 'meetings';
      fakeS3.put(bucket, 'scenario-queue-1/part-0000.medium', Buffer.from('a'));
      fakeS3.put(bucket, 'scenario-queue-2/part-0000.medium', Buffer.from('b'));

      const job1 = await s.post('/jobs', JSON.stringify({ bucket, prefix: 'scenario-queue-1/', model: 'fake-model' }));
      const id1 = job1.json?.jobId;
      await waitForJob(s, id1, (j) => j.state === 'running', 3000);

      const job2 = await s.post('/jobs', JSON.stringify({ bucket, prefix: 'scenario-queue-2/', model: 'fake-model' }));
      const id2 = job2.json?.jobId;
      const job2RightAway = await s.get(`/jobs/${id2}`);
      report('a second job created while the first is running -> queued', job2RightAway.json?.state === 'queued', JSON.stringify(job2RightAway));

      const done1 = await waitForJob(s, id1, (j) => j.state === 'done' || j.state === 'failed');
      report('first job finishes normally (one worker at a time)', done1.state === 'done', JSON.stringify(done1));
      const job2JustAfter = await s.get(`/jobs/${id2}`);
      report('second job had not finished yet when the first one just did (serialized, not parallel)', job2JustAfter.json?.state !== 'done', JSON.stringify(job2JustAfter));

      const done2 = await waitForJob(s, id2, (j) => j.state === 'done' || j.state === 'failed');
      report('queued job eventually runs and finishes too', done2.state === 'done', JSON.stringify(done2));
    }

    // ── an open live session holds a job in waiting_live ─────────────────
    {
      const liveCreated = await s.post('/live', JSON.stringify({ model: 'fake-model' }));
      const sessionId = liveCreated.json?.sessionId;
      report('a live session can be opened for the waiting_live scenario', liveCreated.status === 200 && typeof sessionId === 'string', JSON.stringify(liveCreated));

      const bucket = 'meetings';
      const prefix = 'scenario-live-wait/';
      fakeS3.put(bucket, `${prefix}part-0000.medium`, Buffer.from('c'));
      const created = await s.post('/jobs', JSON.stringify({ bucket, prefix, model: 'fake-model' }));
      const jobId = created.json?.jobId;

      const waiting = await waitForJob(s, jobId, (j) => j.state === 'waiting_live', 3000);
      report('a job created while a live session is open -> waiting_live', waiting.state === 'waiting_live', JSON.stringify(waiting));
      await sleep(400); // two poll ticks — still waiting, not a one-tick fluke
      const stillWaiting = await s.get(`/jobs/${jobId}`);
      report('it stays waiting_live for as long as the live session is open', stillWaiting.json?.state === 'waiting_live', JSON.stringify(stillWaiting));

      await s.del(`/live/${sessionId}`);
      const finished = await waitForJob(s, jobId, (j) => j.state === 'done' || j.state === 'failed');
      report('once the live session closes, the waiting job runs and finishes', finished.state === 'done', JSON.stringify(finished));
    }
  } finally {
    s.stop();
    fakeS3.stop();
  }

  const leftover = fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('transcriber-'));
  report('no leftover /tmp/transcriber-* directories after the whole suite', leftover.length === 0, JSON.stringify(leftover));

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
