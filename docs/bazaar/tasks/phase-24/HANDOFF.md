# HANDOFF — bazaar / phase 24 (step 3, waves 1–7 complete)

> Written by manager session `BZR-M10` (`f74ec05d`) on 1405/07/13, at **21% context** (208k of 1M).
> Predecessor handoff: `BZR-M9`'s, in git history (`0f41a3aa`).
> Next session: **`BZR-M11`** (confirmed — `./scripts/ops/ledger.sh next-code bazaar` returns it,
> because `BZR-M10`'s own row is already recorded, not left as a note for you).
> ⚠️ English by policy (`docs/core/playbook/LANGUAGE.md`); its only reader is you. Saeed gets his
> report in chat, in Persian.
> App and phase: **`bazaar`, phase `24`**, pack at `docs/bazaar/tasks/phase-24/STEP-3-PACK.md`
> (this step's pack — `PACK.md` is step 1's).

## Where the phase stands

**Steps 1 and 2 are complete. Step 3 — the report engine — is packed into 14 cards, and waves 1
through 7 have landed and been manager-verified. Twelve cards are closed.** `main` is clean of
anything of mine, **nothing is in flight**, no worker holds uncommitted work.

🔴 **The split verdict on ت۴۸ is resolved, in the engine's favour.** Card 36 closed both of card 32's
findings: `definition.grouping` is implemented and a line-level row shape exists. **ت۴۹ is whole** —
the engine now emits the grouped result that card 28's renderer and card 29's exporter were already
written to consume, and دفتر روزنامه has its date column. Four reports run on the engine.

**Two cards remain, and both are ready to dispatch.** Card 35 is **unblocked** (Saeed answered س۵) and
already amended; card 31 is the step's final verification.

## Cards — step 3

Full detail in [`STEP-3-PACK.md`](./STEP-3-PACK.md); every card is one file under [`cards/`](./cards/).
Step 2's cards 12–22 are all ✅.

| # | status | agent used | commit | note |
|---|---|---|---|---|
| 23 | ✅ | `impl-build` | `207f627f` | `ReportDefinition` table + migration (wave 1, `BZR-M6`) |
| 24 | ✅ | `impl-build` | `13c0be28` | `packages/core/export` (wave 1, `BZR-M6`) |
| 25 | ✅ | `impl-chore` | `41b60dbe` · `88f8c392` | step-2 leftover + `formatRial` (wave 1, `BZR-M6`) |
| 26 | ✅ | `impl-build` | `44a62e3f` · `6504fda4` | wave 2. The engine. Its two gaps are **now closed by card 36** |
| 33 | ✅ | `impl-build` | `3d635c88` | wave 2. ت۵۳'s `status` column (`BZR-M7`) |
| 34 | ✅ | `impl-build` | `70d00c86` | wave 2. Generic watermark (`BZR-M7`) |
| 27 | ✅ | `impl-build` | `217773f1` | wave 3, `BZR-M8`. The API |
| 28 | ✅ | `impl-feature` | `32819ee1` · `af032fb1` · `44b4b8d2` | wave 4, `BZR-M8`. ⚠️ four rows deferred to card 31 |
| 29 | ✅ | `impl-build` | `eb2e5318` | wave 4, `BZR-M8`. The export endpoint |
| 30 | ✅ | `impl-feature` | `984d09d4` | wave 5, `BZR-M9`. Trial balance is real |
| 32 | ✅ | `impl-feature` | `e00f23e9` · `29f2e5ef` · `e10fa1bb` · `1cb8e0a6` | wave 6, `BZR-M9`. The دفاتر. Its two findings became card 36 |
| 36 | ✅ | `impl-build` | `5744ad17` · `44de5803` | **wave 7, `BZR-M10`.** ت۴۹ whole. 5 files, verified; `rollup.ts` untouched |
| 35 | ⬜ **ready — dispatch this first** | `impl-build` | none | **UNBLOCKED.** س۵ answered 1405/07/13; the card's step-1 stop condition is released **in the card** |
| 31 | ⬜ not started | `impl-verify` | none | wave 8, last card of the step. Runs **after** 35 |

**Nothing is in flight.** Card 36's worker completed and committed; I verified its output and then
dispatched nothing further.

## Decisions already made — do not relitigate

ت۱–ت۱۵ in `PACK.md`/`STEP-2-BRIEF.md`; ت۱۶–ت۳۲ in `STEP-2-PACK.md`; ت۳۳ in `STEP-3-BRIEF.md` §7;
**ت۳۴–ت۵۴ in [`STEP-3-PACK.md`](./STEP-3-PACK.md)'s decisions section.** Read them there **once** and
move on. The ones a fresh session is most likely to reopen:

- **ت۳۱ — the ledger's base unit is RIAL.** Still the most expensive thing to forget: the toman→rial
  ×10 belongs at the `PostingRule` boundary in **step 4**, and no test catches its absence because the
  entry stays balanced.
- **ت۳۳ — Excel and PDF live in `packages/core/export`, not `apps/bazaar`.** Card 28 is the one
  bounded exception (it imports the React half).
- **ت۴۵ — the engine is `/api/accounting/reports/**`; `app/(protected)/reports/` is untouched.** That
  directory is the phase-9 POS sales dashboard. Every card has honoured it.
- **ت۴۶ — nothing under `components/reports/**` may know a report.** 🔴 **Now measured twice:** card 32
  added reports two-to-four with zero renderer/API files, and card 36 rewrote the runner contract with
  zero renderer/API files. This is the step's strongest result.
- **ت۴۹ — `ReportResult` is grouped; the trial balance is the degenerate one-group case.** ✅ **No
  longer half-built — card 36 closed it.** Verified live: the ledgers return groups with non-null
  header and subtotal; the trial balance still returns one group with `key`/`header`/`subtotal` null.
- **ت۵۲ — a grouped report exports as flat detail rows** with the group as a leading column; subtotal
  rows never become xlsx rows. ✅ It has now met **real** grouped data (card 36 row ۹), not only the
  hand-built fixture. ⚠️ But see the caveat under «Open questions» — the fixture's groups are singletons.
- **ت۵۳ — a saved report has `status: DRAFT | FINAL`**, `isShared` beside it. Two values, not four.
- **§۴-۲ platform policy stays in `accounting-suite.md`** — reference it, do not copy. **Dev data is
  never wiped**; a card needing a blank slate makes a new organization.

## 🔴 Live dev fixture state — corrected by me from `psql`, and two inherited numbers were WRONG

**Read this before writing or repeating any acceptance row about how many rows or groups a report has.**
Two figures that this pack carried for three sessions — and that `BZR-M9`'s handoff told every card to
repeat — were wrong. Full detail in [`STEP-3-PACK.md`](./STEP-3-PACK.md) «Fixtures by id».

- Org `80727180-0da7-48c8-bcf6-b1e34a90a013` (لوازم‌التحریر نمونه): **366 accounts**; the **364
  originals are the ت۱۲ witness** → filter `WHERE "createdAt" < '2026-09-27'`, never `count(*) = 364`.
- 🔴 **8 journal entries in this org, not 9** — 6 `DRAFT` + 2 `FINALIZED`. The «9» is the count across
  **all** organizations, mislabelled as this org's by `BZR-M8` and `BZR-M9`.
- 🔴 **A correct دفتر کل here has 2 groups under the DEFAULT status set, not 3.** 3 accounts carry
  movement across any status; only **2** excluding `DRAFT`, and ت۳۹ excludes `DRAFT` by default. The
  card-36 worker caught this and `psql` confirmed it. **Always state the status set when you state a
  count for this fixture.** Told «3 groups», a verifier reads a correct report as a defect — the exact
  failure that note existed to prevent, inverted.
- ⚠️ The group count is **insensitive to the date range**: a range matching nothing still returns 2
  groups with a footer of 0, because the ledgers emit a group per account with movement *ever*.
  `includeZeroRows` exists on the trial balance but not in the ledgers' `COMMON_DATE_AND_STATUS`.
  **Not card 36's doing** (row ۴'s byte-identical trial balance proves it changed no row selection).
