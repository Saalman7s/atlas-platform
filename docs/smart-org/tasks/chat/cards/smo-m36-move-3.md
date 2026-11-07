## Card m3 — console route `POST /sessions/:station/:short/move` + `GET /moves`
`agent:` impl-build (in-memory queue with locks inside a 2100-line server shared by every verb) · `paths:` `services/session-console/server.js`, `services/session-console/config.js` · `commit:` `feat(session-console):`
`copy:` `handleStop` in `server.js` (~l.1152: validate, `verifyUnlock(req,'destructive')`, `writeRateLimiter`, `readJsonBody`, `readJobState`) and the per-session lock `handleAnswer` uses (`tryAcquireAnswerLock`/`releaseAnswerLock`, imported at server.js ~l.70); route table + `READ_ROUTES` at the dispatcher (~l.1999–2090).
`spec:` `../STATION_MOVE_PACK.md` § Decision 7 (wire contract — implement it exactly)
`must:`
- Body `{to, wait}`; `to` must be a key of `STATIONS` and ≠ `station` (`unknown_target_station` / `already_on_station`).
- Load the row (`listAgents` of the source dir, match `id===short`) for `sessionId`, `cwd`, `startedAt`; subagents via `extractSubagents(state.linkScanPath)` guarded like `handleSubagents`.
- `movability` (m2) not ok: `wait!==true` ⇒ 409 `session_busy` + reason; `wait===true` ⇒ enqueue, 202 `{queued:true, reason}`, a background `waitUntilMovable` then `moveSession`. One move per `${station}/${short}` at a time ⇒ 409 `move_in_progress`.
- `config.js`: `moveWaitTimeoutMs` (env `SESSION_CONSOLE_MOVE_WAIT_MS`, default 6 h — Saeed: questions may stay open for hours), `moveWaitIntervalMs` (default 15 s), `moveContinuePromptTemplate` (Decision 6, Persian, `{from}`/`{to}` placeholders, fixed text — never user input).
- Every outcome appended to an in-memory ring (50) served by `GET /moves` (add `'moves'` to `READ_ROUTES`); `console.log` one line per transition. Update the route-count comment.
- Never touch the existing verbs' behaviour.
`test:` host
```bash
cd services/session-console && node --check server.js && node --check config.js
```
`pass:` exit 0.
