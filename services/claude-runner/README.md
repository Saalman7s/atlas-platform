# claude-runner

Route 1 of the ai-hub gateway (`docs/smart-org/features/CHAT_GATEWAY_PLAN.md` §۱,
decision چ‌ت۳). A ~200-line `node:http` + `node:child_process` service that spawns
`claude -p <prompt> --output-format stream-json --verbose [--resume <sessionId>]`
and streams its stdout lines back as-is. No database, no Prisma, no Redis — the
in-flight slot is one boolean in memory. Concurrency is pinned at 1 because this
binary runs under Saeed's own Pro-account login, so every run here spends the
same subscription quota the manager/worker agent farm draws from — not a quota
pool dedicated to route 1 (HANDOFF.md, «تصمیم‌های تازه‌ی سعید» decision ۳).

**This card ends at "runs locally" on this LXC (`dev`).** No systemd unit, no
Linux user and no firewall/WireGuard config are created by anything in this
directory — those are «مدیر — سرور دفتر»'s job. They are **already done** for
the three owner stations: all three now run as systemd **user** units
`claude-runner@{saeed,redman,zeynali}` (installed by
`scripts/dev-claude-runner-install.sh`, documented in office-server ops doc
`aatilis_ops/اسناد/فنی/سرور دفتر/docs/02-services/claude-runner.md` — CORE-M21).
Each instance's token lives in `~/.config/claude-runner/token.env` (600, never
in the unit file); **rotating it means editing the `CLAUDE_RUNNER_TOKEN` line in
`services/ai-print-api/.env` and re-running the install script**, not editing a
unit. See "پروفایل کارمند" below for a new staff instance, which still needs
its own unit added the same way — this file only ever documents the env vars,
never creates the unit.

## Env vars

| var | required | default | meaning |
|---|---|---|---|
| `CLAUDE_RUNNER_BIN` | yes, no default | — | Path to an executable `claude` binary. Saeed settled this on ۱۴۰۵/۰۷/۲۱ (HANDOFF.md, «تصمیم‌های تازه‌ی سعید» decision ۳): the native, self-updating CLI, already logged in with Saeed's Pro account — not the Desktop-bundled binary this file previously pointed at. **Corrected by card ۱۸** (card ۷ had already flagged this as stale): `~/.local/bin/claude` does **not** exist on this LXC; the real path, verified ۱۴۰۵/۰۷/۲۲, is `CLAUDE_RUNNER_BIN=/usr/local/bin/claude` (→ `/opt/claude/current/claude`, the same binary the agent farm uses). The service still refuses to start — not "starts and fails on first request" — if this is unset or not executable, because the correct binary is a per-machine fact, not something this repo can hard-code: never hard-code a path here or glob a version directory. |
| `CLAUDE_RUNNER_TOKEN` | yes, no default | — | Shared secret. The gateway (and only the gateway) sends `Authorization: Bearer <token>`; compared with `crypto.timingSafeEqual`. No token or a wrong one → `401` with no body detail. There is no other auth mode and no user identity in this service — the "route 1 is Saeed-only" rule lives in the gateway (pack card 3), which checks the caller's `subjectRef` against `AI_HUB_OWNER_SUBJECT`. |
| `CLAUDE_RUNNER_HOST` | no | `127.0.0.1` | Bind address. **The safe default is deliberate** — route 1 is dev-LXC-only by design (plan §۱, layer ۳ of three: "the runner only listens on the office LAN/WireGuard"). Widening this to the office LAN/WireGuard is the deploying session's decision, not this card's. |
| `CLAUDE_RUNNER_PORT` | no | `4030` | Not in the original spec (which only names the port, not an env var for it) — added so a second, test-only instance can bind elsewhere (e.g. `4031`) without moving the documented default. Verified free on this machine as of 1405/07/18: not in `docker-compose.dev.yml`, nothing listening, no mention in the repo. |
| `CLAUDE_CONFIG_DIR` | **yes (card 18)** | — | Which Claude Code account this instance's spawned `claude` logs in as. Required and refused-at-startup like `CLAUDE_RUNNER_BIN`/`TOKEN` above — see `server.js`'s own comment for why this must never be left to shell inheritance. Three stations exist on this LXC: `saeed` → `/home/saeed/.claude` (port `4030`), `redman` → `/home/saeed/.claude-redman` (port `4031`), **`zeynali` → `/home/saeed/.claude-zeynali` (port `4032`, card 21)** — all CLI config dirs (NOT the Desktop data dirs `aatilis_ops/tools/claude-station/stations.json` lists). `scripts/start-stations.sh` is no longer needed for these three (the systemd units above replaced it; it still exists and refuses to start a station whose port is already bound). |
| `CLAUDE_RUNNER_PROFILE` | no (card 32) | `owner` | `owner` (today's behaviour, unchanged — `cwd`/tools/`--permission-mode` still come from `config.js`, see below) or `readonly` (a staff runner — see "پروفایل کارمند"). Any other value refuses to start, with a message naming the bad value — never "start and guess". Resolved in `profiles.js`, deliberately **not** a branch inside `config.js` (see that file's own header). |
| `CLAUDE_RUNNER_CWD` | only when `CLAUDE_RUNNER_PROFILE=readonly` | — | The employee clone directory this instance's `claude` runs in and is confined to (`--add-dir`). Must exist and must **not** be under `/home/saeed` — either failure refuses to start. Ignored entirely for `owner` (which still uses `config.js`'s `cwd`). |
| `CLAUDE_RUNNER_EGRESS_GUARDED` | only when `CLAUDE_RUNNER_PROFILE=readonly`, literal `yes` | — | States that **this instance's uid** already has the per-uid network-egress guard (card 34) running — the real SSRF boundary for the `WebFetch` the readonly profile turns on (`--restricted` alone would remove it). Anything other than exactly `yes` refuses to start. |
| `CLAUDE_RUNNER_BACKEND` | no | `claude` | `claude` or `gapcode`. With `gapcode`, `CLAUDE_RUNNER_BIN` points at `~/.gapcode/bin/gapcode`, the runner spawns `gapcode exec --json` (resume: `gapcode exec resume <id>`), and `gapcode-backend.js` rewrites its events into the same stream-json lines the gateway already parses. Owner profile runs read-only with `approval_policy=never`; `bypass` uses GapCode's full bypass. `CLAUDE_CONFIG_DIR` is still required but unused; the account is whatever `~/.gapcode` is logged in as. Since ۱۴۰۵/۰۸/۲۳ the `saeed` station (4030) runs on this backend (`~/.config/claude-runner/saeed.env`). |

