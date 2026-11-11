#!/usr/bin/env node
'use strict';

/**
 * services/transcriber/jobs.js — card 6's second-pass batch queue
 * (`POST/GET /jobs`). One job at a time, FIFO by `createdAt`, state
 * machine: `queued -> (waiting_live | waiting_memory)* -> running ->
 * done|failed`. A job downloads every audio object under its own
 * `bucket`/`prefix` from MinIO (via `s3-client.js`), runs the UNCHANGED
 * `transcribe.py` CLI on each one in order (same spawn shape as
 * `server.js`'s own `runJob`: nice 10, `ionice -c3` when the binary
 * exists, `oom_score_adj=1000`), offsets each part's segment timestamps by
 * the REAL cumulative duration of the parts before it (not a nominal 60s —
 * a part's own `مدت` front-matter field, read the same way `runJob`
 * already does via `parseMdFrontMatter`/`durationFieldToMs`, which this
 * module receives from `server.js` as a dependency rather than
 * re-implementing), and writes `transcript.{json,md,srt}` back under the
 * same prefix.
 *
 * Jobs live in a `Map` plus a small JSON snapshot file
 * (`TRANSCRIBER_JOBS_STATE_FILE`, default `.runtime/jobs-state.json`,
 * written on every state change) — card's own words: "so a restart
 * reports failed rather than forgetting". On load, every job not already
 * `done`/`failed` becomes `failed` (`error: 'service_restarted'`): this
 * service has no way to resume a job whose temp files and in-flight
 * python child died with the old process.
 */

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');

const { listObjects, getObject, putObject } = require('./s3-client');

const ACTIVE_STATES = new Set(['queued', 'waiting_memory', 'waiting_live']);
const PART_KEY_RE = /part-(\d+)\.[a-zA-Z0-9]+$/;
const TRANSCRIPT_OUTPUT_RE = /\/transcript\.(json|md|srt)$/;
/** Fallback only — used for a part whose own `مدت` front-matter is
 * unparseable (should not happen with a real transcribe.py run; the
 * acceptance test proves the REAL per-part duration is what offsets use,
 * not this). §۲.۲'s nominal archive-part length. */
const NOMINAL_PART_MS = 60_000;

function pad(n, width) {
  return String(n).padStart(width, '0');
}

