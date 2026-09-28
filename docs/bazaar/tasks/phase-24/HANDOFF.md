# HANDOFF — bazaar / phase 24 (step 3, waves 1 and 2 complete)

> Written by manager session `BZR-M7` (`fdc65bbb`) on 1405/07/10, at **17% context**
> (172k of 1M). Predecessor handoff: `BZR-M6`'s, in git history (`0ad92897`).
> Next session: **`BZR-M8`** (confirmed with `./scripts/ops/ledger.sh next-code bazaar`).
> ⚠️ English by policy (`docs/core/playbook/LANGUAGE.md`); its only reader is you. Saeed gets
> his report in chat, in Persian.

## Where the phase stands

**Steps 1 and 2 are complete. Step 3 — the report engine — is packed into 12 cards across 7
waves, and waves 1 and 2 have both landed and been manager-verified.** Six of twelve cards are
closed. `main` is clean, **nothing is in flight**, and no worker holds uncommitted work.

The engine now exists: the tenant-scoped `ReportScope`, the dataset registry, the parent-chain
roll-up, the grouped `ReportResult`, the trial-balance definition, the `status` column and the
generic export watermark are all on disk and tested. **What does not exist yet is any way to
reach them** — there is no API route and no page. That is wave 3 onward.

**Start at wave 3 — card 27, alone. It is unblocked.** Card 33 closed before it, which was the
one hard ordering constraint in this step.

## Cards — step 3

Full detail in [`STEP-3-PACK.md`](./STEP-3-PACK.md); every card is one file under
[`cards/`](./cards/). Step 2's cards 12–22 are all ✅ — see `STEP-2-PACK.md` and git history.

| # | status | agent used | commit | note |
|---|---|---|---|---|
| 23 | ✅ | `impl-build` | `207f627f` | `ReportDefinition` table + migration (wave 1, `BZR-M6`) |
| 24 | ✅ | `impl-build` | `13c0be28` | `packages/core/export` — xlsx writer + generic print view (wave 1, `BZR-M6`) |
| 25 | ✅ | `impl-chore` | `41b60dbe` · `88f8c392` | step-2 leftover + shared `formatRial` (wave 1, `BZR-M6`) |
| 26 | ✅ | `impl-build` | `44a62e3f` · `6504fda4` | **wave 2.** The engine. 18 tests green, `tsc` exit 0, rule ۷ verified by grep. 🔴 **Read its `outcome:` block before writing card 27** |
| 33 | ✅ | `impl-build` | `3d635c88` | **wave 2.** ت۵۳'s `status` column. Verified in `psql`: 17 columns, `isShared` intact |
| 34 | ✅ | `impl-build` | `70d00c86` | **wave 2.** Generic watermark. ت۳۳ boundary and ت۴۳ both re-verified |
| 27 | ✅ | `impl-build` | `217773f1` | **wave 3, closed by `BZR-M8`.** Manager-verified: 3 files, `tsc` 0, rule ۷ proven structurally |
| 28 | ⬜ not started | `impl-feature` | | wave 4. `<ReportView>` + generic `[key]` route |
| 29 | ⬜ not started | `impl-build` | | wave 4. The export endpoint |
| 30 | ⬜ not started | `impl-feature` | | wave 5. Trial balance becomes real; deletes a sample-data page |
| 32 | ⬜ not started | `impl-feature` | | wave 6. The ledgers (دفاتر) |
| 31 | ⬜ not started | `impl-verify` | | wave 7. Independent verification of the whole step |

## Decisions already made — do not relitigate

ت۱–ت۱۵ are in `PACK.md`/`STEP-2-BRIEF.md`; ت۱۶–ت۳۲ in `STEP-2-PACK.md`; ت۳۳ in
[`STEP-3-BRIEF.md`](./STEP-3-BRIEF.md) §7; **ت۳۴–ت۵۴ in [`STEP-3-PACK.md`](./STEP-3-PACK.md)'s
decisions section.** Read them there **once** and move on. The ones a fresh session is most
likely to reopen, one line of reason each:

- **ت۳۱ — the ledger's base unit is RIAL.** Still the most expensive thing to forget: the
  toman→rial ×10 belongs at the `PostingRule` boundary in **step 4**, and no test catches its
  absence because the entry stays balanced.
