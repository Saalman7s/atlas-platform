# session-console

Card 27 of `docs/smart-org/tasks/chat/PACK.md`, spec
`docs/smart-org/features/session-console/DESIGN.md` — the "panel instead of
Remote Control" service. This card ships the **read** half only:
`GET /stations`, `/sessions`, `/sessions/:station/:short/timeline`,
`/sessions/:station/:short/transcript`, `/chains`. Write verbs
(message/stop/successor) are card 30's, and `wake` is card 47's — all
added to this same process/file, one service, not two.

No database, no Prisma, zero npm dependencies — plain `node:http` +
`node:child_process` + `node:fs`, same spirit as `services/claude-runner`.
Everything that talks to Claude Code shells out to `claude agents --json
--all` (never `claude logs`, which returns a TUI's raw ANSI buffer —
measured useless for a web client, DESIGN.md §۲) and reads the three
per-station `~/.claude*/jobs/*/state.json` + `timeline.jsonl` +
`projects/*/*.jsonl` files directly.

## Env vars

| var | required | default | meaning |
|---|---|---|---|
| `SESSION_CONSOLE_TOKEN` | yes, no default | — | Shared secret, `Authorization: Bearer <token>`, compared with `crypto.timingSafeEqual`. **Must differ from `services/claude-runner`'s `CLAUDE_RUNNER_TOKEN`** — the server refuses to start if the two are equal and `CLAUDE_RUNNER_TOKEN` happens to also be set in this process's own env. |
| `SESSION_CONSOLE_STATIONS` | yes, no default | — | `key=dir,key=dir,...`. Each key validated against `^[a-z][a-z0-9_-]{0,31}$`; each dir must exist. `station` in every route is a lookup key into this map, never a filesystem path taken from HTTP. A dir written `gapcode:<GAPCODE_HOME>` (SMO-M66; `saeed=gapcode:/home/saeed/.gapcode` since ۱۴۰۵/۰۸/۲۳) is a GapCode station: `lib/gapcode.js` lists its threads from GapCode's app-server daemon (short id = first 8 hex of the thread id, `contextTokens` from the rollout's last `token_count`), and serves `transcript`, `message` (steer when mid-turn, otherwise a new turn; `urgent` interrupts first) and `stop` (interrupts the running turn). Other per-session routes answer 404 for these rows; `successor`/`wake` are Claude-only, use `aatilis_ops/tools/gapcode-sessions/gc_sessions.py spawn`. |
| `CLAUDE_RUNNER_BIN` | yes, no default | — | Path to an executable `claude` binary, `X_OK`-checked at startup. This service calls `<bin> agents --json --all` per station — same var name and same value as `claude-runner`'s own (`/usr/local/bin/claude` on this dev LXC), reused deliberately rather than inventing a second env var for the same fact. For the plumbing checks, point this at `__checks__/fake-claude.sh`. |
| `SESSION_CONSOLE_HOST` | no | `127.0.0.1` | 🔴 **May only be a loopback spelling** (`127.0.0.1` / `localhost` / `::1`). The server refuses to start with anything else, including `0.0.0.0` and claude-runner's own `172.17.0.1` bridge address — the card's hard limit is enforced in code, not left to the deploying session to remember. |
| `SESSION_CONSOLE_PORT` | no | `4033` | Measured free; `4030`–`4032` are claude-runner's three stations. |
| `SESSION_CONSOLE_STATE_FILE` | no | `/etc/atlas/session-console.state` | Kill switch. File exists and content (trimmed) is exactly `off` → every request gets `503 {"error":"console_disabled"}`. File missing → console on. Any OTHER read error (permissions, I/O) → **fails closed** (treated as off) — a kill switch that silently serves when its own file can't be read would defeat the point of having one. |
| `SESSION_CONSOLE_REMOTE_CONTROL` | no | `off` | SMO-M30. `off` (default) — sessions spawned by this service (successor + wake) start **without** `--remote-control`, so they never appear in claude.ai/code's Remote Control pane. Set to `on` to restore the original pass-through behaviour. |

