## Card m6 — panel `POST /api/console/actions/move` + `perform.ts`
`agent:` impl-feature (one more action route in a family of six; the shape is fixed) · `paths:` `apps/smart-org/lib/console/station-move/perform.ts`, `apps/smart-org/app/api/console/actions/move/**` · `commit:` `feat(smart-org):`
`copy:` `app/api/console/actions/stop/route.ts` line for line (origin, gate, nonce, `issueUnlockToken(…,'destructive')`, instance scope, `consoleWriteFetch`, `logConsoleAudit` on every branch) — verb `MOVE`.
`spec:` `../STATION_MOVE_PACK.md` § Decisions 7, 9
`must:`
- `perform.ts` exports `performMove({instance, station, short, to, wait, actorUserId, trigger:'manual'|'auto', ip?, ua?})`: posts `/sessions/${station}/${short}/move` with `{to, wait}` via `consoleWriteFetch`, writes one `MOVE` audit row (`argv: {from, to, wait, trigger, upstreamStatus, reason?, idle?, stoppedOnly?}`), and on 200 updates `ChatConversation` where `consoleInstance=instance, consoleStation=station, consoleShortId=short` ⇒ `consoleStation=to` (and `consoleShortId` if the console returned a different `short`). Returns a typed union mirroring Decision 7. m9 reuses it — no gate/nonce inside.
- Route body `{instance, station, short, to, wait}`. Non-OWNER (`scope.kind==='own'`): `to` must be in today's list (`loadSchedule` + `tehranWeekday` from m5) ⇒ else 403 `این ایستگاه امروز برای شما مجاز نیست`. OWNER may pick any station of the instance.
- Map responses to Persian: 202 ⇒ `{success:true, queued:true, reason}`; 409 `session_busy` ⇒ `{success:false, busy:true, reason}`; `station_quota_exhausted` ⇒ `ایستگاه مقصد هم سقف خورده است`; `stoppedOnly` ⇒ say the session is stopped and can be moved again.
`test:` host
```bash
cd apps/smart-org && ./node_modules/.bin/tsc --noEmit -p tsconfig.json 2>&1 | grep -c 'error TS'
```
`pass:` `0`.
