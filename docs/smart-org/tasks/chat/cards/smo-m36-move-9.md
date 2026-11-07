## Card m9 — auto-move: tick route + python + systemd units
`agent:` impl-build (scheduler with caps and double-run safety; wrong = sessions ping-pong between stations) · `paths:` `apps/smart-org/app/api/public/console/auto-move/**`, `apps/smart-org/scripts/station-auto-move.py`, `apps/smart-org/deploy/systemd/**` · `commit:` `feat(smart-org):`
`copy:` session fan-out = `getSessionsFor(listConsoleInstances())` (`lib/console/client.ts`, `lib/console/instances.ts`); move = `performMove` (m6, `trigger:'auto'`); target = `pickTarget`/`limitedStations`/`loadSchedule`/`tehranWeekday` (m5); token check style = `SESSION_CONSOLE_TOKEN` bearer compare in `services/session-console/server.js` `isAuthorized`.
`spec:` `../STATION_MOVE_PACK.md` § Decision 8
`must:`
- Route `POST /api/public/console/auto-move`: `Authorization: Bearer $SMART_ORG_AUTOMOVE_TOKEN` (unset or <32 chars ⇒ 404; constant-time compare). `/api/public` is already outside the session proxy — do not edit `proxy.ts`.
- For each row with `state==='blocked'` and `QUOTA_DETAIL_RE.test(detail)`: user = `User.linuxUser === row.instance`; today's `StationSchedule` row with `autoMove` true; skip if moves today for this short (`ConsoleAuditLog` verb `MOVE`, `argv` contains `"trigger":"auto"`, `at` ≥ Tehran midnight) ≥ `SMART_ORG_AUTOMOVE_MAX_PER_SESSION_PER_DAY` (default 3); `pickTarget(...)` null ⇒ skip; else `performMove({..., wait:false, actorUserId:user.id, trigger:'auto'})`. Kill switch: `SMART_ORG_AUTOMOVE_ENABLED !== '1'` ⇒ `{enabled:false}`.
- Response `{enabled, checked, moved:[{instance,short,from,to}], skipped:[{short,reason}]}`.
- `station-auto-move.py` (stdlib only, `python3 -I` safe): reads `SMART_ORG_AUTOMOVE_URL` + token from env, POSTs, prints one summary line, exit 0 on HTTP 200 else 1. No retries loop, no sleep.
- `deploy/systemd/smart-org-station-auto-move.service` (oneshot, `EnvironmentFile=/etc/atlas/smart-org-automove.env`) + `.timer` (`OnCalendar=*:0/5`, `Persistent=false`) + a 5-line `README.md` saying installation is CORE's and the timer targets **one** panel only.
`test:` host
```bash
python3 -m py_compile apps/smart-org/scripts/station-auto-move.py
cd apps/smart-org && ./node_modules/.bin/tsc --noEmit -p tsconfig.json 2>&1 | grep -c 'error TS'
```
`pass:` py_compile exit 0 (the python analogue of `node --check`); tsc count `0`.
