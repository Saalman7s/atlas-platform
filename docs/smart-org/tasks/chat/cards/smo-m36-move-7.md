## Card m7 — OWNER editor «ایستگاه‌ها» on the users page
`agent:` impl-feature (a dialog cloned from a sibling dialog in the same folder) · `paths:` `apps/smart-org/app/dashboard/users/_components/station-schedule-dialog.tsx`, `apps/smart-org/app/dashboard/users/_components/users-table.tsx` · `commit:` `feat(smart-org):`
`copy:` `app/dashboard/users/_components/ai-access-dialog.tsx` (Dialog/DialogBody/DialogFooter from `@atlas/ui`, react-query load + mutation, `toast` from `sonner`) and its mount in `users-table.tsx` (`aiAccessMember` state, row-menu item, `<AiAccessDialog …/>` ~l.237).
`spec:` `../STATION_MOVE_PACK.md` § Decision 2; API from m5 (`GET/PUT /api/console/station-schedule`)
`must:`
- Row-menu item «ایستگاه‌های روزانه» shown only when the viewer's role is `OWNER` (same `viewer` object the table already uses).
- Dialog: 7 rows شنبه…جمعه (`WEEKDAY_LABELS_FA` from m5). Each row: the instance's stations as checkboxes in **priority order** with ↑/↓ buttons to reorder the checked ones, and one «خودکار» checkbox (`autoMove`). User without `linuxUser` ⇒ a one-line notice and no editor.
- One «ذخیره» for the whole week ⇒ `PUT`; Persian toasts; strings inline in Persian like `ai-access-dialog.tsx` does (no new i18n file).
- Metronic/`@atlas/ui` components only; no new UI primitives.
`test:` host
```bash
cd apps/smart-org && ./node_modules/.bin/tsc --noEmit -p tsconfig.json 2>&1 | grep -c 'error TS'
```
`pass:` `0`.
