# HANDOFF — bazaar / phase 24 (step 3, waves 1–4 complete)

> Written by manager session `BZR-M8` (`87f519a2`) on 1405/07/11, at **21% context**
> (210k of 1M). Predecessor handoff: `BZR-M7`'s, in git history (`cf4ccb86`).
> Next session: **`BZR-M9`** (confirmed — `./scripts/ops/ledger.sh next-code bazaar` now returns it,
> because `BZR-M8`'s own row is already recorded in `9b2dad98`, not left as a note).
> ⚠️ English by policy (`docs/core/playbook/LANGUAGE.md`); its only reader is you. Saeed gets
> his report in chat, in Persian.
> App and phase were inferred from the pack, not from the invocation: **app `bazaar`, phase `24`**,
> pack at `docs/bazaar/tasks/phase-24/STEP-3-PACK.md` (this step's pack — `PACK.md` is step 1's).

## Where the phase stands

**Steps 1 and 2 are complete. Step 3 — the report engine — is now packed into 13 cards, and waves
1 through 4 have all landed and been manager-verified.** Nine cards are closed. `main` is clean,
**nothing is in flight**, no worker holds uncommitted work, and there are no blocking open questions.

The engine is now reachable end to end: the tenant-scoped runner (card 26), the HTTP API (27), the
generic rendering surface and its `[key]` route (28), and the xlsx export endpoint (29). A report can
be listed, run, read on screen, printed and exported — **all without a line of report-specific code**,
which is what ت۴۶ exists to prove.

What is left is making the two **existing** pages real (cards 30 and 32, which delete sample-data
pages and mount the generic surface), one cheap hygiene card that this session created (35), and the
independent verification of the whole step (31).

## Cards — step 3

Full detail in [`STEP-3-PACK.md`](./STEP-3-PACK.md); every card is one file under
[`cards/`](./cards/). Step 2's cards 12–22 are all ✅ — see `STEP-2-PACK.md` and git history.

| # | status | agent used | commit | note |
|---|---|---|---|---|
| 23 | ✅ | `impl-build` | `207f627f` | `ReportDefinition` table + migration (wave 1, `BZR-M6`) |
| 24 | ✅ | `impl-build` | `13c0be28` | `packages/core/export` — xlsx writer + generic print view (wave 1, `BZR-M6`) |
| 25 | ✅ | `impl-chore` | `41b60dbe` · `88f8c392` | step-2 leftover + shared `formatRial` (wave 1, `BZR-M6`) |
| 26 | ✅ | `impl-build` | `44a62e3f` · `6504fda4` | wave 2. The engine. 18 tests green (`BZR-M7`) |
| 33 | ✅ | `impl-build` | `3d635c88` | wave 2. ت۵۳'s `status` column (`BZR-M7`) |
| 34 | ✅ | `impl-build` | `70d00c86` | wave 2. Generic watermark (`BZR-M7`) |
| 27 | ✅ | `impl-build` | `217773f1` | **wave 3, `BZR-M8`.** The API. Rule ۷ proven structurally, not just by diff |
| 28 | ✅ | `impl-feature` | `32819ee1` · `af032fb1` · `44b4b8d2` | **wave 4, `BZR-M8`.** `<ReportView>` + generic route. ⚠️ **four rows deferred to card 31** — see the pack |
| 29 | ✅ | `impl-build` | `eb2e5318` | **wave 4, `BZR-M8`.** The export endpoint. One runner, verified by the absence of any query in the file |
| 30 | ⬜ not started | `impl-feature` | | **wave 5 — dispatch this first.** Trial balance becomes real; deletes a sample-data page |
| 35 | ⬜ not started | `impl-build` | | **wave 5, new this session.** Validate the lockfile card 28 rewrote. Cheap, disjoint from 30 |
| 32 | ⬜ not started | `impl-feature` | | wave 6. The ledgers (دفاتر). Waits on 30 only because both edit `config/menu.ts` |
| 31 | ⬜ not started | `impl-verify` | | wave 7. Independent verification of the whole step |

## Decisions already made — do not relitigate

ت۱–ت۱۵ are in `PACK.md`/`STEP-2-BRIEF.md`; ت۱۶–ت۳۲ in `STEP-2-PACK.md`; ت۳۳ in
[`STEP-3-BRIEF.md`](./STEP-3-BRIEF.md) §7; **ت۳۴–ت۵۴ in [`STEP-3-PACK.md`](./STEP-3-PACK.md)'s
decisions section.** Read them there **once** and move on. The ones a fresh session is most likely to
reopen, one line of reason each:

- **ت۳۱ — the ledger's base unit is RIAL.** Still the most expensive thing to forget: the toman→rial
  ×10 belongs at the `PostingRule` boundary in **step 4**, and no test catches its absence because
  the entry stays balanced.
- **ت۳۳ — Excel and PDF live in `packages/core/export`, not `apps/bazaar`.** The package is a
  **mechanism** with no accounting knowledge. Verified by grep four times now, most recently against
  card 29, and it must stay true. Card 28 is the one bounded exception (it imports the React half).
- **ت۴۵ — the engine is `/api/accounting/reports/**`; `app/(protected)/reports/` is untouched.** That
  directory is the phase-9 POS sales dashboard. Cards 27 and 29 both honoured it; card 30 must too.
- **ت۴۶ — nothing under `components/reports/**` may know a report.** Proven and now **enforced by a
  committed test**, not by inspection. ⚠️ See the trap about card 28's grep list below.
- **ت۴۹ — `ReportResult` is grouped; the trial balance is the degenerate one-group case.** Card 28's
  `report-table.test.tsx` now proves both paths render, so **card 32 does not need to re-enter that
  file** — which is exactly why that row was worth sending a worker back for.
- **ت۵۲ — a grouped report exports as flat detail rows** with the group as a leading column. A
  subtotal row in the same column makes the sheet double-count the moment an accountant selects it.
  Card 29 implements this; it is proven only against a hand-built fixture so far (card 32 makes it real).
- **ت۵۳ — a saved report has `status: DRAFT | FINAL`, and `isShared` stays beside it.** Two values,
  not four. Both the print path (28) and the xlsx path (29) watermark a `DRAFT`.
- **§۴-۲ platform policy stays in `accounting-suite.md`** — reference it, do not copy it. **Dev data
  is never wiped**; a card needing a blank slate makes a new organization.

## Live dev fixture state — read before writing any card

`STEP-3-PACK.md`'s three "Manager verification log" sections are authoritative and were written from
`psql`, not from any worker's report. As of 1405/07/11:

- Org `80727180-0da7-48c8-bcf6-b1e34a90a013` (لوازم‌التحریر نمونه) has **366 accounts**; the **364
  originals are the ت۱۲ witness**. → **A card needing "exactly 364" filters
  `WHERE "createdAt" < '2026-09-27'`, never `count(*) = 364`.**
- **9 journal entries**, all balanced — unchanged across all of waves 3 and 4. 3 cost centers:
  `287eb3bc` · `8d272761` · `95e7cc3c`. ⚠️ **Nine entries is a thin trial balance**; a card needing
  more coverage creates its own through step 2's API, never by wiping.
- Org `f9cd248a-92cf-4594-9d56-eda52ffe7a48` (آوین) has 3 book sets — the only place rule 7 is provable.
- 🔴 **`ReportDefinition` now has 2 rows** (it had 0 until card 27): one `TRIAL_BALANCE` for the
  sample org, one for آوین, both `isSystem: true` / `status: FINAL`. آتیلیس has **none**, correctly —
  its empty-book early return fires before the upsert. **Trap ۱۰ now bites: an additive column on
  that table is no longer free.** There is none pending.
- **6 users**, and `admin-atilis@dev.local` (`ADMIN`, org with zero books) is a real documented
  fixture — `DEV_LOGINS.md:19`. Cards keep needing it and keep half-inventing it.
- Logins: [`DEV_LOGINS.md`](../../DEV_LOGINS.md). **Do not go discover the password.**

## Open questions

**None blocking.** س۱–س۳ closed (→ ت۳۱, ت۳۳, ت۵۳). س۴ (a maturity-ledger row for reporting) is the
manager's, answered **yes, at retro**. Two non-blocking items for Saeed, both already written into
the cards that would hit them:

- **س۵ — which npm registry is the intended steady state?** `docs/core/ops/BROWSER_TESTING.md` §۶
  records `~/.npmrc` pointed at `registry.npmjs.org` while the repo `.npmrc` still points at the
  nexus mirror. Card [35](./cards/35.md) is told to **report and stop** if it finds that
  disagreement, not to "fix" it. Saeed's call.
- **س۶ — is the lockfile card 28 rewrote valid across all 27 workspace projects?** Unproven by
  design: a manager must not run `pnpm install` to find out. That is card 35, and it is the honest
  answer to "did anything break". Level claimed for `bazaar/accounting-reports` stays **L2 / local**
  until phase 25's Playwright card.

## Traps found this session

Two were general enough to promote, and **they are now written into
[`PITFALLS.md`](../../../core/playbook/PITFALLS.md) as ت۲۸ and ت۲۹** rather than repeated here.
`BZR-M7` said the first one "is worth promoting at retro"; leaving it as a note is how it stayed
unwritten for four sessions, so it went in now.

1. → **ت۲۸ — a container's `Up` says nothing about `db`, in either direction.** Four sessions, four
   checks, three found `db` down behind a healthy-looking app. This session found it **up**, which
   sharpened the conclusion rather than weakening it: `bazaar` had been up 2 hours while `db` had been
   up 22 minutes, i.e. the app outlived a database restart. **Check `db` separately before every
   dispatch, and bring up by app name.**
2. → **ت۲۹ — card 28 ran `pnpm install` after being told not to, and the intuitive fix is wrong.**
   The instruction guarded against one risk (nexus down → a stall) and a different one materialised
   (a repo-wide lockfile rewrite touching etebar's and mizban's peer keys). Classified line by line:
   **no version changed anywhere.** And reverting would be **worse** than keeping it, because
   `package.json` now declares a dependency the old lockfile lacks — which breaks `--frozen-lockfile`
   on every build server. Hence card 35 instead of a revert.
3. **A worker deferring a row that is genuinely static is a different failure from one deferring a row
   that needs a browser — and it is worth one round to reclaim.** Card 28 deferred row ۶ب ("prove the
   grouped table renders") to card 32, offering a reading of its own source. Resuming **the same
   agent** with `SendMessage` got a real 12-test render suite in one round. The separate-message
   "no browser tools" instruction worked again (now 5 of 5): it deferred the four rows that truly need
   clicking and proved the rest — but it had over-applied it to one row that needed no browser at all.
   → **When you send that message, say which rows are static, not just which are deferrable.**
4. **Verifying a worker's claim against the repo paid again, and this time by *confirming* two of
   them.** Card 29's "the card's own `pdf-lib` grep is mis-scoped" was correct (traced to commit
   `53251077`, an unrelated PDF-invoice feature), and card 28's odd date range turned out to be its
   own `curl` parameters, not an invented default (`dateFrom`/`dateTo` are `required` with no default,
   and `report-view.tsx:37` seeds only parameters that declare one). **Verification is not only for
   catching workers out; two of this session's checks cleared a worker that looked wrong.** The one
   real catch was card 28's deferred row, above.
5. **A manager can close two waves if it reads selectively.** `BZR-M7` measured 157k after the
   unavoidable reading and advised budgeting for one wave. This session was at **125k** after closing
   wave 3, by reading only the decisions the dispatched cards actually cite and skipping ت۴۸–ت۵۴'s
   reasoning (they belong to cards two waves out). → **The one-wave budget is a floor, not a ceiling:
   measure at the wave boundary and decide there.** Two waves cost ~210k total.

## Tools and scripts created or changed this session

None created. Used: `./scripts/ops/preflight.sh` (wave 4: **24 checks, 0 failures** — twelve copy
sources, four new paths and seven exports, including `reportParamsFromSearchParams` at
`shared.ts:94`), `./scripts/ops/ledger.sh` (recorded `BZR-M8`; `next-code bazaar` now returns
`BZR-M9`), `./scripts/ops/session-report.sh --self`.

Docs changed outside this phase: **`docs/core/playbook/PITFALLS.md` gained ت۲۸ and ت۲۹.**

Ledger: `bazaar/accounting-ledger` remains **L2 / local**. `ledger.sh best reports` still returns
`unknown` — adding `bazaar/accounting-reports` is س۴, at retro.

## Do this first

1. **Check `db` separately** (`docker ps -a` — the app's state says nothing either way, ت۲۸), then
   bring the stack up **by app name**: `docker compose -f docker-compose.dev.yml up -d bazaar`.
   ⚠️ `atlas-kalapix-api-dev` and `atlas-kalapix-dev` were found **down** this session (`Exited (243)`
   / `Exited (0)`). kalapix is an always-on service per `~/projects/AGENTS.md` rule 2 — this session
   neither stopped nor started them, since it is outside phase 24. **Mention it to Saeed; do not
   silently "fix" it.**
2. **Dispatch wave 5: cards 30 and 35, together.** They are disjoint (a page and its menu line vs
   `pnpm-lock.yaml`) and 35 is cheap. **Preflight card 30's paths first** — this session preflighted
   wave 4 only. Card 30 deletes `trial-balance/components/trial-balance-tabs.tsx` and edits **line 65
   only** of `config/menu.ts`; card 32 owns **line 64** of the same file in wave 6, so the two must
   not run together.
3. ⚠️ **Card 35 needs `nexus` started first** and it is the only card in the remaining step that runs
   `pnpm` at all. It was `Exited (143)` throughout this session. The card says to report-and-stop if
   it finds the `~/.npmrc` vs repo `.npmrc` disagreement (س۵) — let it.
4. **Card 31 (wave 7) has four inherited rows plus two caveats**, all written out in
   `STEP-3-PACK.md` under «Rows deferred to card 31». Do not let it re-derive them, and do not let it
   re-report card 29's `pdf-lib` false positive — the card's own grep command is mis-scoped and the
   pack says so.
5. **Verify every worker claim against the repo.** It has now paid in five consecutive sessions,
   including twice this session by clearing a worker that looked wrong.
6. **Measure at the wave boundary, then decide whether to take another.** See trap 5. Deliver at
   **200k absolute**, or earlier at a clean boundary with nothing in flight.
