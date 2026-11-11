# transcriber

Card 19 (`docs/smart-org/tasks/chat/PACK.md`) — a localhost-only wrapper
around the unchanged `aatilis_ops/tools/transcribe` CLI (faster-whisper /
CTranslate2). The smart-org panel (`svc-smart-org`, uid 999) cannot read
`/home/saeed`, where the Python environment and the model weights live, so
this runs as `saeed` and the panel talks to it over loopback HTTP with a
shared bearer token — same shape as `services/session-console` (4033) and
`services/claude-runner` (4030-4032).

One spawn of the CLI per request, no resident model: faster-whisper's peak
RSS (1.8-3+ GB depending on model) is too large to hold in RAM between
requests on this shared, swap-less LXC. Concurrency is 1 run + up to
`TRANSCRIBER_MAX_WAITING` FIFO waiters, with a free-memory gate checked
immediately before every spawn (not just at startup).

## Env

| var | required | default | meaning |
|---|---|---|---|
| `TRANSCRIBER_TOKEN` | yes | — | shared bearer secret, ≥32 chars, same rule as `NEXTAUTH_SECRET` |
| `TRANSCRIBER_HOST` | no | `127.0.0.1` | loopback only (`127.0.0.1`/`localhost`/`::1`) — refuses to start otherwise |
| `TRANSCRIBER_PORT` | no | `4036` | |
| `TRANSCRIBER_PYTHON` | yes | — | the interpreter that actually has faster-whisper. Measured on dev: `/usr/bin/python3`'s own user site-packages (`~/.local/lib/python3.12/site-packages`) — **not** `~/.venvs/aatilis-tools`, which only has cv2/numpy/PIL |
| `TRANSCRIBER_TOOL_DIR` | yes | — | path to `aatilis_ops/tools/transcribe` (must contain `transcribe.py` + `hf_fetch.py`) |
| `TRANSCRIBER_MODELS` | no | `fa-turbo,fa-large` | comma list; intersected at startup with models whose `.complete` marker exists |
| `TRANSCRIBER_DEFAULT_MODEL` | no | `fa-turbo` | used when a request omits `?model=` |
| `TRANSCRIBER_MAX_WAITING` | no | `2` | FIFO queue depth beyond the one in-flight run |
| `TRANSCRIBER_MIN_AVAILABLE_MB` | no | `2560` | see "Measured" below |
| `TRANSCRIBER_TIMEOUT_MS` | no | `150000` | see "Measured" below |
| `TRANSCRIBER_MAX_BYTES` | no | `10485760` | independent ceiling on this service's own input |
| `TRANSCRIBER_HOST_MEMAVAIL_FILE` | no | `/run/host-memavail` | path the host timer writes into the CT (see below); override for tests |

## API

`POST /transcribe[?model=<name>][&ext=<ext>]`, `Authorization: Bearer
$TRANSCRIBER_TOKEN`, raw audio bytes as the body. `ext` (letters/digits
only) picks the temp filename's extension — the caller (the panel) already
knows the real container from its own magic-byte sniff; this service does
not re-sniff.

Responses:
- `200 { text, model, durationMs, processingMs, segments: [{startMs,endMs,text}] }`
- `401` — bad/missing bearer token
- `404` — wrong method/path
- `413 { error: "payload_too_large" }` — body over `TRANSCRIBER_MAX_BYTES`
- `422 { error: "decode_failed" }` — the CLI exited but wrote no `.srt`/`.md` (it catches per-file errors and always exits 0 — **success is judged by the output files existing, never the exit code**)
- `429 { error: "busy" }` — one run already in flight and the FIFO queue is already at `TRANSCRIBER_MAX_WAITING`
- `503 { error: "model_unavailable" }` — the requested model isn't in the ready set (not configured, or its weights aren't fully downloaded — this service NEVER downloads inside a request)
- `503 { error: "insufficient_memory" }` — `MemAvailable` under `TRANSCRIBER_MIN_AVAILABLE_MB` right now
- `504 { error: "timeout" }` — the run exceeded `TRANSCRIBER_TIMEOUT_MS` (SIGINT, then SIGKILL after a further 5s) — unconditional, even if the SIGINT happened to leave a partial `.srt`/`.md` behind