`cwd`, the tool allow-list and `--permission-mode` for the **owner** profile are
still **not** env vars — they come from `config.js` in this directory, unchanged
by card 32 (`git diff -- services/claude-runner/config.js` is empty), with the
same deliberately minimal default (this service's own directory, Claude Code's
own most conservative `permissionMode`, no `--allowedTools`). Open question ۳ in
the pack ("route 1's tool allow-list, `cwd` and `--permission-mode`") is still
unanswered for the owner profile; `config.js` has the full reasoning and is the
file to edit once Saeed answers it. The **readonly** profile's flags are fixed by
card 32/DESIGN.md directly (not configurable) and live in `profiles.js` instead —
see that file for the full reasoning on why it is a separate module.

## Three things the deploying session must decide

1. **Bind address.** Stays `127.0.0.1` until someone deliberately widens it to
   the office LAN/WireGuard interface. That is a one-line env change here, but
   the decision — and the firewall rule that has to go with it — belongs to the
   office-server session.
2. **Autostart.** Done for the three owner stations (see the top of this file):
   systemd **user** units `claude-runner@{saeed,redman,zeynali}`, `WantedBy=
   default.target` with linger on, so they come up with the LXC's own boot —
   office-server ops doc `aatilis_ops/اسناد/فنی/سرور دفتر/docs/02-services/
   claude-runner.md` (CORE-M21) has the full detail (`ExecStartPre` waits for
   `docker0`, `Restart=always`, token file, troubleshooting). A **new** staff
   instance (پروفایل کارمند, below) still needs its own unit added the same
   way — nothing in this directory creates one.
3. **Which account's `~/.claude`.** Two Claude accounts are configured on this
   machine (`~/.config/Claude` and `~/.config/Claude-redman`). `CLAUDE_RUNNER_BIN`
   only names the binary; which account's credentials it runs under follows from
   *how the process is launched* (its `HOME`/config dir), which this service does
   not control. Card ۱۰ of phase-0 and this plan both assume Saeed's own account
   — confirm that before wiring this into anything that spends real quota.

## Running it

```bash
cd services/claude-runner
CLAUDE_RUNNER_TOKEN=t-dev CLAUDE_CONFIG_DIR=/tmp/claude-runner-plumbing-test \
  CLAUDE_RUNNER_BIN="$PWD/__checks__/fake-claude.sh" node server.js
```