- ⚠️ **The run endpoint takes GREGORIAN dates.** Feeding it `1405-01-01` is silently accepted and
  `meta.dateRange` then reports year **۷۸۲**. Read `meta` on every manual run.
- Org `f9cd248a-92cf-4594-9d56-eda52ffe7a48` (آوین): 3 book sets — the only place rule 7 is provable.
- **`ReportDefinition` has 8 rows**, `User` is **6** — both unchanged by wave 7. Trap ۱۰ stays closed.
- 🔴 **The db container is `atlas-postgres-dev`, not `atlas-db-dev`.** A `grep` for `db` in `docker ps`
  misses it and reads as "the database container does not exist".
- Logins: [`DEV_LOGINS.md`](../../DEV_LOGINS.md). **Do not go discover the password.**
- Direct `psql`: user `atlas`, db `bazaar_db` (`-U postgres` fails). `JournalLine`'s FK is
  **`journalEntryId`**, not `entryId` — cost me one failed query.

## Open questions

**None blocking. س۵ is closed.**

- **س۵ — ✅ CLOSED** by Saeed, 1405/07/13: **`nexus` stays, and the npm registry is that same mirror.**
  The repo `.npmrc` and `docker/.npmrc` already encode exactly that, so the answer needed **no file
  change** — it released a blocker rather than creating work. `~/.npmrc` pointing at
  `registry.npmjs.org` is a **host-level leftover outside this repository**, explicitly not this
  phase's business; for pnpm a project-level `.npmrc` outranks it anyway. Card 35's step-1 stop
  condition is released **in the card itself**. Do not re-open this and do not edit any `.npmrc`.
