## Card m4 — CLI `scripts/station-move.js` (manager / PMO)
`agent:` impl-feature (thin argv wrapper over m2's library; the pattern exists) · `paths:` `services/session-console/scripts/station-move.js` · `commit:` `feat(session-console):`
`copy:` station parsing = `parseStations` in `lib/stations.js`; the flow = `moveSession`/`waitUntilMovable` from `lib/move.js` (m2) — call them, do not re-implement; detached self-move idea from `/home/saeed/.claude-zeynali/move-self-0c578921.sh`.
`spec:` `../STATION_MOVE_PACK.md` § Decisions 3–6
`must:`
- Usage: `node services/session-console/scripts/station-move.js --short <8hex> --to <station> [--from <station>] [--wait] [--detach] [--stations "k=dir,…"]`. `--stations` default = env `SESSION_CONSOLE_STATIONS`, else the three saeed dirs `saeed=/home/saeed/.claude,redman=/home/saeed/.claude-redman,zeynali=/home/saeed/.claude-zeynali`. `--from` omitted ⇒ the station whose `jobs/<short>` exists (more than one ⇒ exit 2, list them).
- Runs as the Linux user who owns the dirs — no HTTP, no token. `CLAUDE_RUNNER_BIN` or `claude` on PATH.
- `--detach` (a manager moving **itself**: it cannot stop its own process mid-turn) ⇒ re-spawn itself `detached: true, stdio` to `~/.local/state/station-move/<short>.log`, implies `--wait`, prints the log path, exits 0.
- Without `--wait` and not movable ⇒ exit 3 with the reason. Success ⇒ print one line `moved <short> <from> -> <to> (idle=<bool>)`; `stoppedOnly` ⇒ exit 4 and say the session is stopped on `<from>` and can be resumed again.
- `--help` text in English, ≤15 lines, includes the self-move example.
`test:` host
```bash
cd services/session-console && node --check scripts/station-move.js
```
`pass:` exit 0.
