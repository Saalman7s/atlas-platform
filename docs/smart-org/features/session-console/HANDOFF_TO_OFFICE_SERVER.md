# Handoff — `services/session-console` deployment

Addressed to the «مدیر — سرور دفتر» session. Card 31 (SMO-M14 chat pack) builds
this doc and makes two mechanical changes to the app (bind-address env and three
`.env.example` keys); it makes **no** deployment change itself — no systemd unit,
no `ssh`, no firewall rule, no WireGuard config, anywhere in this pack. Everything
below is either **verified** (measured by card 31 on LXC 103 `dev`) or explicitly
flagged **assumed**.

> 🔴 **State-file location — learned the hard way (SMO-M14):** the previous
> session-console state file lived in `$CLAUDE_JOB_DIR` (a path like
> `/home/saeed/.claude-zeynali/jobs/8fa9e56e/…`). When that agent job was
> cleaned up the state file disappeared with it. The permanent path
> `/home/saeed/.local/state/smart-org-session-console/state.json` was chosen
> to survive agent lifecycle — this is the XDG state directory for user `saeed`,
> which a systemd `User=saeed` unit inherits automatically. Pass it explicitly
> via `SESSION_CONSOLE_STATE_FILE` so the value is visible in the unit file and
> not buried in `config.js` defaults.

## What these two services are

**`services/session-console`** — a `~500-line node:http` service. It exposes a
small, fixed vocabulary of verbs over `127.0.0.1:4033` (loopback-only, enforced
in `config.js`): list sessions, tail timeline, read transcript, send message,
stop session, spawn successor. The panel calls it over a Bearer token; no other
caller is intended.

**`apps/smart-org`** — a Next.js 16 app on port 3019. Today it binds `*:3019`
(all interfaces), so it is reachable from `192.168.2.0/24`. The systemd unit
proposed below uses `SMART_ORG_HOST=192.168.2.11` to keep LAN access alive while
the nft rule (item 2 below) limits who on LAN can reach it. If the nft rule is not
yet in place before the service starts, omit `SMART_ORG_HOST` from the unit file —
the script then defaults to `127.0.0.1` and only the nft-guarded path reaches it.

## Verified numbers — measured on LXC 103 dev, 1405-07-28

| what | result |
|---|---|
| `ss -ltn \| grep 3019` | `*:3019` — panel binds all interfaces |
| `ss -ltn \| grep 4033` | `127.0.0.1:4033` — console loopback-only |
| runners | `172.17.0.1:4030`, `172.17.0.1:4031`, `172.17.0.1:4032` |
| `ip -br a` — interfaces | `eth0 192.168.2.11/24`; docker bridges; **no WireGuard interface** |
| `/etc/dev-localport-guard.conf` | `9222:9229 1000`, `9230:9239 1001`, `3019:3019 1000 panel`, `4033:4033 1000 session-console` |
| `curl 127.0.0.1:3019/` | `404` (panel responds; 404 = unauthenticated) |
| `curl 192.168.2.11:3019/` | `404` (LAN reachable today) |
| `curl 127.0.0.1:4033/` | `404` (console responds on loopback) |
| console PID (`/proc/…/cmdline`) | `node server.js` via `nohup env …` |
| console state file (active) | `/home/saeed/.local/state/smart-org-session-console/state.json` |
| panel PID (`/proc/…/cmdline`) | `next dev -p 3019` via `nohup` (no `-H` flag in current process) |
| console env vars (names only) | `SESSION_CONSOLE_TOKEN`, `SESSION_CONSOLE_STATIONS`, `CLAUDE_RUNNER_BIN`, `SESSION_CONSOLE_STATE_FILE` |
| panel env vars (from `.env.local`) | `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `SMART_ORG_DATABASE_URL`, `AI_HUB_BASE_URL`, `SMART_ORG_AI_TOKEN_ENC_KEY`, `SMART_ORG_CLAUDE_STATIONS`, `SMART_ORG_OLLAMA_MODELS`, `SESSION_CONSOLE_URL`, `SESSION_CONSOLE_TOKEN`, `SESSION_CONSOLE_ORIGINS` |

> **Assumed, not verified:** whether the office router has any port-forward to
> `192.168.2.11:3019`. This cannot be measured from the LXC. Confirmed (item 3)
> must come from you.

> **WireGuard:** no interface visible on this LXC. If WireGuard terminates
> elsewhere (e.g., on the Proxmox host or a separate VM), the nft rule for item 2
> needs the actual WireGuard subnet added. If WireGuard does not exist yet,
> «dسترسی از بیرون دفتر» is a separate work item, not a rule to write today.

## Six things we need from you

### 1 — `/etc/dev-localport-guard.conf`: two entries already present (SMO-M12)

Both lines are already in the file (verified above):
```
3019:3019 1000 panel
4033:4033 1000 session-console
```

**Why:** loopback is shared between `saeed` (uid 1000) and `tech01` (uid 1001).
Without these entries, `tech01` can reach `127.0.0.1:3019` and `127.0.0.1:4033`
directly. The guard uses `iptables -m owner --uid-owner` to restrict each port
range to one uid. `svc-smart-org` (the future panel uid) must be added when that
user is created — see item 6.

> **SMO-M12 note:** uid `svc-smart-org` must be added to both `3019:3019` and
> `4033:4033` entries once the user exists (CORE-M22, ۰۷/۲۳). Update those two
> lines to `3019:3019 1000 <uid-of-svc-smart-org> panel` and
> `4033:4033 1000 panel` / `4033:4033 1000 <uid-of-svc-smart-org>` as
> appropriate after the `useradd` in item 6.

### 2 — nft rule: restrict `3019` to `192.168.2.0/24` (and WireGuard subnet)

🔴 **This rule must exist before the console is publicly announced or before
`svc-smart-org` unit is started for production use.**

**Why:** `next -H` accepts exactly one host, so binding `192.168.2.11` alone
would break loopback access (health checks, local `curl`). The bind address is
kept flexible via `SMART_ORG_HOST`; the nft rule is the real boundary. From the
internet, port 3019 must never be reachable.

Suggested nft rule (adapt chain/table names to your existing policy):
```
nft add rule inet filter input \
  tcp dport 3019 \
  ip saddr != { 192.168.2.0/24 } \
  drop