function msToSrtTime(msIn) {
  let ms = Math.max(0, Math.round(msIn));
  const h = Math.floor(ms / 3600000);
  ms -= h * 3600000;
  const m = Math.floor(ms / 60000);
  ms -= m * 60000;
  const s = Math.floor(ms / 1000);
  ms -= s * 1000;
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)},${pad(ms, 3)}`;
}

function msToClock(msIn) {
  const totalSeconds = Math.floor(Math.max(0, msIn) / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return h > 0 ? `${h}:${pad(m, 2)}:${pad(s, 2)}` : `${pad(m, 2)}:${pad(s, 2)}`;
}

function buildSrt(segments) {
  return segments.map((seg, i) => `${i + 1}\n${msToSrtTime(seg.startMs)} --> ${msToSrtTime(seg.endMs)}\n${seg.text}\n`).join('\n');
}

function buildMd(segments, model, durationMs, partCount) {
  const lines = [
    '---',
    `مدل: ${model}`,
    `مدت: ${msToClock(durationMs)}`,
    `تعداد-قطعه: ${partCount}`,
    '---',
    '',
    '# transcript',
    '',
  ];
  for (const seg of segments) lines.push(`**[${msToClock(seg.startMs)}]** ${seg.text}`, '');
  return lines.join('\n');
}

/**
 * `createJobsManager(deps)` — `deps` carries everything this module needs
 * from `server.js` so it never duplicates that module's own config
 * parsing, model probe, memory gate, or srt/md parsers:
 *
 *   pythonPath, toolDir, transcribePy       — spawn target, same as runJob
 *   ioniceAvailable                          — probed once at startup
 *   allowedModels (Set), defaultModel
 *   isLiveOpen(): boolean                    — true ⇒ waiting_live
 *   memAvailableMb(): number|null            — same gate function runJob uses
 *   minAvailableMb, maxWaitMs, pollMs
 *   stateFilePath
 *   getS3Config(): S3Config|null             — null ⇒ jobs_not_configured
 *   parseSrt(content): Segment[]
 *   parseMdFrontMatter(content): object
 *   durationFieldToMs(value): number|null
 */
function createJobsManager(deps) {
  const jobs = new Map();
  let runningJobId = null;
  let timer = null;

  function persist() {
    try {
      fs.mkdirSync(path.dirname(deps.stateFilePath), { recursive: true });
      const snapshot = JSON.stringify(Array.from(jobs.values()));
      fs.writeFileSync(deps.stateFilePath, snapshot);
    } catch (err) {
      console.error(`[transcriber] jobs: failed to persist state file: ${err.message}`);
    }
  }

  function load() {
    try {
      if (!fs.existsSync(deps.stateFilePath)) return;
      const raw = JSON.parse(fs.readFileSync(deps.stateFilePath, 'utf8'));
      if (!Array.isArray(raw)) return;
      for (const job of raw) {
        if (!job || typeof job.id !== 'string') continue;
        if (!job.state || (job.state !== 'done' && job.state !== 'failed')) {
          job.state = 'failed';
          job.error = 'service_restarted';
          job.updatedAt = Date.now();
        }
        jobs.set(job.id, job);
      }
      console.log(`[transcriber] jobs: loaded ${jobs.size} job(s) from ${deps.stateFilePath}`);
    } catch (err) {
      console.error(`[transcriber] jobs: failed to load state file ${deps.stateFilePath}: ${err.message}`);
    }
  }

  function setState(job, state, extra) {
    job.state = state;
    job.updatedAt = Date.now();
    if (extra) Object.assign(job, extra);
    persist();
  }

  /** Returns 'waiting' normally, or 'gave_up' once `maxWaitMs` has elapsed
   * since this job FIRST started waiting on this particular gate — card:
   * "retry, give up after 6h". `waitStartedAt` resets to null the moment a
   * job clears both gates (see `tick`), so a job that alternates between
   * waiting_live and waiting_memory does not reset its own clock on every
   * flip — the 6h is wall time spent not-running, period. */
  function markWaiting(job, state, now) {
    if (!job.waitStartedAt) job.waitStartedAt = now;
    if (now - job.waitStartedAt > deps.maxWaitMs) {
      setState(job, 'failed', {
        error: state === 'waiting_live' ? 'gave up: live session stayed open past the 6h wait limit' : 'gave up: insufficient memory past the 6h wait limit',
      });
      return 'gave_up';
    }
    setState(job, state);
    return 'waiting';
  }

  function tick() {
    if (runningJobId) return;
    const now = Date.now();
    const pending = Array.from(jobs.values())
      .filter((j) => ACTIVE_STATES.has(j.state))
      .sort((a, b) => a.createdAt - b.createdAt);
    let dispatched = false;
    for (const job of pending) {
      if (dispatched) {
        // Something ahead of it in FIFO order just started running (or is
        // about to) — this job is not blocked by live/memory, it is
        // blocked by "only one worker" — card's own `queued` case.
        if (job.state !== 'queued') setState(job, 'queued');
        continue;
      }
      if (deps.isLiveOpen()) {
        markWaiting(job, 'waiting_live', now);
        continue;
      }
      const availableMb = deps.memAvailableMb();
      if (availableMb !== null && availableMb < deps.minAvailableMb) {
        markWaiting(job, 'waiting_memory', now);
        continue;
      }
      job.waitStartedAt = null;
      runningJobId = job.id;
      dispatched = true;
      setState(job, 'running');
      runJobAsync(job)
        .catch((err) => console.error(`[transcriber] jobs: unexpected error running job ${job.id}: ${err.stack || err.message}`))
        .finally(() => {
          runningJobId = null;
        });
    }
  }

  /** One part's transcription — same spawn shape as `server.js`'s
   * `runJob`: nice 10 via `os.setPriority` post-spawn, `oom_score_adj =
   * 1000`, and — this card's own addition over card 19's clip endpoint —
   * wrapped in `ionice -c3` when that binary exists on the host.
   * `ionice`/`nice`-style wrappers `execve()` the target in place rather
   * than forking, so `child.pid` after spawn is still the python
   * process's own pid — the priority/OOM calls below apply to the right
   * process either way. */
  function spawnTranscribePart(inputPath, outDir, model) {
    return new Promise((resolve, reject) => {
      const args = [deps.transcribePy, inputPath, '-o', outDir, '-m', model, '--device', 'cpu', '-f'];
      const command = deps.ioniceAvailable ? 'ionice' : deps.pythonPath;
      const commandArgs = deps.ioniceAvailable ? ['-c3', deps.pythonPath, ...args] : args;
      const child = spawn(command, commandArgs, { cwd: deps.toolDir, stdio: ['ignore', 'pipe', 'pipe'], env: process.env });
      try {
        os.setPriority(child.pid, 10);
      } catch (err) {
        console.error(`[transcriber] jobs: setPriority(10) failed for pid ${child.pid}: ${err.message}`);
      }
      try {
        fs.writeFileSync(`/proc/${child.pid}/oom_score_adj`, '1000');
      } catch (err) {
        console.error(`[transcriber] jobs: oom_score_adj=1000 failed for pid ${child.pid}: ${err.message}`);
      }
      let stderrBuf = '';
      child.stderr.on('data', (c) => {
        if (stderrBuf.length < 4000) stderrBuf += c.toString('utf8');
      });
      child.on('error', (err) => reject(err));
      child.on('close', (code) => resolve({ code, stderrBuf }));
    });
  }

  async function transcribeOnePart(key, buffer, model) {
    const ext = (key.match(/\.([a-zA-Z0-9]+)$/) || [null, 'bin'])[1];
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'transcriber-job-'));
    try {
      const inputPath = path.join(tmpDir, `part.${ext}`);
      fs.writeFileSync(inputPath, buffer);
      const { code, stderrBuf } = await spawnTranscribePart(inputPath, tmpDir, model);
      const base = path.join(tmpDir, 'part');
      const srtPath = `${base}.srt`;
      const mdPath = `${base}.md`;
      if (!fs.existsSync(srtPath) || !fs.existsSync(mdPath)) {
        throw Object.assign(new Error(`decode_failed for ${key} (exit=${code}): ${stderrBuf.slice(0, 500)}`), { code: 'decode_failed' });
      }
      const segments = deps.parseSrt(fs.readFileSync(srtPath, 'utf8'));
      const frontMatter = deps.parseMdFrontMatter(fs.readFileSync(mdPath, 'utf8'));
      const durationMs = deps.durationFieldToMs(frontMatter['مدت']);
      return { segments, model: frontMatter['مدل'] || model, durationMs: durationMs ?? NOMINAL_PART_MS };
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  async function runJobAsync(job) {
    const s3Config = deps.getS3Config();
    if (!s3Config) {
      setState(job, 'failed', { error: 'jobs_not_configured: TRANSCRIBER_S3_* env is not set' });
      return;
    }

    let allKeys;
    try {
      allKeys = await listObjects(s3Config, job.bucket, job.prefix);
    } catch (err) {
      setState(job, 'failed', { error: `list failed: ${err.message}` });
      return;
    }

    const candidates = allKeys.filter((k) => !TRANSCRIPT_OUTPUT_RE.test(k));
    const partKeys = candidates.filter((k) => PART_KEY_RE.test(k)).sort((a, b) => Number(a.match(PART_KEY_RE)[1]) - Number(b.match(PART_KEY_RE)[1]));
    // No `part-NNNN.*` keys ⇒ this is the single-uploaded-file case (card:
    // "or a single uploaded file"). Any OTHER non-part, non-output key
    // under the prefix is treated as that one file, in listing order
    // (there should only ever be one).
    const inputKeys = partKeys.length > 0 ? partKeys : candidates;

    if (inputKeys.length === 0) {
      setState(job, 'failed', { error: `no audio objects found under ${job.bucket}/${job.prefix}` });
      return;
    }

    let cumulativeMs = 0;
    const allSegments = [];
    let lastModel = job.model;
    for (let i = 0; i < inputKeys.length; i += 1) {
      job.progress = { part: i + 1, totalParts: inputKeys.length };
      setState(job, 'running');

      const key = inputKeys[i];
      let buffer;
      try {
        buffer = await getObject(s3Config, job.bucket, key);
      } catch (err) {
        setState(job, 'failed', { error: `download failed for ${key}: ${err.message}` });
        return;
      }
      if (!buffer) {
        setState(job, 'failed', { error: `object disappeared mid-job: ${key}` });
        return;
      }

      let partResult;
      try {
        partResult = await transcribeOnePart(key, buffer, job.model);
      } catch (err) {
        setState(job, 'failed', { error: err.message });
        return;
      }

      for (const seg of partResult.segments) {
        allSegments.push({ startMs: seg.startMs + cumulativeMs, endMs: seg.endMs + cumulativeMs, text: seg.text });
      }
      cumulativeMs += partResult.durationMs;
      lastModel = partResult.model;
    }

    const transcript = { segments: allSegments, model: lastModel, durationMs: cumulativeMs };
    const jsonKey = `${job.prefix}transcript.json`;
    const mdKey = `${job.prefix}transcript.md`;
    const srtKey = `${job.prefix}transcript.srt`;
    try {
      await putObject(s3Config, job.bucket, jsonKey, Buffer.from(JSON.stringify(transcript)), 'application/json');
      await putObject(s3Config, job.bucket, srtKey, Buffer.from(buildSrt(allSegments)), 'text/plain; charset=utf-8');
      await putObject(s3Config, job.bucket, mdKey, Buffer.from(buildMd(allSegments, lastModel, cumulativeMs, inputKeys.length)), 'text/markdown; charset=utf-8');
    } catch (err) {
      setState(job, 'failed', { error: `upload of transcript outputs failed: ${err.message}` });
      return;
    }

    setState(job, 'done', { progress: { part: inputKeys.length, totalParts: inputKeys.length }, outputKeys: { json: jsonKey, md: mdKey, srt: srtKey } });
  }

  function createJob({ bucket, prefix, model }) {
    if (typeof bucket !== 'string' || !bucket.trim()) return { ok: false, error: 'bad_request', message: 'bucket الزامی است.' };
    if (typeof prefix !== 'string' || !prefix.trim()) return { ok: false, error: 'bad_request', message: 'prefix الزامی است.' };
    const requestedModel = typeof model === 'string' && model.trim() ? model.trim() : deps.defaultModel;
    if (!deps.allowedModels.has(requestedModel)) {
      return { ok: false, error: 'model_unavailable', message: `مدل «${requestedModel}» آماده نیست.` };
    }
    const id = crypto.randomUUID();
    const now = Date.now();
    const job = {
      id,
      bucket: bucket.trim(),
      prefix: prefix.trim(),
      model: requestedModel,
      state: 'queued',
      progress: null,
      outputKeys: null,
      error: null,
      createdAt: now,
      updatedAt: now,
      waitStartedAt: null,
    };
    jobs.set(id, job);
    persist();
    return { ok: true, job };
  }

  function getJob(id) {
    return jobs.get(id) || null;
  }

  load();
  timer = setInterval(tick, deps.pollMs);
  // Run once immediately too — otherwise a job created right before the
  // process would wait for the FIRST poll tick for no reason.
  setImmediate(tick);

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return { createJob, getJob, stop, __testing: { jobs, tick } };
}

module.exports = { createJobsManager };