`durationMs` comes from the CLI's own `مدت` front-matter field
(`clock()`-formatted `mm:ss`/`h:mm:ss`), which is **second precision** — so
`durationMs` is always a multiple of 1000, never a finer-grained figure.

## Safety

- Every spawned child gets `os.setPriority(pid, 10)` (nice +10) and
  `/proc/<pid>/oom_score_adj = 1000` **before** it has done any real
  allocation — "the OOM victim must be the transcription, never a
  colleague's `next-server`" (card's own words). Measured below: this
  worked in practice, twice, with zero collateral damage.
- Timeout and client-disconnect both kill the same way: SIGINT, then
  SIGKILL after 5s if it's still alive.
- `mkdtemp(os.tmpdir() + '/transcriber-*')` is removed in a `finally`-
  equivalent on every path (success, every error status, timeout, abort).
- **Host-memory guard**: the memory gate uses `min(CT MemAvailable, host MemAvailable)`
  so OOM pressure on the Proxmox host (which has a 20 GB cap on CT 103) is
  visible before spawning. The host pushes its own `MemAvailable` (kB) into
  `/run/host-memavail` every ~10s via `scripts/host-memavail.sh` + a
  systemd timer. If the file is absent, stale (>60s), or unparseable the
  server falls back to CT-only (existing behaviour) and logs one warning.
  Override the path with `TRANSCRIBER_HOST_MEMAVAIL_FILE` for tests.

## Measured (card 19, dev LXC, 1405-08-04 — re-measure before trusting these numbers on a different machine)

This LXC has 20 GiB, **no swap**, and was observed between ~1.2 and ~2.4
GiB `MemAvailable` over the course of this work (shared with the
manager/worker agent farm and several `next-server` processes — the
heaviest RSS consumers on the box, per the architect's own note on this
card).

- **fa-turbo download**: was incomplete at the start of this card (`model.bin`
  6,005,760 of 1,617,884,929 bytes). Completed via
  `python3 hf_fetch.py parseh/whisper-fa-fast-ct2` — **~18-21 MB/s with 32
  parallel connections**, done in ~90s (far above the single-connection
  2.6 MB/s the architect measured — the parallelism is the whole point of
  that script). `.complete` marker now present; `fa-large` was already
  complete.
- **Peak RSS, fa-turbo, CPU, int8** (the 9s FLEURS fixture): one
  successful run sampled **~1860 MB** mid-load via `/proc/<pid>/status`
  (not the exact peak — the sampling interval missed the true maximum by a
  few hundred ms). Two further attempts, started when host-wide
  `MemAvailable` had dropped to ~1.3-1.5 GB, were **OOM-killed** (exit 137)
  while still climbing toward that same ~1.9 GB region — `oom_score_adj =
  1000`, set on the child before it allocated, meant the kernel killed
  *that* process both times, confirmed via `ps`/`dmesg`-equivalent: the
  neighbouring `next-server` process count was unchanged before/after.
  `TRANSCRIBER_MIN_AVAILABLE_MB = 2560` = 1860 (sampled) + ~700 margin
  rounded, intentionally more conservative than the raw sample given the
  sampling gap above.
