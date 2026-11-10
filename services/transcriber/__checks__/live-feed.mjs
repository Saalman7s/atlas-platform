#!/usr/bin/env node
/**
 * services/transcriber/__checks__/live-feed.mjs — card 1's measurement
 * driver. NOT part of the regular check suite (no fake worker here, no
 * assertions) — this talks to a REAL running instance (scratch, port 4037
 * per the card) with a REAL model and feeds it a REAL WAV file, 10s PCM
 * chunk at a time, exactly like the browser's AudioWorklet will.
 *
 * Usage:
 *   node __checks__/live-feed.mjs --wav <path> --model fa-turbo \
 *     [--threads 4] [--base-url http://127.0.0.1:4037] [--token ...] \
 *     [--chunk-ms 10000] [--sample-interval-ms 500]
 *
 * TRANSCRIBER_TOKEN env var is used if --token is omitted (same name the
 * server itself reads, so one `export` covers both).
 *
 * Prints one line per chunk (processingMs, lagMs, gap, segment count/text)
 * and a final summary: load time, peak RSS (sampled via /health's own
 * `live.pid` + /proc/<pid>/status VmHWM while chunks are in flight —
 * VmHWM is the kernel's own running high-water mark, so this is not
 * dependent on sampling catching the exact peak instant), median/p90
 * processing time, repetition-loop/boundary-duplication note left for a
 * human to fill in from the printed text.
 */
import { readFileSync, readSync, openSync, closeSync, statSync } from 'node:fs';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        out[key] = true;
      } else {
        out[key] = next;
        i++;
      }
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const WAV_PATH = args.wav;
const MODEL = args.model || 'fa-turbo';
const THREADS = Number(args.threads) || 4;
const BASE_URL = args['base-url'] || 'http://127.0.0.1:4037';
const TOKEN = args.token || process.env.TRANSCRIBER_TOKEN;
const CHUNK_MS = Number(args['chunk-ms']) || 10000;
const SAMPLE_INTERVAL_MS = Number(args['sample-interval-ms']) || 500;

if (!WAV_PATH) {
  console.error('usage: live-feed.mjs --wav <path> [--model fa-turbo] [--threads 4] [--base-url http://127.0.0.1:4037] [--token ...]');
  process.exit(1);
}
if (!TOKEN) {
  console.error('TRANSCRIBER_TOKEN is not set (env or --token)');
  process.exit(1);
}

function authed(path, init = {}) {
  return fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { ...(init.headers || {}), authorization: `Bearer ${TOKEN}` },
  });
}

/** Minimal canonical-WAV reader: 44-byte header, PCM s16le mono. Good
 * enough for the fixture this card names — not a general WAV parser. */
function readPcmSamples(wavPath) {
  const buf = readFileSync(wavPath);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`${wavPath} is not a RIFF/WAVE file`);
  }
  // Walk chunks instead of assuming the fixed 44-byte header, in case this
  // WAV carries extra chunks (e.g. a LIST/INFO block) before `data`.
  let offset = 12;
  let dataOffset = null;
  let dataSize = null;
  let sampleRate = null;
  let channels = null;
  let bitsPerSample = null;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      channels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      bitsPerSample = buf.readUInt16LE(offset + 22);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = size;
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (dataOffset === null) throw new Error(`${wavPath}: no data chunk found`);
  if (bitsPerSample !== 16 || channels !== 1) {
    throw new Error(`${wavPath}: expected s16le mono, got ${bitsPerSample}-bit ${channels}ch`);
  }
  return { buf, dataOffset, dataSize, sampleRate };
}

