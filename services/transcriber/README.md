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
