# Handoff — `services/claude-runner` deployment (route ۱)

Addressed to the «مدیر — سرور دفتر» session. Card ۷ (`SMO-M4` chat pack) builds the
gateway's adapter for this service and writes this doc; it makes **no** deployment
change itself — no systemd unit, no `ssh`, no firewall rule, no WireGuard config,
anywhere in this pack. Everything below is either **verified** (measured by card
۶/۱۴/۷ on this LXC, `dev`) or explicitly flagged **assumed** — do not treat an
assumption as settled without checking it yourself first.

> 🔴 **Correction, card ۱۸ (۱۴۰۵/۰۷/۲۲):** `CLAUDE_RUNNER_BIN` below still says
> `~/.local/bin/claude` — that path does **not exist** on this LXC (confirmed
> again while building card ۱۸). The real path, used by both runner stations
> card ۱۸ starts, is `/usr/local/bin/claude` → `/opt/claude/current/claude` —
> the same binary the manager/worker agent farm runs. The "which account's
> `~/.claude`" assumption two paragraphs below is also now answered: see
> `scripts/start-stations.sh` and its own README section — `CLAUDE_CONFIG_DIR`
> (not `stations.json`'s Desktop data dirs) is the right knob, one runner
> instance per account.

## What this service is

`services/claude-runner` (card ۶, `563a3121`; card ۱۴ closed its real-binary case,
`3f41489e`) is a ~200-line `node:http` service. It spawns
`claude -p <prompt> --output-format stream-json --verbose [--resume <sid>]` and
streams the child's stdout back as NDJSON. No database, no Prisma, no Redis — the
in-flight slot is one `busy` boolean in memory. The gateway's adapter (this card,
`src/aihub/adapters/claude-runner/**`) is the only intended caller.

## Env vars — **verified** (`services/claude-runner/README.md`, `server.js`)

| var | required | default | meaning |
|---|---|---|---|
| `CLAUDE_RUNNER_BIN` | yes | — | Path to an executable `claude` binary. Per Saeed's decision (HANDOFF.md, چ‌ت‌ related decisions, ۱۴۰۵/۰۷/۲۱): `~/.local/bin/claude` — the native, self-updating CLI already logged in with Saeed's Pro account — **not** the Desktop-bundled binary. Service refuses to start if unset/non-executable. |
| `CLAUDE_RUNNER_TOKEN` | yes | — | Shared secret. Gateway sends `Authorization: Bearer <token>`, compared with `crypto.timingSafeEqual`. No token or wrong token → `401`, no body detail. Service refuses to start without one. |
| `CLAUDE_RUNNER_HOST` | no | `127.0.0.1` | Bind address — **deliberately loopback-only**. Widening to the office LAN/WireGuard interface, and the matching firewall rule, is this (office-server) session's decision, not any card's. |
| `CLAUDE_RUNNER_PORT` | no | `4030` | A second instance (e.g. for a second station, see below) binds elsewhere via this var (`4031` was used for a test instance on this LXC) without moving the documented default. |

`cwd`, the tool allow-list and `--permission-mode` are **not** env vars — they are
`services/claude-runner/config.js`'s own conservative default (this service's own
directory as `cwd`, `permissionMode: 'default'`, no `--allowedTools`). **`config.js`
is not touched by this pack** — open question ۳ (route ۱'s real tool/`cwd` policy)
is still unanswered by Saeed.

## Gateway-side env — **this card's own addition**

| var | meaning |
|---|---|
| `CLAUDE_RUNNER_URL` | Base URL the gateway's `claude-runner` adapter calls, e.g. `http://127.0.0.1:4030` (same host) or `http://host.docker.internal:4030` (gateway in a container, runner on the host — `docker-compose.dev.yml`'s `ai-print-api` service needs `host.docker.internal` in its `extra_hosts` for this to resolve; check that file rather than assuming). |
| `CLAUDE_RUNNER_TOKEN` | Same shared secret, gateway side. Compared byte-for-byte with the runner's own copy — a mismatch is a `401` from the runner, mapped by the adapter to an in-band `error` event, never a 500, and never logged or echoed anywhere (`claude-runner.adapter.ts`). |

Without **either** of these, the adapter does not register at all (a log line says
so) — a route-۱ call then gets `502 no ai-hub adapter registered`, never a silent
fallback to some other provider.