function percentile(sorted, p) {
  if (sorted.length === 0) return null;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function samplePeakRssMb(pid) {
  try {
    const text = readFileSync(`/proc/${pid}/status`, 'utf8');
    const m = text.match(/^VmHWM:\s+(\d+)\s*kB/m);
    return m ? Math.round(Number(m[1]) / 1024) : null;
  } catch {
    return null; // process gone, or /proc not readable — caller tolerates null
  }
}

async function main() {
  const { buf, dataOffset, dataSize, sampleRate } = readPcmSamples(WAV_PATH);
  if (sampleRate !== 16000) {
    console.error(`WARNING: ${WAV_PATH} is ${sampleRate}Hz, not 16000Hz — the card's protocol assumes 16kHz. Results will not be meaningful.`);
  }
  const bytesPerChunk = Math.round((CHUNK_MS / 1000) * sampleRate) * 2; // s16le
  const totalChunks = Math.ceil(dataSize / bytesPerChunk);
  console.log(`[live-feed] ${WAV_PATH}: ${(dataSize / 2 / sampleRate).toFixed(1)}s audio, ${totalChunks} chunks of ${CHUNK_MS}ms, model=${MODEL} threads=${THREADS}`);

  const t0 = Date.now();
  const createRes = await authed('/live', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, threads: THREADS }),
  });
  const loadMs = Date.now() - t0;
  const createJson = await createRes.json();
  if (createRes.status !== 200) {
    console.error(`[live-feed] POST /live failed: ${createRes.status} ${JSON.stringify(createJson)}`);
    process.exit(1);
  }
  const sessionId = createJson.sessionId;
  console.log(`[live-feed] session ${sessionId} ready in ${loadMs}ms`);

  // Find the worker pid via /health for RSS sampling.
  const healthRes = await authed('/health');
  const healthJson = await healthRes.json();
  const pid = healthJson?.live?.pid;
  console.log(`[live-feed] worker pid=${pid ?? 'unknown (RSS sampling disabled)'}`);

  let peakRssMb = null;
  let sampling = true;
  const sampler = pid
    ? (async () => {
        while (sampling) {
          const mb = await samplePeakRssMb(pid);
          if (mb !== null) peakRssMb = Math.max(peakRssMb ?? 0, mb);
          await new Promise((r) => setTimeout(r, SAMPLE_INTERVAL_MS));
        }
      })()
    : Promise.resolve();

  const processingMsList = [];
  let repetitionNote = [];
  let gapCount = 0;
  let maxLagMs = 0;

  for (let i = 0; i < totalChunks; i++) {
    const start = dataOffset + i * bytesPerChunk;
    const end = Math.min(dataOffset + dataSize, start + bytesPerChunk);
    const pcm = buf.subarray(start, end);
    const t = Date.now();
    const res = await authed(`/live/${sessionId}/chunk?seq=${i}`, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: pcm,
    });
    const roundTripMs = Date.now() - t;
    const json = await res.json().catch(() => null);
    if (res.status !== 200) {
      console.error(`[live-feed] chunk seq=${i} -> ${res.status} ${JSON.stringify(json)}`);
      continue;
    }
    processingMsList.push(json.processingMs);
    maxLagMs = Math.max(maxLagMs, json.lagMs);
    if (json.gap) gapCount++;
    const texts = (json.segments || []).map((s) => `[${s.startMs}-${s.endMs}] ${s.text}`).join(' | ');
    console.log(
      `[live-feed] seq=${i} processingMs=${json.processingMs} roundTripMs=${roundTripMs} lagMs=${json.lagMs} gap=${json.gap} segs=${(json.segments || []).length}  ${texts}`,
    );
    if (texts) repetitionNote.push(texts);
  }

  sampling = false;
  await sampler;

  await authed(`/live/${sessionId}`, { method: 'DELETE' });

  const sorted = [...processingMsList].sort((a, b) => a - b);
  const median = percentile(sorted, 50);
  const p90 = percentile(sorted, 90);

  console.log('\n=== SUMMARY ===');
  console.log(`model=${MODEL} threads=${THREADS}`);
  console.log(`loadMs=${loadMs}`);
  console.log(`peakRssMb=${peakRssMb}`);
  console.log(`chunks=${processingMsList.length}/${totalChunks} gapCount=${gapCount} maxLagMs=${maxLagMs}`);
  console.log(`processingMs median=${median} p90=${p90} min=${sorted[0]} max=${sorted[sorted.length - 1]}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