```
If WireGuard subnet exists, add it: `ip saddr != { 192.168.2.0/24, 10.x.y.0/24 }`.

> **Assumed:** your nft table/chain structure. Adjust the rule to fit. If you use
> `iptables` instead, the equivalent: `iptables -I INPUT -p tcp --dport 3019 ! -s
> 192.168.2.0/24 -j DROP`.

### 3 — Confirm no port-forward to `192.168.2.11:3019`

We cannot verify this from LXC 103. We need written confirmation that the office
router has no forward to `192.168.2.11:3019` (or `3019` on any WAN interface) and
will not acquire one. One sentence in your session's handoff is enough.

### 4 — Answer: where does WireGuard terminate?

From the LXC: no WireGuard interface (`ip -br a` shows only `eth0` and docker
bridges). If WireGuard terminates on the Proxmox host or elsewhere, tell us:
- the interface name and subnet (for the nft rule in item 2)
- whether `192.168.2.11:3019` is already reachable over WireGuard

If WireGuard does not exist at all, state that — «دسترسی از بیرون دفتر» is then
a separate future work item, not something this card assumed was ready.

### 5 — Systemd units for both services

Both processes are currently running under `nohup` and will not survive an LXC
restart. The units below are ready to paste; nothing in them needs inventing.

**`/etc/systemd/system/smart-org-session-console.service`**
```ini
[Unit]
Description=smart-org session-console (Claude session gateway)
After=network.target

[Service]
Type=simple
User=saeed
WorkingDirectory=/home/saeed/projects/atlas-platform/services/session-console
EnvironmentFile=/etc/atlas/smart-org-session-console.env
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=5s
# stdout/stderr go to journald — no separate log file needed
StandardOutput=journal
StandardError=journal
SyslogIdentifier=smart-org-console

[Install]
WantedBy=multi-user.target
```

**`/etc/systemd/system/smart-org-panel.service`**
```ini
[Unit]
Description=smart-org panel (Next.js)
After=network.target smart-org-session-console.service

[Service]
Type=simple
User=svc-smart-org
WorkingDirectory=/home/saeed/projects/atlas-platform/apps/smart-org
EnvironmentFile=/etc/atlas/smart-org-panel.env
ExecStart=/usr/bin/node node_modules/.bin/next start -p 3019 -H ${SMART_ORG_HOST}
Restart=on-failure
RestartSec=5s
StandardOutput=journal
StandardError=journal
SyslogIdentifier=smart-org-panel
# svc-smart-org needs read on the checkout and write on .next/
ReadWritePaths=/home/saeed/projects/atlas-platform/apps/smart-org/.next