- ⚠️ **Unsettled, and it is card 31's to close, not a new question:** passing `statuses: ["DRAFT", …]`
  explicitly to the run endpoint did **not** change my group count, although `statuses` is the correct
  parameter key (`ledgers.ts:33`, `trial-balance.ts:71`) and `meta.statuses` correctly prints the
  *default* set when none is passed. **Whether the explicit parameter is honoured is unproven in either
  direction.** It belongs to cards 26/27, not 36. Card 31 settles it by printing `meta.statuses` for a
  run that passes `DRAFT` and confirming it differs.
- ⚠️ **ت۵۲'s export proof is real but narrow.** `GENERAL_LEDGER`/`SUBSIDIARY_LEDGER` reuse card 26's
  pre-aggregated `JOURNAL_LINES` dataset, so every group against this fixture is a **singleton**. The
  worker added a synthetic multi-row `buildGroups` unit test to cover the mechanism, which was the
  right instinct — but **no live run has yet exported a multi-row group.** Card 31 should say so
  plainly rather than claiming more.
- **س۴ — CLOSED** by the manager: a maturity-ledger row for reporting, **yes, but at retro.**
  `ledger.sh best reports` still returns `unknown`; **`bazaar/accounting-reports` has no module row at
  all yet**, and `MATURITY_LEDGER.md` §4 says the manager who saw the cards writes it — so it is yours
  or a successor's, not an ops session's. The ledger-build session asked me to write it on 1405/07/13
  and I declined **for a reason, not from reluctance**: card 31 is the step's own verification card and
  it has not run, so writing the row now claims a level nothing has substantiated. 🔴 **Write it at the
  retro, after card 31 closes**, and the honest level is **L2 / local** — same as
  `bazaar/accounting-ledger` — until phase 25's Playwright card.
  ⚠️ A concurrent `CORE-M2` session is actively re-layering core rows in
  `docs/core/ops/ledger/modules.jsonl` — **do not commit that file**, it is theirs.

## Traps found this session

1. 🔴 **Preflighting a wave the previous session had not preflighted paid again — four waves running.**
   Card 36 said to delete «the two» stale comments in `ledgers.ts`; there are **three** blocks (`:7–10`,
   `:49–52`, `:79–81`). Missing one leaves the file apologising for a limitation that no longer exists.
   Fixed before dispatch (`e9a0fed1`). → **Preflight every wave, and check what preflight cannot:
   line numbers, comment counts, and whether a "no consumers left" grep is actually true.**
2. 🔴 **I made `BZR-M9`'s exact recorded mistake, having read the record.** I passed `--port 3007` to
   `preflight.sh`; `--port` is for a *new* app and 3007 is correctly mapped, so it reported a false
   failure — the identical slip `BZR-M9` logged one session earlier. A handoff note did not prevent it.
   → **This belongs in the script's own `--help` text, not in another handoff.** Worth doing at retro.
3. ✅ **The «reserved seam» check is worth running even when it clears.** `BZR-M9`'s trap 3 was a card
   forbidding a file in which a closed card had reserved a line for it. Before repeating card 36's
   prohibitions I grepped `apps/bazaar` and `packages/core/export` for `کارت ۳۶` — **no match**, so
   hardening them was safe. Two commands, and it converts an unknown into a known.
4. 🔴 **Chasing a worker's odd number cleared the worker for the fifth consecutive session — and for
   the first time corrected the pack.** The card-36 worker reported **8** journal entries where my own
   prompt said 9, and 2 groups where my prompt said 3 in bold red. `psql` confirmed the worker on both.
   → **Verification is still mostly a clearing function. But when a worker contradicts an inherited
   number, suspect the number — an inherited figure has been repeated, not re-measured.**
5. **A number restated across sessions decays into an assertion.** Both wrong figures were originally
   *measured* truthfully and then *mislabelled by scope* (all-orgs vs one org; any-status vs default).
   Nothing in three handoffs caught it because each one copied the figure forward.
   → **When you restate a measured number, restate its scope with it.** Reusable beyond this phase.
6. **The separate-message "no browser tools" instruction is now 8 of 8.** Saying which rows are
   **static** and, this time, that **no row genuinely needed a browser**, produced a worker that proved
   all eleven rows with `curl`/`psql`/`node`/`vitest` and deferred nothing.
7. 🔴 **A concurrent session commits to this checkout while you work.** Three `CORE-M2` commits landed
   between my dispatch and my verification, and `docs/core/ops/ledger/sessions.jsonl` is append-only —
   my `add-session` row and theirs could not be separated, so `58bd6600` carries both, stated in its
   own message. → **`git add <exact paths>`, and when an append-only shared file forces you to carry
   someone else's line, say so in the commit rather than hiding it.**

