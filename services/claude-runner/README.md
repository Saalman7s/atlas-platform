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
firewall rule, no WireGuard config here — that is the «مدیر — سرور دفتر» session's
job (card 7 of this pack writes the handoff doc). This README is step zero for
that session: the four env vars, the port, and the decisions it still has to make.

## Env vars

| var | required | default | meaning |
|---|---|---|---|
| `CLAUDE_RUNNER_BIN` | yes, no default | — | Path to an executable `claude` binary. Saeed settled this on ۱۴۰۵/۰۷/۲۱ (HANDOFF.md, «تصمیم‌های تازه‌ی سعید» decision ۳): the native, self-updating CLI, already logged in with Saeed's Pro account — not the Desktop-bundled binary this file previously pointed at. **Corrected by card ۱۸** (card ۷ had already flagged this as stale): `~/.local/bin/claude` does **not** exist on this LXC; the real path, verified ۱۴۰۵/۰۷/۲۲, is `CLAUDE_RUNNER_BIN=/usr/local/bin/claude` (→ `/opt/claude/current/claude`, the same binary the agent farm uses). The service still refuses to start — not "starts and fails on first request" — if this is unset or not executable, because the correct binary is a per-machine fact, not something this repo can hard-code: never hard-code a path here or glob a version directory. |
| `CLAUDE_RUNNER_TOKEN` | yes, no default | — | Shared secret. The gateway (and only the gateway) sends `Authorization: Bearer <token>`; compared with `crypto.timingSafeEqual`. No token or a wrong one → `401` with no body detail. There is no other auth mode and no user identity in this service — the "route 1 is Saeed-only" rule lives in the gateway (pack card 3), which checks the caller's `subjectRef` against `AI_HUB_OWNER_SUBJECT`. |
| `CLAUDE_RUNNER_HOST` | no | `127.0.0.1` | Bind address. **The safe default is deliberate** — route 1 is dev-LXC-only by design (plan §۱, layer ۳ of three: "the runner only listens on the office LAN/WireGuard"). Widening this to the office LAN/WireGuard is the deploying session's decision, not this card's. |
| `CLAUDE_RUNNER_PORT` | no | `4030` | Not in the original spec (which only names the port, not an env var for it) — added so a second, test-only instance can bind elsewhere (e.g. `4031`) without moving the documented default. Verified free on this machine as of 1405/07/18: not in `docker-compose.dev.yml`, nothing listening, no mention in the repo. |
| `CLAUDE_CONFIG_DIR` | **yes (card 18)** | — | Which Claude Code account this instance's spawned `claude` logs in as. Required and refused-at-startup like `CLAUDE_RUNNER_BIN`/`TOKEN` above — see `server.js`'s own comment for why this must never be left to shell inheritance. Three stations exist on this LXC: `saeed` → `/home/saeed/.claude` (port `4030`), `redman` → `/home/saeed/.claude-redman` (port `4031`), **`zeynali` → `/home/saeed/.claude-zeynali` (port `4032`, card 21)** — all CLI config dirs (NOT the Desktop data dirs `aatilis_ops/tools/claude-station/stations.json` lists). `scripts/start-stations.sh` starts all three from one data-driven list (not one hand-copied block per station — adding a fourth station is one line in that script's `STATIONS` array). |

`cwd`, the tool allow-list and `--permission-mode` are **not** env vars — they come
from `config.js` in this directory, with a deliberately minimal default (this
service's own directory, Claude Code's own most conservative `permissionMode`,
no `--allowedTools`). Open question ۳ in the pack ("route 1's tool allow-list,
`cwd` and `--permission-mode`") is unanswered; `config.js` has the full reasoning
and is the file to edit once Saeed answers it — `server.js` should not need to
change.

## Three things the deploying session must decide

1. **Bind address.** Stays `127.0.0.1` until someone deliberately widens it to
   the office LAN/WireGuard interface. That is a one-line env change here, but
   the decision — and the firewall rule that has to go with it — belongs to the
   office-server session.
2. **Autostart.** Nothing in this card starts this service on boot or keeps it
   running (no systemd unit, no process manager). Whether and how it autostarts
   on `dev` is the deploying session's call.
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