[Install]
WantedBy=multi-user.target
```

**`/etc/atlas/smart-org-session-console.env`** (create this file, mode 0600, owned root or saeed):
```
# Keys — fill in values matching .env.local / your secrets store.
# Never commit values to git.
SESSION_CONSOLE_TOKEN=<secret, ≥32 chars>
SESSION_CONSOLE_STATIONS=saeed=/home/saeed/.claude,redman=/home/saeed/.claude-redman,zeynali=/home/saeed/.claude-zeynali
CLAUDE_RUNNER_BIN=/usr/local/bin/claude
SESSION_CONSOLE_STATE_FILE=/home/saeed/.local/state/smart-org-session-console/state.json
# Optional overrides (config.js defaults shown):
# SESSION_CONSOLE_HOST=127.0.0.1   ← loopback only; do NOT change
# SESSION_CONSOLE_PORT=4033
```

**`/etc/atlas/smart-org-panel.env`** (create this file, mode 0600, owned root or svc-smart-org):
```
# Keys — fill in values matching apps/smart-org/.env.local.
# Never commit values to git.
NEXTAUTH_SECRET=<secret>
NEXTAUTH_URL=http://192.168.2.11:3019
SMART_ORG_DATABASE_URL=<postgresql://…>
AI_HUB_BASE_URL=http://127.0.0.1:4010
SMART_ORG_AI_TOKEN_ENC_KEY=<secret, ≥32 chars>
SMART_ORG_CLAUDE_STATIONS=saeed:ایستگاه سعید,redman:ایستگاه redman,zeynali:ایستگاه zeynali
SMART_ORG_OLLAMA_MODELS=qwen3:8b
SESSION_CONSOLE_URL=http://127.0.0.1:4033
SESSION_CONSOLE_TOKEN=<same secret as SESSION_CONSOLE_TOKEN above>
SESSION_CONSOLE_ORIGINS=http://192.168.2.11:3019
SMART_ORG_HOST=192.168.2.11
```

After writing both files:
```bash
systemctl daemon-reload
systemctl enable smart-org-session-console smart-org-panel
# Stop nohup processes first (confirm PIDs with `ss -ltnp`), then:
systemctl start smart-org-session-console smart-org-panel
systemctl status smart-org-session-console smart-org-panel
```

> **runner units:** today the three runner instances (`4030`/`4031`/`4032`) are
> also not supervised — they will not survive an LXC restart. This is the
> existing tele noted in `HANDOFF.md` for `services/claude-runner`. The same
> `EnvironmentFile` pattern applies; `services/claude-runner/README.md` has the
> env var list. Recommend creating `smart-org-runner@.service` (parametrised by
> station) in the same session.

### 6 — Create `svc-smart-org` and grant filesystem access

**Why:** per Saeed's decision A1 (DESIGN.md §۷), the panel must not run as `saeed`
— an RCE in Next.js would then reach `~/.ssh/claude_agent_ed25519`. `svc-smart-org`
is the boundary. The session-console **stays** on `saeed` because it must read
`/home/saeed/.claude*` (mode 0700, uid 1000 only).

```bash
# Create system user (no login shell, no home dir needed)
useradd --system --no-create-home --shell /usr/sbin/nologin svc-smart-org

# Grant read on checkout (so Next.js can import its own code)
setfacl -R -m u:svc-smart-org:rX /home/saeed/projects/atlas-platform/apps/smart-org
# Grant write on .next/ only (build output and cache)
setfacl -R -m u:svc-smart-org:rwX /home/saeed/projects/atlas-platform/apps/smart-org/.next
# Make ACLs inherit for new files under .next/
setfacl -R -d -m u:svc-smart-org:rwX /home/saeed/projects/atlas-platform/apps/smart-org/.next

# Update dev-localport-guard.conf: add svc-smart-org's uid to panel entry
# (replace 1000 with "1000 <uid-of-svc-smart-org>" in the 3019 line)
UID_SVC=$(id -u svc-smart-org)
sed -i "s/^3019:3019 1000 panel$/3019:3019 1000 ${UID_SVC} panel/" /etc/dev-localport-guard.conf
```

> `svc-smart-org` must **not** have access to `/home/saeed` beyond the
> `apps/smart-org` paths above. Verify with `sudo -u svc-smart-org ls /home/saeed`
> — should fail.

## Kill switch

```bash
# Pause all console routes → 503 (keeps the process alive):
echo off > /etc/atlas/session-console.state

# Resume:
rm /etc/atlas/session-console.state

# Full stop (systemd):
systemctl stop smart-org-session-console

# Full stop (nohup, current mode — find PID first):
ss -ltnp | grep 4033     # note the PID
kill <PID>               # SIGTERM; node shuts down cleanly
```

> `/etc/atlas/session-console.state` is the kill switch file checked by
> `server.js` on every request (`config.js: defaultStateFile`). Its presence
> alone returns `503`; the content is ignored. Do not confuse it with
> `SESSION_CONSOLE_STATE_FILE` (the service's own operational state JSON).

## What this card does NOT do

- Does not create `svc-smart-org` linux user — that is your session's work.
- Does not install the systemd units above — that is your session's work.
- Does not add any nft/iptables rule — that is your session's work.
- Does not edit `/etc/*`, run `ssh`, or touch any file outside this repository.
- Does not configure WireGuard — that is a separate decision.
- Does not set `SMART_ORG_HOST` in the currently-running nohup process — the
  nohup panel was launched without `-H` and today binds `*:3019`; the env var
  takes effect when the systemd unit starts.
