## Card m2 — session-console `lib/move.js`
`agent:` impl-build (process ordering stop → copy → resume → archive; a wrong order loses or forks a session) · `paths:` `services/session-console/lib/move.js`, `services/session-console/lib/quota.js` · `commit:` `feat(session-console):`
`copy:` spawn/settle shape of `spawnSuccessor` in `lib/successor.js` (and its `applyRcPolicy`/`stripRemoteControl` for flags); `stopSession` in `lib/stop.js` (call it, do not copy it); `readJobState`/`jobDir` in `lib/session-state.js`; `extractSubagents` in `lib/subagents.js`; wait loop idea from `/home/saeed/.claude-zeynali/move-self-0c578921.sh`.
`spec:` `../STATION_MOVE_PACK.md` § Decisions 3–6, § Open O1/O2/O3
`must:`
- `quota.js`: add + export `isQuotaDetail(text)` = `/session limit|hit your [a-z0-9 -]*limit|usage limit/i`. Keep `detectQuotaExhaustion` byte-identical.
- `movability({state, detail, startedAt, stopped}, subagents)` pure ⇒ `{ok:true}` | `{ok:false, reason:'working'|'blocked'|'subagents_running'}` per Decision 3. Count only subagents with `status==='running'` and `at >= startedAt` (a subagent killed by an earlier stop stays `running` in the transcript forever — measured, O1).
- `ensureTranscript(fromDir, toDir, linkScanPath, sessionId)`: if `realpath` of the two `projects/` differ, copy `<sessionId>.jsonl` and the `<sessionId>/` dir (subagents) into the same `<slug>` under `toDir`; never overwrite a newer target file; never follow paths outside `fromDir` (`path-guard.js` `assertContains`).
- `resumeOnStation(claudeBin, toDir, cwd, sessionId, respawnFlags, continuePrompt)` ⇒ `claude --bg --resume <sessionId> <flags> -- <prompt>`; flags = `respawnFlags` through `applyRcPolicy(…, remoteControlMode)`. Result `{ok, shortId, idle}`: `idle` = stdout contains `idle — send a prompt` (O2); `shortId` parsed like `spawnSuccessor` (help text: resume may "start a copy and say so" ⇒ new id). Quota on stderr ⇒ `station_quota_exhausted`.
- `archiveJob(fromDir, short)` ⇒ `rename` to `<fromDir>/jobs-moved/<short>-<epoch>`; never delete, never `claude rm`.
- `moveSession({claudeBin, stations, from, to, row, state, continuePrompt})` orchestrates: stop (skip if `state.state==='stopped'`) ⇒ ensureTranscript ⇒ resume ⇒ archive **only after** resume ok; resume failed ⇒ `{ok:false, error, stoppedOnly:true}` and the old job dir stays.
- `waitUntilMovable(stationDir, short, rowLoader, {timeoutMs, intervalMs})` async poll (3 consecutive movable reads, like the shell script) ⇒ resolves `{ok}` or `{ok:false, reason:'timeout'}`.
- "resolve, never reject" like every lib here. No HTTP in this file.
`test:` host
```bash
cd services/session-console && node --check lib/move.js && node --check lib/quota.js
```
`pass:` exit 0.