## Routes (all `GET`, all require `Authorization: Bearer <SESSION_CONSOLE_TOKEN>`)

- `GET /stations` → `{"stations": ["saeed","redman","zeynali"]}`
- `GET /sessions` → `{"sessions": [...]}`. Per station, `claude agents --json
  --all` + each `background` row enriched with its own
  `jobs/<id>/state.json`'s `state`/`detail`/`tokens`. A station whose
  `claude` call fails becomes exactly one `{"station":..., "error":...}`
  row mixed into the same array — the rest are unaffected (card 21's
  lesson from `claude-runner/scripts/start-stations.sh`, carried over;
  proven by `__checks__/station-isolation-and-rate-limit.check.sh`).
- `GET /sessions/:station/:short/timeline?offset=<bytes>` → raw NDJSON body
  (the exact bytes of `timeline.jsonl` from `offset` to current EOF, capped
  at ~1MB per response), plus an `X-Session-Console-Next-Offset` response
  header. The client's next offset is simply the header value (or
  equivalently `offset + response byte length`) — cheap tail, same shape
  DESIGN.md §۱ decision ۳ asks for.
- `GET /sessions/:station/:short/transcript?tail=N` (default 20, max 200) →
  `{"messages": [...], "events": [...]}`. Extraction ported from
  `aatilis_ops/tools/claude-sessions/digest.py`'s `messages()`: only
  `user`/`assistant`, never `isSidechain`, never a `<system-reminder...`
  line, never a tool-call/tool-result block — parameterized per-station
  rather than digest.py's hardcoded `~/.claude`.

  `messages[]`: `{"type": "user"|"assistant", "timestamp": "...", "text":
  "...", "at": "<full ISO timestamp>", "uuid": "<JSONL line's own uuid, or
  null>"}` (+ `systemInjected` on `user`, `files` when a `SendUserFile` was
  found). `uuid` (SMO-M35/H) is the stable key card J's dedup uses instead
  of minute+100-char-prefix. Multiple text blocks in one turn are joined
  with `\n\n`, not a bare space (SMO-M35/H fix — a bare space glued
  separate paragraphs into one run-on line). A compaction-summary turn
  (`isCompactSummary: true`) and a bare `[Request interrupted by user]` /
  `[Request interrupted by user for tool use]` turn are NEVER in
  `messages` — they only ever appear in `events` (`compact_summary` /
  `interrupted`), SMO-M35/H rows 20-21.

  `events[]` (SMO-M35/H, `lib/transcript.js`'s `tailSystemEvents`):
  `{"kind", "at", "uuid", "title", "body"?, "meta"?}`. `kind` is always one
  of the closed set `hook_warning | qa | message_out | agent_spawned |
  slash_command | away_summary | compact_summary | interrupted`. `title`
  is raw and short (≤120 chars, no Persian label invented server-side —
  that is card SMO-M35/I's job). Capped at 60 events total; `body` ≤1000
  chars (`qa`'s answer ≤500, `slash_command`'s stdout ≤800); `agent_spawned`
  never carries the tool call's `prompt` (kilobyte-sized) and `qa` never
  carries a raw multi-kilobyte `tool_result` — only `description`/
  `subagent_type` and the parsed Q/A text respectively. `events` is
  additionally clipped server-side to the time range `messages` covers
  (anything older than `messages[0].at` is dropped) so a small `tail`
  does not surface events from hours before the oldest returned message.
  Exact measured shapes this is derived from, and the hook-warning
  dedup-by-`toolUseID` rule (prefer `hook_system_message` over
  `hook_additional_context`/`hook_success`), are in `lib/transcript.js`'s
  own header comment above `tailSystemEvents`.

  The following attachment/system/type shapes are deliberately matched by
  NOTHING and must stay invisible in both `messages` and `events` (today's
  behaviour — do not add events for these): `environment, date,
  instructions, skill_listing, agent_listing_delta,
  mcp_instructions_delta, deferred_tools_*, total_tokens_reminder,
  task_reminder, silent_turn_reminder, prompt_snapshot, session_context,
  credential_org, model, auto_mode, remote_session_change,
  edited_text_file` attachments; `api-request*, cost-state,
  file-history-*, queue-operation, tools-used, custom-title, mode, …`
  top-level types; `system` subtypes `turn_duration`, `bridge_status`,
  `informational`.
- `GET /chains` → `{"chains": [{"code", "self", "members"}]}`. Grouping
  ported from `aatilis_ops/tools/claude-sessions/role_addr.py`'s regex and
  `DEAD = {stopped, failed}`, generalised to find every chain at once. For
  each chain's live self (largest `M<n>` whose state isn't `stopped`/
  `failed`), also includes `respawnFlags` read from that session's own
  `state.json` — the exact flags a successor must copy verbatim
  (DESIGN.md §۴-۱ step ۲) — so **card 30 reuses this module
  (`lib/chains.js`) instead of reimplementing the grouping**, per the
  card's `must:`.

## `GET /sessions/:station/:short/subagents` (card SMO-M35/E)

🔴 Measured: `claude agents --json --all` never lists subagents (157 real
rows surveyed, all `kind: "background"`, no parent field) — the only
source is the session's own transcript. Same posture as `GET .../tasks`:
no unlock header, generic read rate bucket, always `200`.

`{"subagents": [{"id", "agentId", "title", "type", "model", "status", "summary", "at"}]}`.
`id` is `agentId` when known, else the `Agent` tool_use's own id (never
dropped). `title` is always the tool call's `description` — **never**
`prompt` (kilobyte-sized, must never reach the response). `status` is
`"running" | "completed" | "failed"` (default `"running"`; a `tool_result`
with `is_error: true` or a `<task-notification>`'s own `<status>` decide
otherwise). `summary` truncated to ~200 chars. Capped at the last ~50
entries, oldest first. See `lib/subagents.js`'s own header for the exact
measured transcript shapes (`Agent` tool_use, its `toolUseResult`, and the
`<task-notification>` turn) this is derived from.

