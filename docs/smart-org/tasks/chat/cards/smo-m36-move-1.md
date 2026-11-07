## Card m1 — `StationSchedule` model + migration
`agent:` impl-build (real migration on `smart_org_db`; a wrong one is expensive to unwind) · `paths:` `packages/core/database/prisma/smart-org/schema.prisma`, `packages/core/database/prisma/smart-org/migrations/*_add_station_schedule/**` · `commit:` `feat(smart-org):`
`copy:` model shape/comments style of `ConsoleDevice` (schema.prisma ~l.904, `onDelete: Cascade` on `User`); migration procedure exactly as card 69 did it — `docs/smart-org/tasks/chat/cards/69.md` line 21.
`spec:` `../STATION_MOVE_PACK.md` § Decisions 1–2
`must:`
- Model (Persian `///` doc comments like the neighbours):
  `StationSchedule { id cuid · userId String · weekday Int (0=شنبه … 6=جمعه, Asia/Tehran) · stations String[] (instance-local station keys, priority order; [] = no move that day) · autoMove Boolean @default(true) · updatedByUserId String? · createdAt · updatedAt @updatedAt · user User @relation(onDelete: Cascade) · @@unique([userId, weekday]) }`
- Add the back-relation `stationSchedules StationSchedule[]` on `User`. Touch nothing else in the schema.
- Edit only the canonical schema; never `apps/smart-org/prisma/**`.
- Create the migration with the script command from card 69 (host, `SMART_ORG_DATABASE_URL` from `apps/smart-org/.env.local`), `--name add_station_schedule`; never `db push`, never hand-written SQL.
- Then `./node_modules/.bin/prisma generate --config prisma.config.smart-org.ts` in `packages/core/database` so `db.stationSchedule` exists for m5.
`test:` host
```bash
cd apps/smart-org && ./node_modules/.bin/tsc --noEmit -p tsconfig.json 2>&1 | grep -c 'error TS'
```
`pass:` `0` (baseline 0) — needs the regenerated client; migration dir committed with the schema.
