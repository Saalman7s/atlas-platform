# HANDOFF — bazaar / phase 24 — ✅ **PHASE CLOSED**

> 🔴 **Closed by Saeed on 1405/07/14, at the end of step 3, by manager `BZR-M13` (`81c60f8b`).**
> **There is no successor manager for this phase and no step-4 pack.** The retro has landed
> (`9f7d1756`) and the maturity-ledger row is written, so §۶.۵'s «a phase is not finished until its
> retro has landed» is satisfied. Everything below this banner is `BZR-M11`'s handoff, kept because
> its decisions and fixture measurements are still the truth about this code; only the two sections
> marked **UPDATED BY `BZR-M13`** have moved.
>
> **If you are opening the accounting suite again, do not start here** — start at
> [`ROADMAP.md`](../../ROADMAP.md) row ۲۴, which now carries both carry-forward items (the line-level
> دفتر کل, ت۵۵, and the toman→rial ×10 at the `PostingRule` boundary, ت۳۱).

---

# (`BZR-M11`'s handoff — step 3 COMPLETE)

> Written by manager session `BZR-M11` (`186685a9`) on 1405/07/13, at **23% context** (229k of 1M).
> Predecessor handoff: `BZR-M10`'s, in git history (before `033f3fb5`).
> Next session code: run `./scripts/ops/ledger.sh next-code bazaar`. ⚠️ It will **not** be `BZR-M12` —
> I claimed that one for a different session (see «Not yours» below). `BZR-M11`'s own row is recorded.
> ⚠️ English by policy (`docs/core/playbook/LANGUAGE.md`); its only reader is you. Saeed gets his
> report in chat, in Persian.
> App and phase: **`bazaar`, phase `24`**. Pack: `docs/bazaar/tasks/phase-24/STEP-3-PACK.md`
> (`PACK.md` is step 1's).

## Where the phase stands

**Step 3 is complete. All 14 cards (23–36) are closed across 8 waves.** `main` is clean of anything of
mine, **nothing is in flight**, no worker holds uncommitted work, and there are **no blocking open
questions**.

**Your first job is the retro (`/impl-retro`), not a card.** That is the natural end of a step, and
this session produced more retro material than any before it — three card defects caught before
dispatch, two refuted acceptance rows, and a broken numbering scheme in `PITFALLS.md` itself.
Step 4 is a separate pack that does not exist yet.

## Cards — step 3

Full detail in [`STEP-3-PACK.md`](./STEP-3-PACK.md); every card is one file under [`cards/`](./cards/).
Step 2's cards 12–22 are all ✅. **All of step 3 is ✅:**

| # | status | agent used | commit | note |
|---|---|---|---|---|
| 23 · 24 · 25 | ✅ | `impl-build` · `impl-chore` | `207f627f` · `13c0be28` · `41b60dbe`+`88f8c392` | wave 1, `BZR-M6` |
| 26 · 33 · 34 | ✅ | `impl-build` | `44a62e3f`+`6504fda4` · `3d635c88` · `70d00c86` | wave 2, `BZR-M6`/`BZR-M7`. 26 is the engine |
| 27 | ✅ | `impl-build` | `217773f1` | wave 3, `BZR-M8`. The API |
| 28 · 29 | ✅ | `impl-feature` · `impl-build` | `32819ee1`+`af032fb1`+`44b4b8d2` · `eb2e5318` | wave 4, `BZR-M8` |
| 30 | ✅ | `impl-feature` | `984d09d4` | wave 5, `BZR-M9` |
| 32 | ✅ | `impl-feature` | `e00f23e9` · `29f2e5ef` · `e10fa1bb` · `1cb8e0a6` | wave 6, `BZR-M9`. The دفاتر |
| 36 | ✅ | `impl-build` | `5744ad17` · `44de5803` | wave 7, `BZR-M10`. ت۴۹ whole |
| 35 | ✅ **closed, no commit** | `impl-build` | none — and that is the pass | wave 8, me. Lockfile is valid |
| 31 | ✅ **closed — pass with two gaps** | `impl-verify` | none (read-only) | wave 8, me. Last card of the step |

**Nothing is in flight.** Both wave-8 workers completed; I verified both against the repo.

## Decisions already made — do not relitigate

ت۱–ت۱۵ in `PACK.md`/`STEP-2-BRIEF.md`; ت۱۶–ت۳۲ in `STEP-2-PACK.md`; ت۳۳ in `STEP-3-BRIEF.md` §7;
**ت۳۴–ت۵۴ in [`STEP-3-PACK.md`](./STEP-3-PACK.md)'s decisions section.** Read them there **once** and
move on. The ones a fresh session is most likely to reopen:

- **ت۳۱ — the ledger's base unit is RIAL.** Still the most expensive thing to forget: the toman→rial
  ×10 belongs at the `PostingRule` boundary in **step 4**, and no test catches its absence because the
  entry stays balanced.
- **ت۳۳ — Excel and PDF live in `packages/core/export`, not `apps/bazaar`.** Card 28 is the one bounded
  exception (it imports the React half). ✅ **Measured by card 31: zero library imports leaked into the
  app**, and `@atlas/export` appears at exactly four sanctioned sites.
- **ت۴۵ — the engine is `/api/accounting/reports/**`; `app/(protected)/reports/` is untouched.** That
  directory is the phase-9 POS sales dashboard. Every card honoured it.
- 🔴 **ت۴۶ / §۴-۱ — RESTATED by card 31, and you must use the new wording.** The old form («a new report
  touches nothing but a dataset file and a definition file») is **false** and was never achievable.
  The true, measured form: **a new report costs one dataset file, one definition file, one `case` in the
  dataset switch in `runner.ts`, and one row per report in the catalogue barrel — and touches ZERO
  renderer files and ZERO API route files.** Measured twice (cards 32 and 36). Registration is not
  leakage; the `runner.ts` seam was deliberately reserved by card 26.
- **ت۴۹ — `ReportResult` is grouped; the trial balance is the degenerate one-group case.** ✅ Whole
  since card 36. ⚠️ But see س۶ — the grouped path's non-degenerate case is live-exercised by nothing.
- **ت۵۲ — a grouped report exports as flat detail rows**, subtotal rows never become xlsx rows.
  ⚠️ **Proven only by one synthetic unit test.** See س۶.
- **ت۵۳ — a saved report has `status: DRAFT | FINAL`**, `isShared` beside it. Two values, not four.
- **§۴-۲ platform policy stays in `accounting-suite.md`** — reference it, do not copy. **Dev data is
  never wiped**; a card needing a blank slate makes a new organization.

## 🔴 Live dev fixture state — re-measured by me from `psql`, and it agrees with `BZR-M10`

**State the status set whenever you state a row or group count.** Full detail in
[`STEP-3-PACK.md`](./STEP-3-PACK.md) «Fixtures by id».

- Org `80727180-0da7-48c8-bcf6-b1e34a90a013` (لوازم‌التحریر نمونه): **366 accounts** (the 364 originals
  are the ت۱۲ witness → filter `WHERE "createdAt" < '2026-09-27'`, never `count(*) = 364`).
- **8 journal entries in this org** — 6 `DRAFT` + 2 `FINALIZED`. **9 is the all-organizations count**;
  card 31's row ۱۳ («≥ 9») wants that one.
- **A correct دفتر کل here has 2 groups under the DEFAULT status set**, 3 with `DRAFT` included.
  ت۳۹ excludes `DRAFT` by default.
- ✅ **`statuses` IS honoured — this was `BZR-M10`'s open question and it is now closed.** The group
  count staying at 2 either way is correct and proves nothing; **the footer is what moves.** Default →
  `data.meta.statuses` = «بررسی‌شده، تأییدشده، قطعی‌شده», footer `500000`/`1500000`. With
  `statuses: ["DRAFT",…]` → `3740000`/`1340000`. Measured by the card-31 verifier and re-measured by me.
  **The path is `data.meta.statuses`, not `meta.statuses`** — a top-level lookup returns `None`.
- ⚠️ The group count is **insensitive to the date range** (empty range still returns 2 groups, footer 0).
  Not a regression — the ledgers emit a group per account with movement *ever*.
- ⚠️ **The run endpoint takes GREGORIAN dates.** `1405-01-01` is silently accepted and `meta.dateRange`
  then reports year **۷۸۲**. Read `meta` on every manual run.
- **Account `nature` distribution, all orgs: `DEBIT` 276 · `CREDIT` 134 · `STRICT_DEBIT` 2 · `NONE` ZERO.**
  So card 31's row ۱۱ negative half is untestable, and `STRICT_DEBIT` exists although no acceptance row
  in step 3 mentions it.
- `ReportDefinition` **8** rows, `User` **6** — unchanged through waves 7 and 8.
- 🔴 **The db container is `atlas-postgres-dev`, not `atlas-db-dev`.** A `grep db` in `docker ps` misses it.
- Direct `psql`: user `atlas`, db `bazaar_db` (`-U postgres` fails). `JournalLine`'s FK is
  **`journalEntryId`**, not `entryId`.
- Logins: [`DEV_LOGINS.md`](../../DEV_LOGINS.md), with a working `curl` login recipe at the bottom.
  **Do not go discover the password.**
- **Workspace size is 49 projects**, not 27 (10 apps + 24 `packages/core` + 7 `packages/aatilis` +
  4 `packages/ai-print` + 3 `services` + root). `AGENTS.md` agrees and says the old 27 is «worse than
  useless» as a threshold.

## Open questions — **UPDATED BY `BZR-M13`: all closed**

**None.** س۶ was the last one and Saeed answered it on 1405/07/14: **both shapes** — the per-account
summary stays and the line-level دفتر کل is added beside it (**ت۵۵**, written into
[`STEP-3-PACK.md`](./STEP-3-PACK.md)). He also closed the phase at the end of step 3, so that card
belongs to whichever step next opens the accounting suite, not to a step 4 of this phase. 🔴 **It is
also the only card that can give ت۵۲ a live proof**, and it must carry that acceptance row.
س۴ is closed and **done**: the `bazaar/accounting-reports` row is in the maturity ledger at
**L2 / local**, with all six cited shas and the cited test command run before the row was written
(`npx vitest run lib/accounting/report` → 3 files, 26 tests, green).

The original text of the open questions follows, unchanged, for the record.

- 🔴 **س۶ — NEW, for Saeed, and it is a product question, not a bug.** `GENERAL_LEDGER` and
  `SUBSIDIARY_LEDGER` return **one row per account**: `datasets/journal-lines.ts` does
  `db.journalLine.groupBy({ by: ['accountId'] })` in SQL, and the definitions then declare
  `grouping: { key: 'accountId' }` — grouping on the key the dataset already collapsed. **So a
  multi-row group is mathematically impossible on that dataset for ANY fixture**, not just this one.
  `JOURNAL_BOOK` uses the row-level dataset but declares `grouping: null`. **The one combination that
  would produce a multi-row group — row-level dataset plus `grouping: {key:'accountId'}` — exists in
  the code and is wired nowhere.** A statutory دفتر کل normally shows the individual postings per
  account with a running balance. Ask Saeed which form he wants; the answer decides whether this is a
  step-4 card or nothing. **Consequence either way: ت۵۲'s doubled-sum failure mode has no live report
  that can exercise it.**
- **س۴ — CLOSED by the manager, and now DUE: write the maturity-ledger row at the retro.**
  `bazaar/accounting-reports` still has **no module row**. `BZR-M10` declined to write it because
  card 31 had not run. **It has now run and passed**, so write it at the retro. The honest level is
  **L2 / local** — same as `bazaar/accounting-ledger` — until phase 25's Playwright card. Use
  `./scripts/ops/ledger.sh add --app bazaar --module accounting-reports …`; evidence is now validated
  per token, so check every sha and path you cite.
- **س۵ — CLOSED** (nexus stays; the mirror is the registry). Needed no file change. Do not reopen it
  and do not edit any `.npmrc`. ✅ Card 35 then proved the lockfile valid against it.

## Traps found this session

1. 🔴 **Three card defects found before dispatch, in two waves — and all three were numbers or
   commands nobody had run.** (a) Card 35 required `Scope: all 27 workspace projects` in six places;
   the real figure is **49**, and `AGENTS.md` already said so and already called 27 «worse than
   useless». (b) Card 31's row ۷ grep (`xlsx|pdf-lib|@atlas/export`) was guaranteed to match four
   **sanctioned** sites. (c) Card 31's row ۱۱د grep matched exactly one line — **a comment asserting
   the very property the row was testing.** → **Run every «this must return no match» grep before you
   dispatch it. A grep is a claim, and an unrun grep is an assertion.** Six consecutive waves have now
   found a defect this way.
2. 🔴 **An acceptance row that states a file-count invariant must be checked against the seams earlier
   cards reserved.** Card 31's row ۲ب — the step's single most load-bearing claim — demanded card 32
   touch «nothing in the rest of `lib/accounting/report/`», while card 26 had **deliberately reserved a
   line in `runner.ts` for card 32**, and `BZR-M9`'s trap 3 had already recorded exactly that collision.
   The row was refuted as worded and the decision had to be **restated, not defended** (see ت۴۶ above).
   → **Reusable. Belongs in `PITFALLS.md` at the retro.**
3. 🔴 **«ت۳۰ and ت۳۱ are free» in my own brief was wrong, and `PITFALLS.md` has a DUPLICATE ت۳۱.**
   ت۳۰–ت۳۴ are all taken, and ت۳۱ appears twice — `PITFALLS.md:1002` and `:1109`. **The retro must fix
   the numbering before adding anything**, or it will create a third ت۳۱. Next genuinely free number
   is **ت۳۵**. I added nothing, deliberately: appending under a broken scheme at the end of a session
   is how the duplicate got there.
4. ⚠️ **A 60-turn limit is not an API cap.** The card-31 verifier stopped at its turn limit with one
   row reported. Resuming the **same** agent with `SendMessage` — first instruction «persist what you
   have already proven to disk before anything else», via a `Bash` heredoc since `impl-verify` has no
   `Write` tool — recovered it, and it finished 14 rows. → **Same rule as the cap, different cause.
   Make «write down what you have» the first instruction, not «continue».**
5. ✅ **Chasing an odd number cleared the *manager* this time, for the first time in seven sessions.**
   The verifier reported 3 matches for row ۱۱د against the 1 I had written. Re-running without the
   `head` that could have truncated me gave **1** — it had reconstructed its own regex rather than
   using the card's, so the two numbers answered different questions. → **The rule «when a worker
   contradicts an inherited number, suspect the number» still holds; this session is the exception
   that shows you must re-measure rather than concede.**
6. ⚠️ **An inherited open question may already be closed by a rule change elsewhere.** `BZR-M10` asked
   me to put kalapix's downtime to Saeed. `~/projects/AGENTS.md` rule 2 had been rewritten by Saeed on
   **1405/07/08** — kalapix is no longer always-on and its downtime is cited there as *evidence the
   rule was stale*. → **Before escalating an inherited question, check whether the rule it rests on
   moved.** (`dev_stack.py` still hard-codes kalapix in its refusal list; it lives in `aatilis_ops`,
   so it is stale and not this repo's to fix — `AGENTS.md` says so.)
7. ⚠️ **`db` was down again — fourth time in seven checks.** `atlas-bazaar-dev` was `Up 12 minutes`
   while `atlas-postgres-dev` had been `Exited (0)` for 6 hours: the app had been answering `307` with
   no database behind it. **Down is now the majority case, not the exception.**
8. ⚠️ **`ledger.sh` leaves `docs/core/ops/ledger/sessions.jsonl.lock` behind** (zero bytes, untracked)
   after a completed `claim`. Harmless but it is noise in a checkout where several sessions already
   have to tell their files apart. Retro candidate, in `scripts/ops`.

Traps 1, 2, 4 and 5 are the reusable ones. `BZR-M9`'s traps 2 and 3 and `BZR-M10`'s traps 2 and 5 are
**still unpromoted** — four sessions of backlog. The retro should clear all of it in one pass, after
fixing the numbering.

## Tools and scripts created or changed this session

**None created or changed by me.** Used: `./scripts/ops/preflight.sh` (waves 8a and 8b — 8 checks each,
0 failures, and ✅ **I did not pass `--port`**, the slip `BZR-M9` and `BZR-M10` both made),
`./scripts/ops/ledger.sh` (claimed `BZR-M12`, recorded `BZR-M11`), `./scripts/ops/session-report.sh --self`,
`./scripts/ops/card-audit.sh` (not needed — neither wave-8 card produced a commit to audit).

🔴 **`preflight.sh --help` still does not say what `--port` is for.** I read it to confirm: its example
shows `--port 3012` with no word that it is for a **new** app, so passing it for an existing mapped
port produces a false failure. Two sessions made that mistake and a third (me) avoided it only by
remembering a handoff note. **This is a two-line fix to the script's help text and it is the single
highest-value retro item**, because it is the only trap here that a document has twice failed to prevent.

## ⚠️ Not yours — other sessions share this checkout

- **`BZR-M12` is claimed and is NOT your code.** It is a bazaar manager session for deploying the
  «آیه» instance on `ayeh.aaween.ir` (a chip Saeed asked me for, unrelated to phase 24).
  Run `./scripts/ops/ledger.sh next-code bazaar` for yours.
- `docs/core/ops/ledger/modules.jsonl` belongs to `CORE-M2`. **Do not commit it.**
- `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md`, `docs/core/ops/TOKEN_ECONOMY.md` and
  `scripts/ops/ledger.sh` are modified by another session right now. `apps/ai-print/types/`,
  `docs/core/integrations/zohal/*` and the vakil-yar PDF are other sessions' untracked files.
  **`git add <exact paths>` only. Never `git add -A`.**

## Do this first — **UPDATED BY `BZR-M13`: items 1 and 2 are DONE, 4 is withdrawn**

✅ **1 — retro landed, `9f7d1756`.** `PITFALLS.md`'s duplicate ت۳۱ is fixed (the `git checkout` entry
became **ت۳۵**; ت۳۱ stayed with the Jalali-date entry because `docs/kalapix/tasks/closeout/cards/02.md:56`
cites that number). Four sessions of backlog cleared as **ت۳۶–ت۳۹**, plus corrections inside ت۱, ت۲۸,
ت۲۹ and ت۳۴. `preflight.sh --help` now says `--port` is for a **new** app, and the script warns at the
moment of the false failure. New guard so a third ت۳۱ cannot happen: `./scripts/ops/pitfall-next.sh`.

✅ **2 — س۶ put to Saeed and answered** (see «Open questions» above).

⬜ **3 — still true and still worth doing**: check `db` separately. `BZR-M13` checked on 1405/07/14 and
it was **UP** (`atlas-postgres-dev` healthy, with `core` and `redis`) — **4 of 8 checks across this
phase have found it down**, now recorded in ت۲۸ with that tally. `atlas-minio-dev` was down and bazaar
does not need it. `atlas-kalapix-api-dev` was up this time; `atlas-kalapix-worker-dev` has been
`Exited (137)` for 10 days — both kalapix's business, reported not acted on.

🚫 **4 — withdrawn.** Step 4 gets no pack: Saeed closed the phase. ت۳۱ (RIAL at the `PostingRule`
boundary) is now carried in [`ROADMAP.md`](../../ROADMAP.md) row ۲۴ instead of here, because a
phase-local handoff is not read again once the phase closes (§۶.۵).

### The original list, for the record

1. **Run `/impl-retro`.** Step 3 is finished and this is its retro. Four sessions of unpromoted traps
   are listed above. 🔴 **Fix `PITFALLS.md`'s duplicate ت۳۱ (`:1002` and `:1109`) before adding
   anything**, and start new entries at **ت۳۵**. Highest-value single item: **two lines in
   `preflight.sh --help` saying `--port` is for a new app.** Then write the
   `bazaar/accounting-reports` module row at **L2 / local** (س۴, now due).
2. **Put س۶ to Saeed** — the دفتر کل question above. It is a product decision, it is the only thing
   standing between ت۵۲ and a live proof, and it shapes step 4. Give him the measurement, not the code:
   the ledgers return one row per account because the dataset aggregates in SQL on the same key the
   report groups on.
3. **Check `db` separately before anything that touches data** — `atlas-postgres-dev`, and bring up by
   app name: `docker compose -f docker-compose.dev.yml up -d bazaar`. All four containers were up and
   healthy when I finished; `bazaar` is the always-on app now (`~/projects/AGENTS.md` rule 2) — do not
   stop it. ⚠️ `atlas-kalapix-api-dev` crash-exits with code 243 on its own; that is kalapix's business,
   **report it, do not stop on it**.
4. **Step 4 has no pack.** If Saeed wants it started, that is an `impl-architect` card, and ت۳۱ (RIAL)
   is the decision it must honour at the `PostingRule` boundary — the ×10 that no test catches.