## Write verb: `interrupt`, and `message`'s `mode` (card SMO-M35/A)

`POST /sessions/:station/:short/interrupt`, no required body. Unlock class
`write` (same as `message`), same `validateStationAndShort` + write
rate-limit guards as `stop`, and the SAME `${station}/${short}` attach lock
`message`/`answer` already share. Sends `esc` into the target's own
`claude attach` pty (`lib/interrupt.js`'s `interruptSession`) to stop the
CURRENT turn WITHOUT ending the session — unlike `stop`. Refuses `409
question_open` if an `AskUserQuestion` is open (untested there, and there is
no running turn to interrupt in the first place). Response:
`{"ok": boolean, "evidence": "state_left_working"|"interrupt_turn"|"no_evidence", "error"?}`.

🔴 Whether a single `esc` is enough to interrupt a turn (vs. needing two) is
flagged, not measured — this card's worker could not drive a live session
(no-live-flow rule); `lib/interrupt.js`'s own header has the detail and the
one line to change if Saeed's nightly run on 3019 finds it insufficient.

`POST /sessions/.../message` gains an optional body field `mode: "wait" |
"urgent"` (default/invalid → `"wait"`, today's behaviour, unchanged).
`"urgent"` calls `interruptSession` first (same lock, before typing); a
successful interrupt narrows `pollForDeliveryEvidence`'s window back to the
normal one (the target is no longer mid-turn); a FAILED interrupt does not
block the send — the text is still typed and the response's `interrupt`
field reports the failure, never a `502`. Wire contract:
`{"delivered": boolean, "evidence": string, "queued": boolean, "interrupt"?: {"ok": boolean, "evidence": string}}`
— `interrupt` is present only when `mode: "urgent"` was requested.

Also new: `pollForDeliveryEvidence` (`lib/messenger.js`) now accepts a
THIRD evidence kind, `"queued_seen"` (`lib/transcript.js`'s
`tailQueuedPrompts`) — a message typed while the target is mid-turn can be
absorbed into the running turn as a system-reminder and never becomes its
own `type: "user"` transcript line (`"reason":"absorbed_mid_turn"`,
confirmed on a real transcript); `tailQueuedPrompts` reads the
`queued_command` attachment / `queue-operation` lines the CLI writes
instead, so that case is still provable delivery, not a 30-second timeout
followed by a guess.

## Write verb: `wake` (card 47)

`POST /sessions/:station/:short/wake`, body `{ "confirmNoProcess"?: boolean }`
only — no flag, name, model, or `cwd` ever comes from HTTP. Unlock class
`spawn` — the SAME class `successor` uses; card 47 defines no new unlock
class. Brings back a session that was closed by `stop`, idle-timeout, or a
low-memory retire; it only returns the session, it never sends it a prompt
(sending text is `message`'s job — a verb that did two things would need
two permission paths and two quota buckets).

Nine ordered server-side checks, each its own code: `station`/`short`
pattern (`400`) → unlock class `spawn` (`401`) → write + wake-specific rate
buckets (`429`) → a FRESH `claude agents --json --all` lookup, never the
body (`404 session_not_found`) → 🔴 **never resume a session that is
already alive** (`state === 'working'` or a numeric `pid` → `409
session_running` — `claude --help` is explicit that `--bg --resume` on a
running session starts a COPY, which forks that session's history) →
`state` must be one of `stopped`/`done`/`blocked`/`failed` (`409
not_wakeable`, `state` in the body) → a `blocked` session additionally
needs `confirmNoProcess: true` (`409 needs_confirmation`) → the memory
gate (below, `503 insufficient_memory`) → `state.json`'s `respawnFlags`
must be present and carry `-n` (`409 missing_respawn_flags`, never
guessed).

Command choice, per `~/.claude/CLAUDE.md`'s own "ساخت مدیر بعدی" rule, not
an invention of this card: mode 1 (default, same Linux account) is
`<CLAUDE_RUNNER_BIN> respawn <short>`; mode 2 (fallback, ONLY on a
non-quota non-zero exit from mode 1) is `<bin> --bg --resume <full
sessionId> <...respawnFlags copied verbatim...>`, `cwd` taken from
`state.json`, `sessionId` taken from the fresh session listing (never from
`short`). Both are a fixed argv array, never `shell: true`. A spawn that
exceeds `wakeSpawnTimeoutMs` (20s) is killed and reported `502`; a quota
exhaustion (`detectQuotaExhaustion`, checked on stdout AND stderr) is
reported `502 station_quota_exhausted` with the same structured `quota`
shape `successor` uses.

**Evidence, not a claim:** a `0`-exit spawn is not proof the session came
back. After a successful spawn, this handler polls a FRESH
`listAllSessions` (and the job's `state.json`) for up to
`wakeEvidencePollTimeoutMs` (20s) for either a numeric `pid` or a `state`
that moved away from both its original value and the two terminal values
— only then does it answer `{"woken": true, "state", "pid"}`. Otherwise
`{"woken": false, "reason"}`, still `200` (the spawn itself did not
error — whether the session actually came up in time is a separate,
evidence-based fact, same posture as the messenger's own delivery-polling
in card 30).

🔴 **The memory gate.** `lib/mem-gate.js`'s `memAvailableMb()` is ported
verbatim from `services/transcriber/server.js`'s own `MemAvailable`-from-
`/proc/meminfo` reader — never `os.freemem()`, which lies on an LXC. Below
`config.wakeMinAvailableMb` (or unreadable) → `503 insufficient_memory`
with the real `availableMb`/`requiredMb`, checked BEFORE any spawn.
**Measured, not guessed** (1405/08/04, this dev LXC, 20GB/no swap): woke a
real throwaway session and sampled `/proc/<pid>/status`'s `VmHWM` every 2s
for 60s — peak RSS **251MB**. The suggested starting value of **1024MB**
stands (see `config.js`'s own comment): it is already well above the
measured peak, and the gate's real job is protecting a DIFFERENT
manager's `next dev` (0.5–3.5GB, per the repo's own `AGENTS.md`) from an
OOM-kill on this swapless, shared host — not just covering the wake's own
footprint.

Two independent rate buckets, per user (`wakeLimitPerMinute: 2`,
`wakeLimitPerDay: 5`), on top of the existing generic write bucket —
`lib/rate-limit.js`'s `wakesPerMinute`/`wakesPerDay`, separate
`SlidingWindowLimiter` instances from `messagesPerDay`/`successorsPerDay`.
`wake` spends Saeed's own account quota exactly like `successor` does; the
1405/07/18 incident (concurrent workers hammering spawn-shaped calls and
dying on 429s) is the shape this guards against.

## 🔴 Hard limits enforced at startup (refuse-to-start, not "start and fail later")

- No `SESSION_CONSOLE_TOKEN` → refuses.
- `SESSION_CONSOLE_TOKEN` equal to `CLAUDE_RUNNER_TOKEN` (when the latter
  happens to be set in this process's env) → refuses, explicit message.
- No/invalid `SESSION_CONSOLE_STATIONS`, or a station dir that doesn't
  exist → refuses.
- No `CLAUDE_RUNNER_BIN`, or not executable (`X_OK`) → refuses.
- `SESSION_CONSOLE_HOST` set to anything but a loopback address → refuses.

## No argv/flag ever comes from HTTP

`station` is a closed-vocabulary key into the server-side `Map` built from
`SESSION_CONSOLE_STATIONS` (regex `^[a-z][a-z0-9_-]{0,31}$`, and it must
also actually be a configured key — an unknown-but-well-formed station is
still `400`). `short` is `^[0-9a-f]{8}$`. Both are validated BEFORE any
filesystem call — a malformed value never reaches `path.join`, let alone
`fs.readdir`/`ls` (verified: nothing in the server log after a traversal
attempt, see Acceptance test item 4 below). Every path built from a
validated segment is additionally re-checked with `path.resolve` to stay
under the station's own `CLAUDE_CONFIG_DIR` (`lib/path-guard.js`) — two
independent layers, not one. The one `spawn()` call site
(`lib/claude-cli.js`) always passes a fixed argv array
(`['agents','--json','--all']`); grep evidence below.

```
$ grep -rn "shell" --include='*.js' .
server.js:20: * shell inheritance (see lib/claude-cli.js's own comment).
server.js:28: * No argv, no flag, no shell command is EVER built from an HTTP input.
server.js:34: * called with a fixed argv array (lib/claude-cli.js) — never `shell: true`,
lib/chains.js:17: * from `listAllSessions` (so it never re-shells out to `claude agents`)
lib/claude-cli.js:10: * launching shell on this machine already exports a global
lib/claude-cli.js:15: * `spawn` is called with an argv array, never `shell: true`, never a
# every hit is a COMMENT explaining the absence; `shell: true` is never
# actually passed as an option anywhere.

$ grep -rn "spawn(" --include='*.js' .
lib/claude-cli.js:28:      child = spawn(claudeBin, ['agents', '--json', '--all'], {
# the only spawn() call site in the service: fixed argv array, no string
# concatenation, `env` object built from a spread + one explicit key.

$ grep -rn "execSync\|child_process.exec(" --include='*.js' .
(no matches)
```

## Running it

```bash
cd services/session-console
SESSION_CONSOLE_TOKEN=t-dev \
SESSION_CONSOLE_STATIONS=saeed=/home/saeed/.claude,redman=/home/saeed/.claude-redman,zeynali=/home/saeed/.claude-zeynali \
CLAUDE_RUNNER_BIN=/usr/local/bin/claude \
  node server.js
```

`scripts/start.sh` wraps this with a pidfile/logfile and "refuse to start a
second listener if the port is already bound" (adapted from
`claude-runner/scripts/start-stations.sh`'s pattern — this service is ONE
process covering all three stations via `SESSION_CONSOLE_STATIONS`, unlike
claude-runner's three separate per-station processes, so there is no
`STATIONS=(...)` array here, just one instance to start).

**Left NOT running at the end of this card** — activation (systemd unit,
the nft/WireGuard gate DESIGN.md §۳ threat T1 requires before this may ever
answer a real request) is the office-server session's job, same convention
as `claude-runner`.

## نمونه به‌ازای کاربر لینوکس (card 59)

### چرا یک نمونه کافی نیست

کنسول saeed برای `claude agents --json --all` سه config-dir زیر `/home/saeed`
را می‌بیند — چون هر سه متعلق به uid 1000 است و از همان فرآیند قابل خواندن‌اند.
کنسول tech01 باید config-dir های `/home/tech01/.claude-saeed` و
`/home/tech01/.claude` را ببیند — هر دو زیر uid 1001 (خانه‌ی tech01 مود 0700 است).
یک نمونه‌ی واحد که زیر uid 1000 اجرا می‌شود از این مسیرها خوانده نمی‌تواند؛
یک نمونه‌ی واحد که زیر uid 1001 اجرا می‌شود config-dir های saeed را از دست
می‌دهد. تنها راه: **یک نمونه‌ی جداگانه per کاربر لینوکس، با `User=` همان کاربر در
یونیت systemd**.

دلیل دوم: توکن. هر نمونه توکن مخصوص خودش را دارد (env فرآیند، uid خودش؛
`/proc/self/environ` خودش). توکن مشترک بین دو نمونه = دادن دسترسی به سشن‌های
مدیرهای saeed به کاربر tech01.

### جدول نمونه‌ها

| کاربر لینوکس | پورت | `SESSION_CONSOLE_INSTANCE` | ایستگاه‌ها |
|---|---|---|---|
| saeed | 4033 | `default` | saeed, redman, zeynali |
| tech01 | 4043 | `tech01` | tech01 (`/home/tech01/.claude-saeed`), tech01-redman (`/home/tech01/.claude`) |
| sec01 | 4045 | `sec01` | رزرو — **خارج از این فاز** |

ردیف اول (tech01 در ستون ایستگاه‌ها): حساب saeed که tech01 با آن وارد شده
(SMO-M21). ردیف دوم (tech01-redman): حساب redman که کار امروزش (بازار/onboarding)
روی آن است. هر دو زیر uid 1001 اجرا می‌شوند — به همین دلیل نمونه‌ی مستقل لازم است.

برای پذیرش هر ردیف از این جدول: `curl -s -o /dev/null -w '%{http_code}' 127.0.0.1:<port>/sessions` بدون توکن ⇒ `401` (نه `/health` — این سرویس مسیر `/health` ندارد).

### تغییر نام pidfile (توجه اپراتور)

پیش از card 59، `start.sh` مسیر ثابت `.runtime/session-console.pid` می‌ساخت.
پس از card 59، مسیر `.runtime/session-console-<INSTANCE>.pid` است (برای نمونه‌ی
پیش‌فرض: `.runtime/session-console-default.pid`). اگر `session-console.pid` روی
دیسک موجود بود **پاک نکنید** — pidfile قدیمی فقط تا restart بعدی سرویس اهمیت
دارد؛ پس از restart، سرویس pidfile جدید می‌سازد.

### یونیت systemd

نوشتن یونیت systemd برای نمونه‌ی tech01 کار CORE است، نه این کارت.
ارجاع: `docs/smart-org/tasks/chat/CORE-REQ-PERUSER.md`.

### گزینه‌ی ۱ (تصمیم ۲۰-ج): همه‌ی فعل‌ها با unlock ی OTP + دستگاه

کنسول tech01 همه‌ی فعل‌های نوشتن (message/stop/successor/wake) را دارد، با
unlock class OTP + دستگاه — همان‌طور که کنسول saeed دارد. پیاده‌سازی این
unlock کار کارت ۶۲ است.

## Acceptance test (card 27's seven `test:` items) — run on the host, 2026-10-15

All seven run against the real binary (`/usr/local/bin/claude`) and the
three real stations (`saeed`, `redman`, `zeynali`), on this dev LXC, as the
card requires ("روی هاست است، نه کانتینر").

1. **No `Authorization` header → `401`, no body.**
   `curl -i http://127.0.0.1:4033/sessions` → `HTTP/1.1 401 Unauthorized`,
   `size_download=0`. PASS.

2. **`GET /sessions` with token → JSON with ≥1 session from all three
   stations; compared against a manual `claude agents --json --all` for
   the same `CLAUDE_CONFIG_DIR`.**
   Result: `saeed` 25 rows, `redman` 11 rows, `zeynali` 11 rows, 0 error
   rows. Stripping this service's own added fields (`station`, `detail`,
   `tokens`) from the `zeynali` rows and comparing against
   `CLAUDE_CONFIG_DIR=/home/saeed/.claude-zeynali claude agents --json
   --all` sorted by `sessionId`: **byte-identical, 11 of 11.** PASS.

3. **`timeline?offset=0` on a live session → NDJSON; 10s later with the
   returned offset → only new lines.**
   Used session `zeynali/e0da25aa` (a real, actively-`working` manager
   session). `offset=2497` → 4 lines returned, `X-Session-Console-Next-
   Offset: 3037`; the 4 returned lines are byte-identical to
   `tail -c +2498 jobs/e0da25aa/timeline.jsonl`. Immediately re-querying
   with `offset=3037` → 0 lines, same next-offset (nothing new yet, as
   expected: delta, not duplicate). PASS.

4. **`station=../../etc`, `short=../../..` (url-encoded so each survives
   as one path segment) → `400`, and no `ls` of anything outside
   `CLAUDE_CONFIG_DIR` in the log.**
   Both the `timeline` and `transcript` routes returned
   `{"error":"invalid_station"}` at `400`. Server log for the whole run
   contains only the one startup line — no traversal attempt reaches any
   `fs` call, because `station`/`short` are regex-checked before `path.join`
   is ever invoked. PASS.

5. **State file `off` → all routes `503`.**
   Tested all 5 routes (`/stations`, `/sessions`, `.../timeline`,
   `.../transcript`, `/chains` — one more than the card's literal four) plus
   an unauthenticated request while off: every one `503
   {"error":"console_disabled"}`, including the unauthenticated case (kill
   switch checked before auth, by design). Removing the file brought it
   straight back to `200`. PASS.

6. **`ss -ltn | grep 4033` → only `127.0.0.1:4033`.**
   `LISTEN 0 511 127.0.0.1:4033 0.0.0.0:*` — one line, loopback only. PASS.

7. **No `SESSION_CONSOLE_TOKEN` → does not start; token equal to
   `CLAUDE_RUNNER_TOKEN` → does not start.**
   Both refuse with an explicit message and exit code 1 (`fail()`). Also
   verified (not in the card's literal list, but the same hard limit):
   `SESSION_CONSOLE_HOST=0.0.0.0` and `SESSION_CONSOLE_HOST=172.17.0.1`
   both refuse to start too. PASS.

`/chains` was additionally exercised live (not one of the seven, but worth
recording): it correctly found the real `SMO` chain across all three
stations — `self` = this very card's manager session (`SMO-M12`, station
`zeynali`), 7 members down to `SMO-M5` across `zeynali`/`redman`/`saeed` —
and the real `NET`/`ORG` chains, with `respawnFlags` present on each
chain's live self, read straight from that session's own `state.json`.

## 🔴 Message-path measurement (card's gate before card 30 is written)

Per the card: before card 30 (which builds the `message`/`stop`/successor
write verbs on this same "messenger" pattern) can be written, this card has
to measure — not assume — that a short headless `claude -p` session with
only `ListAgents`/`SendMessage` in its tool allow-list can actually get a
message INTO a live background session, not just have the tool call itself
return `"success"`.

**Method:** created one throwaway background session on station `zeynali`
(`CLAUDE_CONFIG_DIR=/home/saeed/.claude-zeynali`), named
`test — session-console probe (card 27)` (`--permission-mode default`, to
match the messenger's own mode — AGENT_ORG §۶-۱: delivery requires same
user AND same permission mode). Let it finish its trivial first turn
(→ `state: done`, idle). Then ran, from the SAME station:

```
claude -p 'Use the SendMessage tool to send the exact text "PROBE_RECEIVED_<ts>" to the session named exactly: test — session-console probe (card 27). ...' \
  --tools ListAgents,SendMessage --permission-mode default --max-budget-usd 0.10 --output-format text
```

**Result: the message arrived and was processed — not just accepted.**

- The messenger's `SendMessage` call returned
  `{"success":true,...,"msg_id":"4d9ae422-..."}` — but note its own hedge in
  the response text: *"in that session's inbox, not yet read by its
  Claude ... if that session holds it (usually a different permission mode)
  or refuses it"*. This is exactly why the tool-call return value alone was
  **not** trusted as proof (the card is explicit: "ابزار... هست؛ خودِ
  رسیدن پیام... سنجیده نشد").
- The target session's own transcript
  (`projects/-home-saeed-projects-atlas-platform/166b691b-....jsonl`) shows
  a `queue-operation: enqueue` entry at `07:36:40.455Z`, followed by a real
  new `user` turn at `07:36:40.468Z` wrapping the message in a
  `<cross-session-message from="uds:/run/user/1000/cc-socks/...">` envelope,
  and a real new `assistant` reply at `07:36:43.608Z` that correctly quotes
  the exact probe token back.
- `jobs/166b691b/state.json` and `timeline.jsonl` were updated to match
  (`detail: "probe from atlas-platform-ff received; no action taken"`) —
  i.e. the SAME files `GET /sessions`/`/timeline` read picked up the
  change.

**Number for the README, as the card asks:** enqueue-to-processed-reply
latency ≈ **3.14 seconds** (`07:36:40.455Z` → `07:36:43.608Z`) for one
headless-messenger round trip on an idle target session on the same
machine. The whole `claude -p` messenger invocation (spawn + tool call +
exit) took **7 seconds** wall-clock.

**Caveat worth recording:** the target session's `claude agents --json
--all` `state` field did NOT visibly sit at `"working"` during any of my
~2-second polls — it read `"done"` before, and `"done"` again after, the
whole exchange happened inside one poll gap. So "watch `state` flip
`idle → working`" (DESIGN.md §۴-۱'s suggested UI signal) is **not
reliable at human/UI polling granularity** for a fast exchange on an idle
target; the transcript/`state.json` content (`detail`, the new
`output.result`) is the only confirmation that is reliable at this speed.
Card 30/28 should design the UI's "message sent" feedback around content
change (new `detail`/new transcript tail), not a `state` transition alone.

**Conclusion: the messenger pattern works. No PTY fallback is needed; card
30 can proceed as designed.**

Throwaway session `166b691b` was stopped (`claude stop 166b691b`,
confirmed: process gone, no `pid` field in the next listing) immediately
after this measurement. No other session on any station was touched,
messaged, or stopped.