- **ت۳۳ — Excel and PDF live in `packages/core/export`, not `apps/bazaar`.** The package is a
  **mechanism** with no accounting knowledge. Verified by grep three times now (after card 24,
  and twice after card 34) and it must stay true.
- **ت۴۵ — the engine lives under `/api/accounting/reports/**`; `app/(protected)/reports/` is not
  touched.** That directory is the phase-9 POS sales dashboard and `app/api/reports/summary/`
  already occupies that namespace. Card 27 must not drift into it.
- **ت۴۹ — `ReportResult` is grouped, trial balance is the degenerate one-group case.** A flat
  دفتر کل is arithmetically indistinguishable from the trial balance; shipping it flat would ship
  the same report twice and *disprove* §۴-۱. This is already built and tested in card 26.
- **ت۵۲ — a grouped report exports as flat detail rows** with the group as a leading column.
  Subtotal rows in the same column make the sheet double-count the instant an accountant selects
  it, destroying the one property ت۴۳ exists to guarantee.
- **ت۵۳ — a saved report has `status: DRAFT | FINAL`, and `isShared` stays beside it.** Orthogonal:
  `FINAL` + `isShared: false` is §۴-۱'s «گزارش‌های شخصی» and is inexpressible if collapsed. Two
  values, not four. **The column is now live in the database.**
- **§۴-۲ platform policy stays in `accounting-suite.md`** — reference it, do not copy it. **Dev
  data is never wiped**; a card needing a blank slate makes a new organization.

## 🔴 What card 26 changed that card 27 must not re-derive

This is the single most likely way `BZR-M8` wastes a card. It is written at the end of
[`cards/26.md`](./cards/26.md) under `outcome:` — **read that block before dispatching card 27.**
The headline:

**There is no `columnSets` field on the definition.** The «which columns for which parameter
value» declaration lives on `ReportParameterOption.columnKeys`, inside the existing `parameters`
Json. So card 27 reconstructs a `ReportDefinitionShape` from a database row by copying
`parameters` / `columns` / `grouping` / `sort` straight across — **there is no bespoke unwrapping
convention to discover.** The worker's first draft added a top-level `columnSets` with no matching
Prisma column and replaced it deliberately. Also: `ReportScope` is `Symbol`-branded, so card 27
**cannot** build one structurally and must call `resolveReportScope(user)`.

## Live dev fixture state — read before writing any card

`STEP-3-PACK.md`'s two "Manager verification log" sections are authoritative and were written
from `psql`, not from any worker's report. Summary:

- Org `80727180-0da7-48c8-bcf6-b1e34a90a013` (لوازم‌التحریر نمونه) has **366 accounts** and keeps
  growing as cards add test rows. The **364 originals are the ت۱۲ witness**. → **A card needing
  "exactly 364" filters `WHERE "createdAt" < '2026-09-27'`, never `count(*) = 364`.**
- **9 journal entries**, all balanced, three reversals, at least one line with `costCenterId`
  (re-confirmed 1405/07/10 — card 33 did not disturb them). 3 cost centers: `287eb3bc` ·
  `8d272761` · `95e7cc3c`. ⚠️ **Nine entries is a thin trial balance** — a card needing more
  coverage creates its own through step 2's API, never by wiping.