See `__checks__/fake-claude.sh` for the stub used in every test case except the
one that must hit the real binary (it spends shared subscription quota — see the
file header in `server.js`). `CLAUDE_CONFIG_DIR` is required (card 18) even for
the stub, which never reads it — any value, including a directory that doesn't
exist, satisfies the startup check.

## Running all real stations (card 18, extended by card 21)

```bash
CLAUDE_RUNNER_TOKEN=<gateway shared secret> CLAUDE_RUNNER_BIN=/usr/local/bin/claude \
  CLAUDE_RUNNER_HOST=172.17.0.1 services/claude-runner/scripts/start-stations.sh
```

Starts three instances in the background, from one data-driven list in the script
(`STATIONS=(...)`, not a hand-copied block per account): `saeed` on `4030`
(`CLAUDE_CONFIG_DIR=/home/saeed/.claude`), `redman` on `4031`
(`CLAUDE_CONFIG_DIR=/home/saeed/.claude-redman`), and `zeynali` on `4032`
(`CLAUDE_CONFIG_DIR=/home/saeed/.claude-zeynali`, card 21) — all against the real
`CLAUDE_RUNNER_BIN`. Refuses to start an instance whose port is already bound
(does not kill/replace it), and one station failing to start no longer prevents
the others in the list from being attempted (card 21 fix). Logs go to
`services/claude-runner/.runtime/<station>.log`; PIDs to `.runtime/<station>.pid`.
Stop with `kill "$(cat services/claude-runner/.runtime/<station>.pid)"`.

## Quota-exhausted stations (card 21)

