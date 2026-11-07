## Card m5 — panel schedule lib + `station-schedule` (OWNER) + `move-targets` API
`agent:` impl-feature (standard GET/PUT route + pure helpers; patterns exist) · `paths:` `apps/smart-org/lib/console/station-move/{weekday,schedule,targets}.ts`, `apps/smart-org/app/api/console/station-schedule/**`, `apps/smart-org/app/api/console/move-targets/**` · `commit:` `feat(smart-org):`
`copy:` OWNER-gated admin route = `app/api/staff-access/route.ts` (`currentUser()`, `err()`, workspace-scoped member lookup) but **OWNER only** (not ADMIN); console-gated read route = `app/api/console/actions/stop/route.ts`'s gate part (`getConsoleGate`, `consoleNotFound`, `assertInstanceInScope`, `getConsoleInstance`); station list = `getConfiguredClaudeStations`/`getStationLinuxUser` in `lib/ai/stations.ts`; fan-out = `getSessionsFor` in `lib/console/client.ts`.
`spec:` `../STATION_MOVE_PACK.md` § Decisions 1–4, 8
`must:`
- `weekday.ts`: `tehranWeekday(date=new Date())` ⇒ 0=شنبه … 6=جمعه via `Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',weekday:'short'})`; `WEEKDAY_LABELS_FA` (7 strings).
- `schedule.ts`: `stationsOfInstance(linuxUser)` = configured stations whose `getStationLinuxUser(id)` is that user (a station with no mapping belongs to the default instance `saeed`) ⇒ `{id,label}[]`; `loadSchedule(userId)` ⇒ 7 rows (missing day ⇒ `{stations:[], autoMove:true}`); `saveSchedule(userId, rows, byUserId)` upsert per weekday, rejecting any station not in `stationsOfInstance` (and duplicates).
- `targets.ts` (pure): `QUOTA_DETAIL_RE` = same regex as `services/session-console/lib/quota.js` `isQuotaDetail` (comment says so); `limitedStations(rows)`; `pickTarget(todayStations, current, limited)` ⇒ first not current and not limited, else `null`.
- `GET /api/console/station-schedule?userId=` and `PUT` (body `{userId, days:[{weekday,stations,autoMove}]}`) — workspace `OWNER` only, target user must be a member of the viewer's workspace and have `linuxUser`; GET also returns `stationsOfInstance` for the editor. 403/404 in Persian `err()`.
- `GET /api/console/move-targets?instance=&station=&short=` — console gate + `assertInstanceInScope`; resolves the user whose `linuxUser === instance`; returns `{weekday, targets:[{id,label,limited}], current}` = today's list minus current; OWNER gate (`scope.kind==='all'`) additionally gets `allStations` (every station of that instance) for an override.
`test:` host
```bash
cd apps/smart-org && ./node_modules/.bin/tsc --noEmit -p tsconfig.json 2>&1 | grep -c 'error TS'
```
`pass:` `0`.
