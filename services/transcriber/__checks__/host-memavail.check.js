#!/usr/bin/env node
'use strict';

/**
 * services/transcriber/__checks__/host-memavail.check.js
 *
 * Acceptance test for the host-memavail guard (server.js memAvailableMb).
 * No new dependencies — plain Node.js, no test framework.
 *
 * Cases:
 *   1. fresh file with a small value  → 503 insufficient_memory
 *   2. fresh file with a large value  → 200 (passes guard)
 *   3. stale file (mtime >60s ago)    → falls back to CT MemAvailable
 *      (CT has plenty because TRANSCRIBER_MIN_AVAILABLE_MB=1 in all runs)
 *
 * The server is started once per case with TRANSCRIBER_HOST_MEMAVAIL_FILE
 * pointing at a temp file we control.
 */

const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');

const DIR = path.resolve(__dirname, '..');
const FAKE_TOOL_DIR = path.join(__dirname, 'fake-tool');
// Use ports well away from the main suite (14136) and the live service (4036).
const BASE_PORT = 14230;
const TOKEN = 'host-memavail-check-token-at-least-32-chars';

let pass = 0;
let fail = 0;

function report(label, ok, detail) {
  if (ok) {
    pass++;
    console.log(`PASS — ${label}`);
  } else {
    fail++;
    console.log(`FAIL — ${label}${detail ? `: ${detail}` : ''}`);
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function waitForListening(child, port, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const deadline = setTimeout(
      () => reject(new Error(`server on port ${port} did not start within ${timeoutMs}ms`)),
      timeoutMs,
    );
    child.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('listening')) {
        clearTimeout(deadline);
        resolve();
      }
    });
    child.on('exit', (code) => {
      clearTimeout(deadline);
      reject(new Error(`server exited early (code ${code})`));
    });
  });
}

async function runCase({ port, hostMemKb, makeStale, label, expectStatus }) {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-hmcheck-'));
  fs.mkdirSync(path.join(cacheDir, 'fake__fake-model-repo'), { recursive: true });
  fs.writeFileSync(path.join(cacheDir, 'fake__fake-model-repo', '.complete'), 'fake/fake-model-repo');

  // Write the host-memavail file (kB value as a single line).
  const memFile = path.join(cacheDir, 'host-memavail');
  fs.writeFileSync(memFile, String(hostMemKb) + '\n');

  if (makeStale) {
    // Back-date mtime to 90 seconds ago so the server considers it stale.
    const staleTime = new Date(Date.now() - 90_000);
    fs.utimesSync(memFile, staleTime, staleTime);
  }

  const child = spawn(process.execPath, [path.join(DIR, 'server.js')], {
    cwd: DIR,
    env: {
      ...process.env,
      TRANSCRIBER_TOKEN: TOKEN,
      TRANSCRIBER_PYTHON: '/usr/bin/python3',
      TRANSCRIBER_TOOL_DIR: FAKE_TOOL_DIR,
      TRANSCRIBER_HOST: '127.0.0.1',
      TRANSCRIBER_PORT: String(port),
      TRANSCRIBER_MODELS: 'fake-model',
      TRANSCRIBER_MAX_WAITING: '1',
      // Set a very low CT-side threshold so CT memory alone would pass, but
      // a low host value would block (case 1) — and stale → CT-only passes (case 3).
      TRANSCRIBER_MIN_AVAILABLE_MB: '1',
      TRANSCRIBER_TIMEOUT_MS: '3000',
      TRANSCRIBER_MAX_BYTES: '2000000',
      AATILIS_WHISPER_DIR: cacheDir,
      TRANSCRIBER_HOST_MEMAVAIL_FILE: memFile,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stderr.on('data', (chunk) => process.stderr.write(`[${label}] ${chunk}`));

  const cleanup = () => {
    if (!child.killed) child.kill('SIGKILL');
    fs.rmSync(cacheDir, { recursive: true, force: true });
  };

  try {
    await waitForListening(child, port);

    const fakeBody = Buffer.alloc(100, 0);
    const res = await fetch(`http://127.0.0.1:${port}/transcribe?model=fake-model&ext=ok`, {
      method: 'POST',
      headers: { authorization: `Bearer ${TOKEN}` },
      body: fakeBody,
    });

    let json = null;
    try { json = await res.json(); } catch { /* ignore */ }

    const ok = res.status === expectStatus;
    report(label, ok, `status=${res.status} expected=${expectStatus} body=${JSON.stringify(json)}`);
  } finally {
    cleanup();
  }
}

async function main() {
  // Case 1: fresh file, host has only 0.5 GB free → should block (503).
  // TRANSCRIBER_MIN_AVAILABLE_MB=1 means CT alone passes; host value = 512 MB
  // which is > 1 MB so it won't actually block on its own — we need the host
  // value to be BELOW the threshold. Use 0 kB to guarantee it.
  await runCase({
    port: BASE_PORT,
    hostMemKb: 0, // 0 MB — well under any sane threshold
    makeStale: false,
    label: 'fresh host-memavail with 0 kB → 503 insufficient_memory',
    expectStatus: 503,
  });

  // Wait between server starts to avoid port-reuse races.
  await sleep(300);

  // Case 2: fresh file, host has 32 GB free → passes guard.
  await runCase({
    port: BASE_PORT + 1,
    hostMemKb: 32 * 1024 * 1024, // 32 GB in kB
    makeStale: false,
    label: 'fresh host-memavail with 32 GB → 200 (passes guard)',
    expectStatus: 200,
  });

  await sleep(300);

  // Case 3: stale file (>60s) → server ignores it and uses CT-only.
  // CT-only with TRANSCRIBER_MIN_AVAILABLE_MB=1 always passes on a running system.
  await runCase({
    port: BASE_PORT + 2,
    hostMemKb: 0, // would block if fresh — but it's stale, so ignored
    makeStale: true,
    label: 'stale host-memavail → CT-only fallback → 200',
    expectStatus: 200,
  });

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
