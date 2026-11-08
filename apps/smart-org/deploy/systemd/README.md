# smart-org-station-auto-move (SMO-M37 m9)

Installing these units — `systemctl enable --now`, `/etc/atlas/smart-org-automove.env`,
and the real `ExecStart=`/Python path on the target host — is **CORE's** job, not this
app's (`~/.claude/CLAUDE.md` § «سشن‌ها», `AGENT_ORG.md`). This repo only ships the unit
files and the script; nothing here runs `systemctl` for you.

This timer must point at **exactly one** panel's `SMART_ORG_AUTOMOVE_URL`. Two timers
ticking the same console instance would double the per-session daily cap and could
move a session back and forth between stations.