- **Wall time, fa-turbo, 9s clip**: 7.4s and 6.8s (WAV and WebM respectively)
  when `MemAvailable` was comfortably above the gate (~2.3 GB); ~12s in an
  earlier, more memory-contended run. All three: real text
  («بزرگ‌ترین مسابقه‌ی سال در ماه دسام در زمین‌های چوگان لاس کانیکاس اتفاق
  می‌افتد.» — close to but not byte-identical to the reference transcript;
  «چوگان» is present, matching the card's own pass criterion), `model:
  "fa-turbo"`, `durationMs: 9000`.
- **60s/120s fixtures**: **not independently measured** — every additional
  model-loading attempt on this shared, memory-constrained host carries a
  real (if self-contained, via the `oom_score_adj` guard above) cost, and
  three attempts at the 9s clip alone were enough to hit two OOM kills.
  `TRANSCRIBER_TIMEOUT_MS = 150000` is an **extrapolation**: observed
  ~0.75-0.8× realtime decode speed + ~5s load, applied to the voice
  composer's own 90s cap (`SMART_ORG_VOICE_MAX_SECONDS`, set by card 19 —
  see `apps/smart-org/lib/voice/config.ts`) gives a worst case of
  load(5s) + 90s/0.75 ≈ 125s, +25s margin. **If this number is wrong, the
  honest fix is to re-measure with a real 60s/90s clip when the host has
  genuinely spare memory, not to guess tighter.**
- **Today's host reality**: `TRANSCRIBER_MIN_AVAILABLE_MB = 2560` means
  this service legitimately answers `503 insufficient_memory` on this LXC
  a meaningful fraction of the time right now (`MemAvailable` was seen as
  low as ~1.2 GB during this very card's work). That is the correct,
  designed behaviour under today's memory pressure, not a bug — see the
  card's own instruction: "if fa-turbo cannot run under today's memory
  either, that is the finding."

## Live sessions (SMO-M49 card 1 — meeting/class assistant, `docs/smart-org/tasks/meeting-assistant/PLAN.md` §2.2)

One resident Python child (`worker/live_worker.py`) per live session loads the model **once** and decodes ~10 s PCM chunks as they
arrive (a spawn per chunk would reload 2–3 GB every 10 s). Protocol to the child: JSON lines on stdin/stdout, PCM as base64
(see the worker's docstring). At most **one** live session at a time.

| endpoint | body | answer |
|---|---|---|
| `POST /live` | JSON `{model?, threads?}` | `200 {sessionId, model}` · `409 live_busy` · `503 insufficient_memory` / `model_unavailable` |
| `POST /live/:id/chunk?seq=N` | raw PCM s16le mono 16 kHz (10 s ≈ 320 KB) | `200 {segments:[{startMs,endMs,text}], processingMs, lagMs, gap}` — times absolute from session start; duplicate `seq` is idempotent; a skipped `seq` sets `gap` · `404 session_not_found` · `500 worker_died` |
| `DELETE /live/:id` | — | `204` |
| `GET /health` | — | includes the live session (id, model, worker pid, last activity) |

Decode is bounded: window = new chunk + 2 s overlap, capped at 12 s; `condition_on_previous_text=False`, no initial prompt,
`no_repeat_ngram_size=3`, `repetition_penalty=1.1`, `max_new_tokens` from the window length, temperature ladder `[0.0, 0.2]`, and a
post-filter dropping `compression_ratio > 2.4` / n-grams repeated ≥ 3×. (Before the bound one `fa-large` chunk looped for 32.7 s.)
The session closes after `TRANSCRIBER_LIVE_IDLE_MS` without a chunk (never mid-decode); a chunk over `TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS`
tears the session down. Child: nice 5, `oom_score_adj=1000`.

| env | default | meaning |
|---|---|---|
| `TRANSCRIBER_LIVE_DEFAULT_MODEL` | `fa-large` | measured below |
| `TRANSCRIBER_LIVE_THREADS` | `4` | measured below |
| `TRANSCRIBER_LIVE_MIN_AVAILABLE_MB` | `3700` | fa-large peak 3030 MB + ~700 MB margin; gate is checked once, before loading |
| `TRANSCRIBER_LIVE_IDLE_MS` | `60000` | |
| `TRANSCRIBER_LIVE_CHUNK_MS` | `10000` | nominal chunk length (gap/lag sizing) |
| `TRANSCRIBER_LIVE_CHUNK_TIMEOUT_MS` | `20000` | |
| `TRANSCRIBER_LIVE_READY_TIMEOUT_MS` | `60000` | model load deadline |

### Measured (dev LXC 103, 1405-08-20 ~02:50–03:05, scratch instance on port 4037, `MemAvailable` ≥ 3 GB before each run)

Input: `~/.cache/transcriber-fixtures/fa-meeting-5min.wav` — 345 s of **concatenated FLEURS Persian read speech** (clean, single
speaker per clip — *not* a noisy meeting; the real-meeting/class test is pending). 35 chunks of 10 s, driver `__checks__/live-feed.mjs`.

| model | threads | load | peak RSS (VmHWM) | per-chunk median | p90 | max | gaps / lag |
|---|---|---|---|---|---|---|---|
| fa-turbo | 4 | 2.5 s | 2020 MB | 3.6 s | 7.0 s | 10.4 s | 0 / 0 |
| fa-turbo | 6 | 2.3 s | 2025 MB | 3.3 s | 6.3 s | 9.3 s | 0 / 0 |
| fa-turbo | 8 | 2.2 s | 2022 MB | 4.1 s | 8.0 s | 11.5 s | 0 / 0 |
| **fa-large** | **4** | 2.2 s | 3029 MB | **5.0 s** | **5.5 s** | 10.0 s | 0 / 0 |
| fa-large | 6 | 2.0 s | 3029 MB | 5.1 s | 6.0 s | 10.1 s | 0 / 0 |
| fa-large | 8 | 2.1 s | 3030 MB | 5.7 s | 6.7 s | 13.6 s | 0 / 0 |

- More threads did **not** help (shared host; 8 is worse) ⇒ default 4.
- `fa-large` median 5.0 s ≤ 7 s rule ⇒ live default, and it is the better model on noisy audio (aatilis_ops transcribe README).
  Its p90 is tighter than fa-turbo's.
- No repetition loops in the 35 chunks after the decode bound. Known flaw: the 2 s overlap sometimes repeats a few words across a
  chunk boundary (e.g. chunks 11/12 «او به خاطر تعهد…»); the panel should de-duplicate on display until the worker trims it.

## `/jobs` — پاس دوم (SMO-M53 card 6/6b — batch second pass over a meeting's archived Opus parts, `jobs.js`/`s3-client.js`)

One job at a time, FIFO by `createdAt`. A job downloads every audio object under its own `bucket`/`prefix` from S3/MinIO
(`part-NNNN.*` keys sorted numerically, or a single uploaded file when there are no `part-*` keys), runs the unchanged
`transcribe.py` CLI on each one in order — same spawn shape as `/transcribe`'s own `runJob` (nice 10, `ionice -c3` when the
binary exists, `oom_score_adj=1000`) — and offsets each part's segment timestamps by the REAL cumulative duration of the
parts before it (each part's own `مدت` front-matter field, never a nominal 60 s constant). Writes `transcript.json` /
`transcript.md` / `transcript.srt` back under the same prefix.

| endpoint | body | answer |
|---|---|---|
| `POST /jobs` | JSON `{bucket, prefix, model?}` | `202 {jobId}` · `400 bad_request` (missing bucket/prefix) · `503 model_unavailable` |
| `GET /jobs/:id` | — | `200 {state, progress?, outputKeys?, error?}` · `404 job_not_found` |

Both require the same `Authorization: Bearer $TRANSCRIBER_TOKEN` as every other endpoint; `401` otherwise.

States: `queued` → (`waiting_live` | `waiting_memory`)\* → `running` → `done` | `failed`. `waiting_live` while a live session
(`POST /live`) is open; `waiting_memory` while `memAvailableMb() < TRANSCRIBER_JOBS_MIN_AVAILABLE_MB`; either gate gives up
(`failed`, wall time, not reset by flipping between the two gates) after `TRANSCRIBER_JOBS_MAX_WAIT_MS`. Only one job runs at
a time — every other `queued`/waiting job is strictly FIFO behind it.

Job state is persisted to `TRANSCRIBER_JOBS_STATE_FILE` on every change, so a restart reports a job `failed` with
`error: "service_restarted"` instead of silently forgetting it — this service has no way to resume a job whose temp files and
in-flight python child died with the old process.

| env | default | meaning |
|---|---|---|
| `TRANSCRIBER_JOBS_DEFAULT_MODEL` | `fa-large` | used when a request omits `model` |
| `TRANSCRIBER_JOBS_MIN_AVAILABLE_MB` | `3700` | same rationale as `TRANSCRIBER_LIVE_MIN_AVAILABLE_MB` — re-measure before trusting on a different machine |
| `TRANSCRIBER_JOBS_MAX_WAIT_MS` | `21600000` (6h) | wall time a job may spend in `waiting_live`/`waiting_memory` combined before it gives up |
| `TRANSCRIBER_JOBS_POLL_MS` | `5000` | how often the queue re-checks gates and dispatches the next FIFO job |
| `TRANSCRIBER_JOBS_STATE_FILE` | `.runtime/jobs-state.json` | restart-surviving job snapshot |
| `TRANSCRIBER_S3_ENDPOINT` | — (required for `/jobs`) | host only, no scheme/port |
| `TRANSCRIBER_S3_PORT` | `9000` | |
| `TRANSCRIBER_S3_USE_SSL` | `false` | |
| `TRANSCRIBER_S3_ACCESS_KEY` | — (required for `/jobs`) | |
| `TRANSCRIBER_S3_SECRET_KEY` | — (required for `/jobs`) | |
| `TRANSCRIBER_S3_REGION` | `us-east-1` | MinIO ignores region correctness but SigV4 still needs *a* value on both sides |

`TRANSCRIBER_S3_*` is read lazily, per job, not at startup — a deployment with no S3 env at all still starts and serves
`/transcribe`/`/live` normally; a `/jobs` request on it fails that one job with `error: "jobs_not_configured"` rather than
refusing to boot.

### Measured (card 6c, dev LXC 103, 1405-08-21, scratch instance on port 4037, `MemAvailable` ~10.4 GiB throughout)

A real `/jobs` run end to end — not the fake-S3 `jobs.check.js` — against `atlas-minio-dev` (bucket `smart-org-meetings`, prefix
`__check__/6c-1405-08-21/`, deleted right after measuring). Input: the same `~/.cache/transcriber-fixtures/fa-meeting-5min.wav` fixture
as the Live sessions table above — 345.06 s of concatenated FLEURS Persian read speech, **clean, single-speaker — not a noisy
meeting** (the real-meeting/class test is still pending, per that table's own note). Segmented with `ffmpeg -f segment -segment_time
60 -c:a libopus -b:a 32k` into 6 parts (`part-0000.webm`…`part-0005.webm`, the same `audio/webm;codecs=opus` shape
`use-live-recorder.ts`'s archive `MediaRecorder` produces) — 5×60.01 s + 1×45.07 s. Service started as `saeed` from the checkout (not
`/opt`), `TRANSCRIBER_TOOL_DIR` = the `aatilis_ops` checkout, `AATILIS_WHISPER_DIR=/opt/transcriber/models` (CORE's already-downloaded
`fa-large` weights — `saeed`'s own `~/.cache/aatilis-whisper` only has an incomplete `fa-turbo`, no `fa-large` at all).

| metric | value |
|---|---|
| model | `fa-large` |
| input | 345.06 s (6 parts: 5×60.01 s + 1×45.07 s) |
| total wall time (`POST /jobs` → `done`) | **215.85 s** |
| RTF (processing ÷ audio length) | **0.63×** |
| peak RSS (child `VmHWM`, sampled every 1 s across all 6 part-spawns) | **3103 MB** — matches the fa-large 3029-3030 MB already measured above for live sessions |
| `MemAvailable` before / after | 10,639,932 kB / 10,644,031 kB — back to baseline, no leak across 6 sequential spawns |

`transcript.json`'s `durationMs: 340000` vs the fixture's real 345,060 ms: each of the 5 full-length parts reported `مدت: 00:59` (not
`00:60`) — confirmed independently by re-running `transcribe.py` directly on parts 0-1 — a second-precision floor/rounding artifact of
the CLI's own `مدت` field (already documented above for `/transcribe`), now also visible on the batch path. `jobs.js`'s cumulative
offsets are exactly `0 / 59000 / 118000 / 177000 / 236000 / 295000` ms, which sum with the 45 s last part to the reported 340000 ms
with **zero residual** — proof the REAL per-part duration drove every offset, never `NOMINAL_PART_MS`. At all 5 real part boundaries
the nearest segments across the cut overlap by at most 980 ms or gap by at most 1940 ms, **except one**: the part1→part2 cut shows a
4.05 s gap between its two nearest segments — decomposed, that is 2.18 s of trailing silence inside part1 plus 1.87 s of leading
silence inside part2, each individually under 2 s, and genuine FLEURS inter-sentence silence that happened to straddle an arbitrary
60 s cut, not an offset defect (the offset math above already has zero residual error). Sample text, part 0's first segment: «محققان
اظهار داشتند که حتی اگر این دم یک داناسور جهان باشد، باز هم این نمونه نشان دهنده پر حیوان بالغ است، نه کرک یک جوجه.» — real
transcription, not a fixture echo. «صوت تمیز، نه جلسه‌ی شلوغ» — clean read-speech audio, not a noisy meeting.

Final `GET /jobs/:id`:
```json
{"state":"done","progress":{"part":6,"totalParts":6},"outputKeys":{"json":"__check__/6c-1405-08-21/transcript.json","md":"__check__/6c-1405-08-21/transcript.md","srt":"__check__/6c-1405-08-21/transcript.srt"}}
```

### Deploy (CORE — `/opt/transcriber` is root-owned and runs as `svc-transcriber`)

Copy `server.js`, `env-loader.js`, `package.json`, **`jobs.js`, `s3-client.js`** to `/opt/transcriber/app/` and
**`worker/live_worker.py` to `/opt/transcriber/app/worker/`**; add `TRANSCRIBER_LIVE_*` and, for `/jobs`, the
`TRANSCRIBER_JOBS_*`/`TRANSCRIBER_S3_*` keys above to `/etc/atlas/smart-org-transcriber.env` (the defaults are fine except
`TRANSCRIBER_S3_*`, which has no default and must be set for `/jobs` to work at all); `systemctl restart
smart-org-transcriber`. The live worker reads models via the same `AATILIS_WHISPER_DIR`/`PYTHONPATH` the unit already uses.
Watch host memory: one live session holds ~3 GB for the whole meeting. After restarting, check the unit actually came back
up: `curl -sf http://127.0.0.1:4036/health` (loopback only — run it ON the host/CT, not remotely).

## Start/stop

```bash
TRANSCRIBER_TOKEN=... TRANSCRIBER_PYTHON=/usr/bin/python3 \
TRANSCRIBER_TOOL_DIR=/home/saeed/projects/aatilis_ops/tools/transcribe \
scripts/start.sh
```

Pidfile/log under `.runtime/` (gitignored), same shape as
`services/claude-runner/scripts/start-stations.sh`. Refuses to (re)start a
port that already answers — never kills or replaces whatever is listening
there; stop the old PID first if you actually want to restart.

## Tests

```bash
# Full suite (auth, queue, timeout, abort, cleanup):
node services/transcriber/__checks__/run.js

# Host-memory guard (fresh small → 503, fresh large → 200, stale → CT-only 200):
node services/transcriber/__checks__/host-memavail.check.js

# Live sessions (fake worker, no model):
node services/transcriber/__checks__/live.check.js

# /jobs batch queue (fake S3, fake tool — auth, happy path with real
# per-part durations, FIFO queued, waiting_live):
node services/transcriber/__checks__/jobs.check.js

# Real measurement against a running instance:
node services/transcriber/__checks__/live-feed.mjs --wav <16k mono wav> --model fa-large --threads 4 --base-url http://127.0.0.1:4037
```

`run.js` starts a scratch instance against a fake tool dir
(`__checks__/fake-tool/{transcribe,hf_fetch}.py` — never faster-whisper,
never a real model, never the saeed/redman/zeynali runner ports) and
exercises auth, baseline success, `model_unavailable`, `413`, `422`
(no-output), the FIFO queue, `429` (queue full), `504` (timeout, killed
well inside its own 10s sleep), abort/client-disconnect (slot released),
and — last — asserts zero leftover `/tmp/transcriber-*` directories.

`host-memavail.check.js` tests the host-memory guard in isolation via
`TRANSCRIBER_HOST_MEMAVAIL_FILE`, no new dependencies.