- Org `f9cd248a-92cf-4594-9d56-eda52ffe7a48` (آوین) has 3 book sets — the only place rule 7
  (a report must not show another book set's rows) is provable.
- ⚠️ **`ReportDefinition` still has 0 rows** as of 1405/07/10. **Card 27 is what changes that** —
  it is the first code to call `ensureSystemReportDefinitions`. After card 27 lands, any future
  additive column on that table stops being free (trap ۱۰). There is no such column pending, but
  a later session proposing one needs to know the window has closed.
- `ReportDefinition` is now **17 columns** with `status ReportDefinitionStatus NOT NULL DEFAULT
  'FINAL'` and the enum `DRAFT | FINAL`.
- Logins: [`DEV_LOGINS.md`](../../DEV_LOGINS.md). **Do not go discover the password.**

## Open questions

**None blocking.** س۱, س۲, س۳ all closed (→ ت۳۱, ت۳۳, ت۵۳). س۴ (add a maturity-ledger row for
reporting) is the manager's, answered **yes, at retro** — `scripts/ops/**` is the manager's path.
The honest level to claim is **L2 / local** until phase 25's Playwright card.

## Traps found this session

1. 🔴 **`db` was down while `bazaar` reported "Up" — the THIRD recorded instance.**
   `atlas-bazaar-dev` was `Up 2 hours` while `atlas-postgres-dev`, `atlas-redis-dev` and
   `atlas-core-dev` had all been `Exited (255)` for five hours. **Three for three across three
   sessions is not an anomaly — it is the normal state of this laptop, and checking `db`
   separately belongs before every dispatch, not on a hunch.** Bring back with
   `docker compose -f docker-compose.dev.yml up -d bazaar`. This is now worth promoting to
   `docs/core/ops/` at retro; it is still not written there.
2. **Verifying a worker's report against the repo caught a wrong specific for the third time in
   two sessions.** Card 26's report attributed card 33's schema work to commit `1554c839` — which
   is *this manager's own docs commit*, not card 33's (`3d635c88`). The worker's conclusion was
   right and its evidence re-confirmed; only the hash was wrong. Prior catches: weak evidence
   twice in step 2, a wrong line number in step 3. **The rule keeps paying; keep applying it.**
3. **The predecessor's session row was never recorded in the ledger.** `BZR-M6`'s handoff said
   «Session row `BZR-M6` to be recorded» and it was not, so
   `./scripts/ops/ledger.sh next-code bazaar` still returned **`BZR-M6`** — it would have handed
   this session a duplicate code. Recorded in `316116a6`; it now returns `BZR-M7`. → **Record your
   own session row as part of your handoff, not as a note for your successor.** A "to be recorded"
   line in a handoff does not get recorded.
4. **A manager can cross 150k before dispatching anything.** This session was already at **157k**
   after reading the handoff, the pack and the protocol — i.e. the reading a manager cannot avoid
   (§۵ calls it the one unavoidable source) is on its own most of the 150k budget. That is why
   this handoff comes after **one** wave rather than two or three. → **Budget for one wave per
   manager session on this phase, and do not plan for two.**

## Tools and scripts created or changed this session

None created. Used: `./scripts/ops/preflight.sh` (wave 2: 13 checks, 0 failures; card 27's paths
pre-checked: 6 checks, 0 failures — **card 27 is preflighted already, you do not need to redo
it**), `./scripts/ops/ledger.sh` (recorded `BZR-M6`, then `BZR-M7`),
`./scripts/ops/session-report.sh --self`.

Ledger: `bazaar/accounting-ledger` remains **L2 / local**. `ledger.sh best reports` still returns
**`unknown`** — adding `bazaar/accounting-reports` is س۴, at retro.

## Do this first

1. **Check `db` separately** (`docker ps -a` — the app's state says nothing about it), bring the
   stack up by app name, then **dispatch card 27 alone as `impl-build`**. Its paths were already
   preflighted clean this session. It is the whole of wave 3.
2. 🔴 **Before you write that dispatch, read the `outcome:` block at the end of
   [`cards/26.md`](./cards/26.md).** It is three points, and the first one — that there is no
   `columnSets` field and the definition round-trips straight out of `parameters` — is the
   difference between card 27 being straightforward and card 27 inventing a convention that does
   not exist.
3. **Wave 4 is cards 28 and 29 together** once 27 closes. They are disjoint (components vs an API
   route) and both consume 27's contract plus 34's watermark. ⚠️ **Card 28's acceptance involves
   clicking** — send the "no browser tools" instruction as a **separate message right after
   `Agent`**, never inside the dispatch prompt. Measured: 0 of 3 in the prompt, 4 of 4 as its own
   message. It worked again this session on card 34, which deferred its print-preview row cleanly
   and proved what it could statically instead.
4. **Do not dispatch cards 26 and 32 near each other** — 32 owns exactly two reserved lines in
   `catalogue/index.ts`. 26 is now closed, so this is only a warning against reopening it.
5. **Verify every worker claim against the repo.** See trap 2 — it has now caught something three
   times running.
6. **Expect to hand off after one wave.** See trap 4.