## Three things this handoff does **not** decide (card ۶'s README said the same)

1. **Bind address** — stays `127.0.0.1` until the deploying session deliberately
   widens it, with a firewall rule to match. Not done here.
2. **Autostart** — nothing starts this on boot or supervises it. No systemd unit
   exists. Whether/how it autostarts on `dev` is this session's call.
3. **Which account's credentials** — `CLAUDE_RUNNER_BIN` only names the binary;
   *which* account's login it runs under follows from the process's own `HOME`/
   config dir, which `server.js` does not control. **Verified**: two station
   configs exist on this machine, both under Linux user `saeed`
   (`aatilis_ops/tools/claude-station/stations.json`, read-only from here) —
   `saeed` (`~/.config/Claude`, the default/hub station) and `redman`
   (`~/.config/Claude-redman`, a second station for parallel work). **Assumed, not
   verified by this card**: how a *second runner instance* for `redman` (port
   `4031`, per the env var above) would actually launch the `claude` CLI under
   that station's own credentials/session store — `stations.json`'s `data_dir`
   entries are the Desktop app's own config dirs, and it is not confirmed here
   whether the native CLI (`~/.local/bin/claude`, not the Desktop binary) reads
   credentials from the same place, from `~/.claude/` under a different `$HOME`,
   or from something else entirely. **This is exactly the gap cards ۱۷/۱۸
   (pack decision ۳) exist to close** — do not assume a second runner "just
   works" by copying `CLAUDE_RUNNER_PORT=4031` without first confirming which
   credential store it would actually use.

## Quota — verified, repeated here because it is the whole reason concurrency is 1

This binary shares **one** subscription quota with the manager/worker agent farm
running on this same machine (three farm workers died with `429` on this exact
quota on ۱۴۰۵/۰۷/۱۸ — `CHAT_GATEWAY_PLAN.md` §۰.۳). It is not a separate pool.
Every route-۱ chat turn — from the panel or from a raw `curl` test — spends from
that same shared quota. Concurrency-۱ is enforced at **three** independent layers
by this point: the gateway's `OwnerRouteLockService` (Postgres advisory lock, one
call in flight across the whole gateway), the runner's own in-memory `busy` flag
(a second direct caller gets `409`), and the daily call-count cap
(`AI_HUB_OWNER_DAILY_CALL_CAP`, `MeteringService`) — none of these three are this
card's to relax.

## Security — explicitly unresolved, do not treat as settled