The CLI's own "session limit" failure (observed on redman, 1405/07/22: `You've
hit your session limit · resets 8:50pm (Asia/Tehran)`, exit code `1`) prints on
the child's **stderr**, never as a stdout `result` line — before card 21 the
adapter therefore saw nothing for it at all and reported a generic "stream ended
without a result event". This file now buffers the child's stderr and, once the
process closes, forwards it as one synthetic NDJSON line
(`{"type":"claude_runner_stderr","text":"..."}`) appended to the SAME response
body — still a dumb pipe: `services/ai-print-api/src/aihub/adapters/claude-runner/
stream-json.ts` is what decides whether that text means "quota exhausted" (and, if
parseable, extracts the reset time), never this file. The runner's own `busy` flag
releases unconditionally in `child.on('close')` regardless of the exit code — see
`__checks__/busy-release.check.sh` for the forced-failure repro that proves this.

## پروفایل کارمند (card 32)

`CLAUDE_RUNNER_PROFILE=readonly` is a **second**, additive branch of this same
service — the owner profile (`config.js`, three live stations above) is byte-
for-byte unchanged. It gives `claude`:

```
--restricted --tools Read,Glob,Grep,WebSearch,WebFetch --permission-mode default
--permission-prompts none --add-dir <CLAUDE_RUNNER_CWD> --strict-mcp-config
```

`--restricted` is the spine (DESIGN.md §۱ decision ۵), not `--tools`: it removes
command-execution tools and (by default) `WebFetch`, confines file tools to the
working directories, ignores user/project/local settings files, and rejects
`bypassPermissions` — none of which a hand-picked `--tools` list alone gives.
`WebFetch` is named explicitly in `--tools` because `--restricted` would
otherwise strip it, and Saeed turned it on deliberately (answer B3) — see the
comment in `profiles.js`, which is the one source of truth for these flags; this
block is illustrative, not configuration.

🔴 **The SSRF boundary is the network, not this tool list** (DESIGN.md §۴ S3).
`CLAUDE_RUNNER_EGRESS_GUARDED=yes` is this service's own hard requirement that
the per-uid egress guard (card 34) already runs for this instance's uid before
it will start at all — on this dev LXC that guard **exists**:
`dev-egress-guard.service` / `/etc/dev-egress-guard.conf` blocks uid `1001`
(`tech01`) from the private ranges, the metadata address and `:8006` (office
server CORE-M22). A new staff uid needs its own `uid <n>` line added there
first — ask «مدیر — سرور دفتر», this directory has no access to `/etc`.

**Per-instance env**, one systemd unit per employee (same pattern as the three
owner stations — `claude-runner@<name>`, added by the office-server session,
never by anything in this directory):

| instance | port | `CLAUDE_CONFIG_DIR` | account | `CLAUDE_RUNNER_CWD` | `CLAUDE_RUNNER_EGRESS_GUARDED` |
|---|---|---|---|---|---|
| `tech01` (uid `1001`) | `4034` | `/home/tech01/.claude` | **redman** (سرور دفتر CORE-M22) | `/srv/claude/tech01/atlas-platform` | `yes` (`dev-egress-guard.service` already covers uid `1001`) |
| کارمند دوم (۰۲، منشی) — نام کاربری هنوز تعیین نشده | `4035` | `/home/<tech0X>/.claude` | تعیین نشده | `/srv/claude/<tech0X>/ops-sales` (DESIGN.md §۵ — مخزن جدا، نه کلون `atlas-platform`) | `yes` — فقط بعد از افزودن `uid <n>` ی این کاربر به `/etc/dev-egress-guard.conf` |

Both ports (`4034`, `4035`) were measured free on this LXC as of card 32 (not in
`docker-compose.dev.yml`, nothing listening, no mention in the repo) — same
verification `CLAUDE_RUNNER_PORT`'s own entry above describes for `4030`.

This file (`README.md`) and `profiles.js` are the full extent of what card 32
owns: the env-var contract and the flags. **Creating the `tech0X` Linux user,
its clone under `/srv/claude/`, its `~/.claude` login, its systemd unit, and the
`/etc/dev-egress-guard.conf` line are all «مدیر — سرور دفتر»'s job** (DESIGN.md
§۷, the interface table) — nothing in this directory does any of that.

Proof the flags above are exactly what gets spawned, for both profiles, with no
real `claude` binary and no network: `__checks__/profile-readonly.check.sh`
(uses `__checks__/fake-claude-print-args.sh`, which just echoes its own argv).

## پروفایل bypass (card 58)

`CLAUDE_RUNNER_PROFILE=bypass` is the per-user-panel-access profile (decision
۲۰, `PACK.md` «تصمیم‌های سعید ۱۴۰۵/۰۸/۰۹»): a panel user gets full device and
station access on **their own linux user only**, with `bypassPermissions` —
never `owner`'s access to anyone else's. It gives `claude`:

```
--permission-mode bypassPermissions --permission-prompts none
--add-dir <CLAUDE_RUNNER_CWD> --strict-mcp-config
--append-system-prompt <contents of route-one-instructions.md>
```

No `--restricted`, no `--tools` — unlike `readonly` above, `bypass` does not
narrow the tool list at all; `Bash`, `WebFetch`, everything the CLI has, is
open, in the same breath as `bypassPermissions`. That is deliberate (SMO-M22
question ۱ ⇒ option ۱): the boundary is this process's own **uid**
(`DESIGN-PERUSER.md` §۳ — 0700 homes, no sudo/docker, the port guard, the
`--uid-owner` rule on 4030-4032, and the egress guard below), never a tool
allow-list this profile does not carry. `CLAUDE_RUNNER_EGRESS_GUARDED=yes` is
required for exactly the same reason it is for `readonly`: the per-uid egress
guard (card 34) is the real SSRF/network boundary for the `WebFetch` (and
here, outbound `Bash` traffic) this profile leaves open — missing or any
other value refuses to start.

🔴 **The `CLAUDE.md` trap this card exists to close:** `services/claude-
runner/CLAUDE.md` (decision ۱۹ — never call `AskUserQuestion`, ask in plain
text instead) only loads when `cwd` is this service's own directory. A bypass
instance's `cwd` is the station user's own project directory (e.g.
`/home/tech01/projects`), so that file never loads for it — the panel chat
has no UI for `AskUserQuestion`, so an agent that calls it anyway shows
nothing in the panel. `route-one-instructions.md` (this directory, tracked in
git) carries the identical rule in plain text, with no reference to this
service's own directory; `profiles.js` reads it with `fs.readFileSync` (size-
capped, same pattern `session-console/lib/roles.js` uses for its roles file)
and appends it with `--append-system-prompt <text>` — deliberately **not**
`--append-system-prompt-file <path>` (exists on this CLI, verified, but its
path must be readable by the **child's own uid**, which differs per station
clone; reading the file here, as this process's own uid, removes that
variable). Missing or empty ⇒ refuses to start, never "start without the
rule".

This profile is **not** added to `owner` or `readonly` — both already get
`services/claude-runner/CLAUDE.md` from their own `cwd` today, and changing
that is out of scope (and forbidden — see `profiles.js`'s own comments on
those two functions).

Full reasoning on the guard order, the uid-vs-cwd security boundary, and what
"no human approval in the loop" means for this profile:
`docs/smart-org/features/claude-runner/BYPASS_PROFILE.md`. Proof of the flags
above, for both `bypass` and (unchanged) `owner`, with no real `claude` binary
and no network: `__checks__/profile-bypass.check.sh`.
