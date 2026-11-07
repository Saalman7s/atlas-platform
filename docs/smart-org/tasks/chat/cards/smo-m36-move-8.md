## Card m8 — «انتقال به ایستگاه …» button + dialog
`agent:` impl-feature (new dialog cloned from `stop-dialog.tsx`, one hook, one button in an existing bar) · `paths:` `apps/smart-org/app/dashboard/console/_actions/{move-dialog.tsx,hooks.ts,strings.ts}`, `apps/smart-org/app/dashboard/chat/components/session-actions.tsx` · `commit:` `feat(smart-org):`
`copy:` `app/dashboard/console/_actions/stop-dialog.tsx` (dialog) · `useStopConsoleSessionAction` in `_actions/hooks.ts` (~l.108, `postJson`, `throwIfStepUp`) · `StopDialog` mount + `stopOpen` state in `session-actions.tsx` (~l.151) for all three variants (full/compact/panel).
`spec:` `../STATION_MOVE_PACK.md` § Decisions 3, 7; APIs from m5 (`GET /api/console/move-targets`) and m6 (`POST /api/console/actions/move`)
`must:`
- `useMoveTargets({instance, station, short})` (react-query, enabled only while the dialog is open) + `useMoveConsoleSessionAction()`.
- Dialog lists today's targets in priority order (limited ones disabled with «سقف خورده»); OWNER also sees «همه‌ی ایستگاه‌ها» below a divider. No target ⇒ «امروز ایستگاه دیگری برای شما تعریف نشده».
- Busy session (`working`/question `blocked`/`subagents_running`): show the reason in Persian and a checkbox «صبر کن تا بیکار شود، بعد منتقل کن» ⇒ resend with `wait:true`; 202 ⇒ toast «در صف انتقال».
- Success ⇒ toast «منتقل شد به …»; `idle:true` ⇒ add «یک پیام «ادامه بده» بفرستید» (Pack O2); then `onSessionMutated()` (the rail refresh re-selects the row on its new station).
- Button visible whenever `row.id` exists (a stopped session can be moved too); label «انتقال به ایستگاه …»; strings in `_actions/strings.ts`.
`test:` host
```bash
cd apps/smart-org && ./node_modules/.bin/tsc --noEmit -p tsconfig.json 2>&1 | grep -c 'error TS'
```
`pass:` `0`.
