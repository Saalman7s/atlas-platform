# HANDOFF — bazaar / phase 17, step 5 (BZR-M16 → BZR-M17)

> Written by manager `BZR-M16` (session `2c4e7b1b`) on 1405/07/25 (2026-10-17) at ~215k context.
> Predecessor handoff: `BZR-M15`'s, in git at `054e2d9f` (this file's previous version).
> English by policy; Mr. Erfanian (technician ۰۴) gets his reports in Persian — start every Persian line
> with a Persian word, keep commands/paths in separate code blocks.

## Where you work

- Worktree **`/home/tech01/projects/atlas-platform/.claude/worktrees/bzr-m16`**, branch **`bazaar/bzr-m16-phase17`**
  (branched from local `main` because the phase-17 pack existed only there; local `main` is 14 commits
  behind `shared/main` — integrating that is Saeed's, not yours). Keep working on this branch.
- The unix user was renamed `tech04` → `tech01` on 1405/07/23; `/home/tech04` is a symlink. Git identity
  is `Hadi Erfanian (tech01)`; plain `git commit`.
- **Nothing is pushed.** Mr. Erfanian has not given a push go-ahead yet. When he does: push the branch to
  `fork`, open a PR to `atlas-programming/atlas-platform` `main` (`~/.claude/CLAUDE.md` «گیت»).
- `pnpm install` re-adds `services/claude-runner: {}` to `pnpm-lock.yaml` — not ours, never commit it;
  Mr. Erfanian asked to be asked about it later. Put that line in every worker prompt.
- Dev Postgres: rootless docker, `atlas-postgres-dev` on `localhost:15432` (`atlas-dc up -d db`), no host
  `psql` (use `docker exec`). Schema cards proved migrations on a throw-away `bzr_m16_cardNN_scratch` DB
  (deploy all + `migrate diff` empty + drop) — keep doing that.
- **The CRM demo shell is no longer this manager's.** It moved to `CRM-M1` (session `310c1dd3`, worktree
  `.claude/worktrees/crm-demo`, branch `bazaar/crm-demo`) on 1405/07/25 at ۰۴'s request. Do not touch
  `docs/bazaar/tasks/crm-demo/**` or `app/(protected)/customers/**`.

## Cards

Status lives in [`PACK.md`](./PACK.md)'s ownership table; summary:

| wave | cards | state |
|---|---|---|
| ۱ · ۲ · ۲ʹ · ۳ | ۰۱ ۰۲ ۰۳ ۰۴ · ۱۴ · ۰۵ ۰۶ ۰۷ ۰۸ | ✅ all committed and audited |
| new | **14b** — turn findings 3 & 4 of `reopen-preconditions.ts` into warnings (ق۱۵) | ⬜ **not yet written as a card** |
| ۴ | ۰۹ · ۱۱ · ۱۵ | ⬜ — ۱۵ waits for 14b |
| ۵ | ۱۰ · ۱۲ | ⬜ — ۱۰ needs the ق۱۵ amendment (warnings + acknowledgement, not a disabled button) |
| ۶ | ۱۳ | ⬜ — **no longer blocked**: docker + DB exist now. Update its header before dispatch |

## Decisions this session (all recorded in PACK.md — read them there)

- **ق۱۴** — a closed period CAN be reopened (۰۴). Architect's design + measured background: `Q14-IMPACT.md`,
  `cards/14.md`, `cards/15.md`. Closing/opening entries don't exist yet (phase 24 step 8) → carried as
  `AccountingPeriod.entriesReissueRequired`.
- **ق۱۵** — ۰۴'s four answers: SUPER_ADMIN suffices; PAID distributions and later closed periods are
  **warnings, not refusals**; no time limit; every user action must be reviewable in an activity history.

## Do this first

1. Claim your code: `./scripts/ops/ledger.sh claim --app bazaar --title "مدیر — bazaar / فاز ۱۷ (BZR-M17)"`.
2. Send `impl-scout`: does bazaar have a user-activity / audit-log model and writer? (ق۱۵ point 3.)
3. Write `cards/14b.md` (and amend `cards/15.md`, `cards/10.md` per ق۱۵), then dispatch 14b alone.
4. Wave ۴: ۰۹ · ۱۱ · ۱۵ in parallel. Before wave ۵, `ls apps/bazaar/app/(protected)/reports/` (card ۱۲'s
   path vs phase 9's dashboard — BZR-M15's open note).

## Traps found this session

1. 🔴 **API session limits kill workers mid-card** (three times on 1405/07/23–25). The worker's partial files
   stay on disk, uncommitted. Resume the *same* agent with `SendMessage` after the reset — it keeps its
   context — and check `git status` for orphans before any redispatch.
2. `card-audit.sh` reports a file under a `dir/**` owned glob as OUTSIDE the card's paths (card ۰۱'s
   migration). False positive — glob matching bug; fix it in `scripts/ops/` at the retro.
3. `vitest run lib` (whole app): **5 files fail that no phase-17 card touched** — `lib/accounting/account-code`,
   `default-coding` (`@atlas/persian-text` entry not resolvable — unbuilt package?), and three DB-concurrency
   tests (`inventory/apply-stock-move`, `sponsor/apply-split`, `sponsor/member-whitelist`; PrismaClientKnownRequestError,
   they want a migrated DB). Not measured whether they fail on `main` too — send a scout before blaming anyone.
4. `vendor/metronic/` does not exist on this station (`.gitignore:107`). UI cards (۰۹ ۱۰ ۱۱ ۱۲) must copy from
   bazaar's own Metronic-derived pages; tell every UI worker.
5. `pnpm --filter … exec` can stall on an interactive deps-status prompt without a TTY → prefix `CI=true`.
6. Prisma 7.8: `migrate diff` uses `--from-config-datasource --to-schema`, not `--from-url`.
7. `session-report.sh --self` finds no history for a worktree cwd — context could not be self-measured;
   the hook warning was the only gauge.

## Open questions for ۰۴

- The Q3 he deferred ("ask later") — read as the `pnpm-lock.yaml` / `claude-runner` line. Ask again later.
- Push go-ahead for `bazaar/bzr-m16-phase17`.
