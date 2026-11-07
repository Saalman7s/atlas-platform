# Handoff — `services/transcriber` deployment

Card 19 (`docs/smart-org/tasks/chat/PACK.md`). Same shape as
`docs/smart-org/features/session-console/HANDOFF_TO_OFFICE_SERVER.md` —
read that one first if you haven't deployed a service from this pack yet,
the reasoning (uid/ACL/port-guard pattern) is identical.

## What this service is

A loopback-only (`127.0.0.1:4036`) Node HTTP wrapper around the unchanged
`aatilis_ops/tools/transcribe` CLI (faster-whisper). It runs as `saeed`
because the Python environment and the model weights
(`~/.cache/aatilis-whisper/`) only exist in that home directory —
`svc-smart-org` cannot read it (CORE-M28). The panel is the only caller,
over the shared bearer token in `SMART_ORG_TRANSCRIBER_TOKEN`.

## Verified numbers — measured on LXC 103 dev, 1405-08-04

See `services/transcriber/README.md` "Measured" section for the full
detail and the raw samples. Summary:

- fa-turbo download completed this card (was 6 MB of 1.6 GB at the start);
  `fa-large` was already complete.
- Peak RSS for fa-turbo on CPU/int8: sampled ~1860 MB (not the exact peak);
  two attempts under tighter host memory (~1.3-1.5 GB available) were
  OOM-killed — safely, by design: `oom_score_adj=1000` on the child meant
  the service's own process was the victim both times, never a
  neighbouring process.
- `TRANSCRIBER_MIN_AVAILABLE_MB=2560`, `TRANSCRIBER_TIMEOUT_MS=150000` —
  the timeout is an **extrapolation** from the one clip size actually
  measured (9s); 60s/120s were not independently measured (see README for
  why) — re-measure with a real longer clip before trusting that number on
  a different machine or under lighter load.
- Dev-LXC `MemAvailable` was observed between ~1.2 and ~2.4 GiB over the
  course of this card. At the low end, this service legitimately returns
  `503 insufficient_memory` — by design, not a bug.

## Running today, dev-only

Started via `services/transcriber/scripts/start.sh`
(pidfile/log under `.runtime/`, gitignored). At hand-off time: listening on
`127.0.0.1:14150` in a throwaway test configuration — **the real dev
instance should run on the documented default port 4036** (this card used
14150 only to avoid colliding with any other port already in use during
testing). Restart it on 4036 before relying on it:

```bash
cd services/transcriber
TRANSCRIBER_TOKEN=<32+ char secret, same value as the panel's
  SMART_ORG_TRANSCRIBER_TOKEN> \
TRANSCRIBER_PYTHON=/usr/bin/python3 \
TRANSCRIBER_TOOL_DIR=/home/saeed/projects/aatilis_ops/tools/transcribe \
scripts/start.sh
```

## What we need from the office-server manager

### 1 — `/etc/dev-localport-guard.conf`: one new line

Alongside the existing `3019:3019 1000,999 panel` /
`4033:4033 1000 session-console` lines (CORE-M22):

```
4036:4036 1000 transcriber
```

Today, with no guard line yet, any local uid can reach 4036 — the bearer
token is the only wall (same exposure session-console had before card 31's
guard line landed).

### 2 — Systemd unit (`saeed`, same account as session-console/claude-runner)

```ini
[Unit]
Description=smart-org voice transcriber (card 19)
After=network.target

[Service]
Type=simple
User=saeed
WorkingDirectory=/home/saeed/projects/atlas-platform/services/transcriber
EnvironmentFile=/etc/atlas/smart-org-transcriber.env
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=2
Nice=10
OOMScoreAdjust=1000
PrivateTmp=yes
InaccessiblePaths=/home/saeed/.ssh
NoNewPrivileges=yes

[Install]
WantedBy=multi-user.target
```

`PrivateTmp=yes` gives the service its own `/tmp`, which is exactly what
`mkdtemp(os.tmpdir() + '/transcriber-*')` needs and nothing more — no
other process on the box can see these temp files regardless of the rest
of this unit. `Nice=10`/`OOMScoreAdjust=1000` on the **unit itself** are
a second, systemd-level layer on top of what `server.js` already does to
its own *child* process — belt and suspenders, since the parent Node
process itself is also real RSS (though much smaller than the child's).

### 3 — `/etc/atlas/smart-org-transcriber.env`

```
TRANSCRIBER_TOKEN=<32+ random chars — NOT the value in this repo>
TRANSCRIBER_PYTHON=/usr/bin/python3
TRANSCRIBER_TOOL_DIR=/home/saeed/projects/aatilis_ops/tools/transcribe
TRANSCRIBER_HOST=127.0.0.1
TRANSCRIBER_PORT=4036
# Overrides only if re-measurement on the real box changes the numbers —
# otherwise omit and let server.js's own defaults (README.md) apply:
# TRANSCRIBER_MIN_AVAILABLE_MB=2560
# TRANSCRIBER_TIMEOUT_MS=150000
```

### 4 — Panel lines for `/etc/atlas/smart-org-panel.env`

```
SMART_ORG_TRANSCRIBER_URL=http://127.0.0.1:4036
SMART_ORG_TRANSCRIBER_TOKEN=<same value as TRANSCRIBER_TOKEN above>

SMART_ORG_S3_ENDPOINT=<prod MinIO/S3 endpoint>
SMART_ORG_S3_PORT=<prod port, usually 9000>
SMART_ORG_S3_USE_SSL=true
SMART_ORG_S3_ACCESS_KEY=<bucket-scoped key — see next section, NOT minioadmin>
SMART_ORG_S3_SECRET_KEY=<bucket-scoped secret>
SMART_ORG_VOICE_BUCKET=smart-org-voice
SMART_ORG_VOICE_RETENTION_DAYS=7
SMART_ORG_VOICE_MAX_BYTES=8388608
SMART_ORG_VOICE_MAX_SECONDS=90
```

### 5 — A bucket-scoped MinIO key for production

Dev uses the shared `minioadmin`/`minioadmin` root credentials (same as
every other app's dev `.env.example` — `apps/etebar/.env.example`,
`apps/vakil-yar/.env.example`). Production must **not** reuse that: create
a MinIO access key scoped to read/write/list/delete only on
`smart-org-voice` (and `s3:PutBucketLifecycleConfiguration` /
`s3:GetBucketLifecycleConfiguration` — this app calls
`setBucketExpiration` once per process start, idempotently, and needs that
permission to do so) — not the root key, and not a key shared with
`aip-assets`/`kalapix-images`.

### 6 — Confirm no port-forward/LAN exposure to `4036`

Same rule as `claude-runner`/`session-console`: loopback-only, reachable
only from the panel on the same host. No nft rule should ever forward
`4036` to the LAN or a WireGuard peer.

## Kill switch

No separate state-file kill switch was built for this card (unlike
`session-console`'s `/etc/atlas/session-console.state`) — stopping the
transcriber service is `systemctl stop` (or, pre-systemd, `kill $(cat
.runtime/transcriber.pid)`). The panel itself already fails closed: with
`SMART_ORG_TRANSCRIBER_URL`/`_TOKEN` unset or the service unreachable,
`POST /api/chat/transcribe` answers `503` (`voice_not_configured` or the
passthrough `upstream_error`), never a crash, and `GET
/api/chat/transcribe` reports `enabled:false`.
