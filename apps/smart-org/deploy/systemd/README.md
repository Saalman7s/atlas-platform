# smart-org-station-auto-move (SMO-M37 m9)

Installing these units — `systemctl enable --now`, `/etc/atlas/smart-org-automove.env`,
and the real `ExecStart=`/Python path on the target host — is **CORE's** job, not this
app's (`~/.claude/CLAUDE.md` § «سشن‌ها», `AGENT_ORG.md`). This repo only ships the unit
files and the script; nothing here runs `systemctl` for you.

This timer must point at **exactly one** panel's `SMART_ORG_AUTOMOVE_URL`. Two timers
ticking the same console instance would double the per-session daily cap and could
move a session back and forth between stations.

# smart-org-claude-usage (SMO-M38 card 1)

Different from the unit above: this one is a **user** systemd unit (`systemctl --user`),
installed for and run as `saeed` directly by card 1's own acceptance test (not CORE) —
it reads only `saeed`'s own and the `zeynali`/`redman` CLI accounts' `.credentials.json`
files, which no other OS user can be handed read access to without re-opening that
same security question. `smart-org-claude-usage.service` runs
`scripts/claude-usage-collector.py`, which samples
`GET https://api.anthropic.com/api/oauth/usage` for each configured account and writes
one JSON snapshot (default `/tmp/smart-org-claude-usage.json` — see the script's
docstring for why that path and not `~/.local/state`) that `app/api/claude-usage`
reads. The timer fires every 5 minutes (`OnUnitActiveSec=5min`).

Install (for user `saeed`, on the host running this checkout):

```bash
mkdir -p ~/.config/systemd/user
cp apps/smart-org/deploy/systemd/smart-org-claude-usage.{service,timer} ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now smart-org-claude-usage.timer
```