Route ۱ is Saeed-only today, enforced in gateway *code* (`RouteResolverService`
comparing `subjectRef` against `AI_HUB_OWNER_SUBJECT`), never a data row. Extending
it to staff (pack decision ۳, cards ۱۷/۱۸) is **blocked on Saeed's permission
policy** — specifically: a same-user runner process has the same filesystem access
as whichever Linux user starts it, which on this machine is `saeed` — **its `Read`
tool can reach `~/.ssh`**, including `~/.ssh/claude_agent_ed25519` (the host-root
key for `server01`, per this machine's own `~/.claude/CLAUDE.md`). `config.js`'s
`cwd`/`permissionMode`/`allowedTools` are the only knobs that exist today to narrow
this, and none of them are touched by this card. **No card in this pack widens
route ۱ to anyone but Saeed, and none configures systemd, a firewall rule, or
WireGuard** — that remains entirely this (office-server) session's decision to make
and to act on.

## Card ۲۱ addendum (۱۴۰۵/۰۷/۲۳) — third station, quota-exhausted detection

- **Third station: `zeynali`** — `CLAUDE_CONFIG_DIR=/home/saeed/.claude-zeynali`,
  port `4032`, same bind address as the other two. `scripts/start-stations.sh` now
  starts all three from one data list (`STATIONS=(...)`), not a hand-copied block
  per account — a fourth station is one line there, not a new function call.
  Gateway (`CLAUDE_RUNNER_STATIONS`) and app (`SMART_ORG_CLAUDE_STATIONS`) both
  carry the new entry; label `ایستگاه zeynali`.
- **Quota-exhausted is now a typed state, not a generic error.** Measured on
  redman (۱۴۰۵/۰۷/۲۲): the CLI's "session limit" failure prints on the child's
  **stderr**, never a stdout `result` line — before this card the adapter saw
  nothing for it at all. `server.js` now buffers stderr and forwards it as one
  synthetic NDJSON line once the child closes; `stream-json.ts` detects the
  "session limit" phrase there (and, in a `result` line's own error text, in case
  a future CLI version puts it there instead) and yields a typed
  `station_quota_exhausted` error with the reset time, if parseable. No account
  was actually exhausted while this card ran — the fixture
  (`__checks__/quota-exhaustion.check.ts`, `fake-claude-quota-fail.sh`) is a
  RECONSTRUCTION of the exact wording the card's own measured note quotes, not a
  captured real sample.
- **The "false busy after a failed run" symptom the card also reported:**
  `server.js`'s own `busy` flag already released unconditionally on
  `child.on('close')` regardless of exit code, before this card touched
  anything — proven by `__checks__/busy-release.check.sh`'s forced-failure repro,
  which passes without any change to that release logic. The gateway's own
  advisory lock (`OwnerRouteLockService`, `chat.service.ts` — outside this
  card's paths) was read, not modified: its lock is a Postgres
  transaction-scoped advisory lock that releases on commit OR rollback, and
  `consumeStream` never throws, so the transaction always commits normally even
  on a provider error. No defect found there either, by reading. The adapter
  (`claude-runner.adapter.ts`, this card's own path) now explicitly cancels its
  stream reader the moment a terminal event is seen, tightening the one gap that
  WAS in this card's control: previously the underlying fetch to the runner was
  left to close in its own time rather than being torn down the instant the
  gateway considers the call finished.

## Card ۶۴ addendum (۱۴۰۵/۰۸/۰۹) — ایستگاه tech01 (per-user)

هر کارمند runner و کنسول خودش را زیر uid ی خودش دارد (تصمیم ۲۰، `DESIGN-PERUSER.md`).
برای tech01: runner روی `172.17.0.1:4034` (یونیت `claude-runner-tech01.service`، `User=tech01`، پروفایل `bypass` از کارت ۵۸) و کنسول روی `127.0.0.1:4043` (کارت ۵۹).

| env | مقدار نمونه (همه‌ی ردیف‌ها، نه فقط tech01) | چه کسی می‌خواند |
|---|---|---|
| `CLAUDE_RUNNER_STATIONS` | `saeed=…:4030,redman=…:4031,zeynali=…:4032,tech01=http://host.docker.internal:4034` | درگاه (ai-print-api) |
| `CLAUDE_RUNNER_STATION_TOKENS` | `tech01=<توکن مخصوص tech01>` | درگاه (کارت ۶۷) |
| `SMART_ORG_STATION_LINUX_USERS` | `saeed=saeed,redman=saeed,zeynali=saeed,tech01=tech01` | پنل (کارت ۶۳) |
| `SMART_ORG_CONSOLE_INSTANCES` | `saeed=http://127.0.0.1:4033,tech01=http://127.0.0.1:4043` | پنل (کارت ۶۱) |
| `SMART_ORG_CONSOLE_INSTANCE_TOKENS` | `saeed=<توکن 4033>,tech01=<توکن 4043>` | پنل (کارت ۶۱) |

🔴 ترتیب:
۱. اول `User.linuxUser` را در پنل پر کن (سعید ⇒ `'saeed'`، tech01 ⇒ `'tech01'`).
۲. بعد `SMART_ORG_STATION_LINUX_USERS` را بگذار. وگرنه گیت ۶۳ روشن می‌شود و چت خود سعید بسته می‌شود.
۳. وقتی `SMART_ORG_CONSOLE_INSTANCES` ست شود، جای `SESSION_CONSOLE_URL`/`TOKEN` را می‌گیرد. پس ردیف `saeed` باید در آن باشد، وگرنه کنسول سعید از پنل می‌افتد.
۴. `AI_HUB_STATION_POOL` به ایستگاه کارمند دست نمی‌زند.

پذیرش زنده بودن: `GET /sessions` بی توکن ⇒ `401`، یا خط لاگ راه‌اندازی. هیچ‌کدام `/health` ندارند.
کار CORE: `docs/smart-org/tasks/chat/CORE-REQ-PERUSER.md`.