Traps 2 and 5 are the reusable ones and belong in `PITFALLS.md` at retro (ت۳۰ and ت۳۱ are free), along
with `BZR-M9`'s traps 2 and 3, which are still unpromoted.

## Tools and scripts created or changed this session

**None created or changed by me.** Used: `./scripts/ops/preflight.sh` (wave 7: 9 of 9 real checks
passed, one false failure of my own making, one real card defect found beyond it),
`./scripts/ops/ledger.sh` (recorded `BZR-M10`; `next-code bazaar` now returns `BZR-M11`),
`./scripts/ops/session-report.sh --self`. Docs changed outside this phase: **none** — the one ledger
commit is the session row.

🔴 **`ledger.sh` changed under me, and it will affect your own `add-session` call.** The ledger-build
session reports that `add` now **validates evidence for real** (`52f6ffca`): a `commit:` sha must
resolve, a `doc:` path must exist, and multi-token evidence like `commit:a,doc:b` is validated **per
token** — so a row that used to be accepted can now be **rejected** until every reference is correct.
`best`/`show` also print `why` now (`058806d7`). Budget for one retry on your handoff's ledger row, and
check the sha and path you cite before running it.
⚠️ That session also ran `git checkout -- docs/core/ops/ledger/modules.jsonl` on 1405/07/13 and
discarded ~13 uncommitted rows belonging to `CORE-M2`. **Nothing of this phase's was lost** — I checked;
my only ledger write was the committed session row. Recorded because it is the second concurrent-session
collision in this checkout in one day (see trap 7).

## Do this first

1. **Check `db` separately** — the container is **`atlas-postgres-dev`** (ت۲۸: the app's `Up` proves
   nothing either way; six sessions, six checks, three found it down). Then bring up **by app name**:
   `docker compose -f docker-compose.dev.yml up -d bazaar`.
   ⚠️ **Tell Saeed about kalapix, and note what is new:** `atlas-kalapix-dev` (`Exited 0`) and
   `atlas-kalapix-worker-dev` (`Exited 137`) have been down **8 days**, and 🔴 **`atlas-kalapix-api-dev`
   was `Exited (243)` after only 6 hours — `BZR-M9` started it and it fell over by itself.** So that
   one **crashes**; it is not merely switched off. kalapix is always-on per `~/projects/AGENTS.md`
   rule 2 and the decision is Saeed's — I neither stopped nor started the other two.
2. **Dispatch card [35](./cards/35.md), alone.** It is `impl-build`, **unblocked**, and already amended
   by me: read its «س۵، answered» block — the step-1 stop condition is released and it must not stop
   there a second time. Its real job is rows ۲–۷: does the lockfile card 28 rewrote install across all
   **27** workspace projects, and does `@atlas/print` resolve from `apps/bazaar`? 🔴 **Do not run it
   concurrently with anything that builds** — its own `must:` forbids it, and its row ۷ runs
   `npx tsc --noEmit` inside `apps/bazaar`. That is exactly why I did not pair it with card 36.
3. **Then card [31](./cards/31.md) — wave 8, the last card of the step,** `impl-verify`. Its four
   inherited rows plus two caveats are in `STEP-3-PACK.md` under «Rows deferred to card 31». Do not let
   it re-derive them; do not let it re-report card 29's `pdf-lib` false positive (the card's own grep is
   mis-scoped and the pack says so). ✅ **Card 29 · ۴ب/۹ج can now be re-run against the real دفتر کل —
   card 36 has landed, so the blocker `BZR-M9` flagged is gone.** Give it the three items under «Open
   questions»: settle the `statuses` parameter, say plainly that no live run has exported a multi-row
   group, and read neither the 2-group count nor the zero-amount groups as a regression.
4. 🔴 **Tell every card the corrected fixture numbers** — 8 entries in the sample org, **2 groups under
   the default status set**, and that the date parameters are **Gregorian**. The old «9 entries / 3
   groups» wording is wrong and is the single most likely way a worker or verifier misreads this data.
5. **Verify every worker claim against the repo.** Seven consecutive sessions. It mostly *clears* a
   worker who looked wrong — and this session it also corrected the pack, so when a worker contradicts
   an inherited number, suspect the number.
6. **Measure at the wave boundary, then decide.** `BZR-M8` closed two waves in 210k, `BZR-M9` two in
   205k, I closed one plus Saeed's decision in 208k. Neither is a rule —
   `./scripts/ops/session-report.sh --self` at the boundary is. Two cards remain, and **card 31 closing
   is the end of step 3**, so a retro (`/impl-retro`) is the natural next thing after it.
