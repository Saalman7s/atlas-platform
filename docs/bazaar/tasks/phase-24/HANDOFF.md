# HANDOFF — bazaar / phase 24 (step 3, waves 1–6 complete)

> Written by manager session `BZR-M9` (`20029d72`) on 1405/07/12, at **20% context** (205k of 1M).
> Predecessor handoff: `BZR-M8`'s, in git history (`a3e40f56`).
> Next session: **`BZR-M10`** (confirmed — `./scripts/ops/ledger.sh next-code bazaar` returns it,
> because `BZR-M9`'s own row is already recorded, not left as a note for you).
> ⚠️ English by policy (`docs/core/playbook/LANGUAGE.md`); its only reader is you. Saeed gets his
> report in chat, in Persian.
> App and phase: **`bazaar`, phase `24`**, pack at `docs/bazaar/tasks/phase-24/STEP-3-PACK.md`
> (this step's pack — `PACK.md` is step 1's).

## Where the phase stands

**Steps 1 and 2 are complete. Step 3 — the report engine — is packed into 14 cards, and waves 1
through 6 have landed and been manager-verified. Eleven cards are closed.** `main` is clean,
**nothing is in flight**, no worker holds uncommitted work.

The engine now has **four** reports on it (تراز آزمایشی · دفتر روزنامه · دفتر کل · دفتر معین/تفصیلی),
both remaining sample-data pages are gone, and the whole step is reachable from the sidebar with no
coming-soon markers left on its two rows.

🔴 **But card 32 — the step's own test of whether the engine is generic — returned a split verdict,
and that is the single most important thing on this page.** See «The verdict on ت۴۸» below. It
produced a new card (**36**) and pushed card 31 out to wave 8.

## Cards — step 3

Full detail in [`STEP-3-PACK.md`](./STEP-3-PACK.md); every card is one file under [`cards/`](./cards/).
Step 2's cards 12–22 are all ✅.

| # | status | agent used | commit | note |
|---|---|---|---|---|
| 23 | ✅ | `impl-build` | `207f627f` | `ReportDefinition` table + migration (wave 1, `BZR-M6`) |
| 24 | ✅ | `impl-build` | `13c0be28` | `packages/core/export` (wave 1, `BZR-M6`) |
| 25 | ✅ | `impl-chore` | `41b60dbe` · `88f8c392` | step-2 leftover + `formatRial` (wave 1, `BZR-M6`) |
| 26 | ✅ | `impl-build` | `44a62e3f` · `6504fda4` | wave 2. The engine. ⚠️ **two gaps found in wave 6 — card 36** |
| 33 | ✅ | `impl-build` | `3d635c88` | wave 2. ت۵۳'s `status` column (`BZR-M7`) |
| 34 | ✅ | `impl-build` | `70d00c86` | wave 2. Generic watermark (`BZR-M7`) |
| 27 | ✅ | `impl-build` | `217773f1` | wave 3, `BZR-M8`. The API |
| 28 | ✅ | `impl-feature` | `32819ee1` · `af032fb1` · `44b4b8d2` | wave 4, `BZR-M8`. ⚠️ four rows deferred to card 31 |
| 29 | ✅ | `impl-build` | `eb2e5318` | wave 4, `BZR-M8`. The export endpoint |
| 30 | ✅ | `impl-feature` | `984d09d4` | **wave 5, `BZR-M9`.** Trial balance is real. 3 files, verified |
| 35 | ✅ **unblocked** (was ⛔) | `impl-build` | none yet | **wave 5, `BZR-M9`** — stopped correctly at its step-1 stop condition. **س۵ answered 1405/07/13: nexus stays, registry is that mirror.** `BZR-M10` released the condition and re-dispatched it after card 36 |
| 32 | ✅ | `impl-feature` | `e00f23e9` · `29f2e5ef` · `e10fa1bb` · `1cb8e0a6` | **wave 6, `BZR-M9`.** The دفاتر. Two real findings → card 36 |
| 36 | ⬜ not started | `impl-build` | | **wave 7 — dispatch this first.** New, written by `BZR-M9` from card 32's findings |
| 31 | ⬜ not started | `impl-verify` | | wave 8. ⚠️ **moved from wave 7** — two of its inherited rows are blocked on card 36 |

**Nothing is in flight.** Both wave-5/6 workers completed; card 35's stopped deliberately.

## 🔴 The verdict on ت۴۸ — read this before dispatching anything

Card 32 existed to answer "is card 26's engine actually generic, or is it a hard-coded page with extra
indirection?" **The answer is a split, and both halves are measured, not asserted:**

- ✅ **The presentation surfaces are genuinely generic.** Card 32's row ۳, re-verified by me: adding
  the **second, third and fourth** reports cost **zero** files under `components/reports/` and
  **zero** under `app/api/`. ت۴۶ is now an observed fact.
- ❌ **The dataset/runner contract is not.** It is account-aggregate-shaped, and both of card 32's
  shortfalls trace to card 26, not to card 32's own work:
  1. **`definition.grouping` is declared, promised in a comment, and never implemented.**
     `runner.ts:246` unconditionally builds one degenerate group. So دفتر کل/معین render as a flat
     account list — correct data and correct totals, but no per-account header or subtotal.
  2. **`RawAggregateRow` cannot express a line-level report.** Two text fields only, so
     **دفتر روزنامه has 4 columns instead of 6 and no date column.** A دفتر روزنامه without a date
     column is not a دفتر روزنامه.

🔴 **The consequence for ت۴۹ that nobody had spotted, and that you must not let card 31 trip over.**
`BZR-M8` recorded card 28's grouped-render proof and card 29's ت۵۲ export proof as run «against a
hand-built grouped `ReportResult`». **That was not a shortcut — it was the only option, because the
engine cannot emit a grouped result at all.** ت۴۹ is therefore **half-built**: type, renderer (12
passing tests) and exporter all handle groups; nothing upstream produces one. `BZR-M8` told card 31 to
re-run card 29 · ۴ب/۹ج «against the real دفتر کل» once card 32 landed — **if card 31 does that before
card 36, it will find a flat report and report a known gap as a regression.** That is why card 31 is
now wave 8.

**Card 32 is not at fault and is closed.** It reported both findings, set `grouping: null` truthfully
rather than faking a grouped report, and documented the limitation in its own source.

## Decisions already made — do not relitigate

ت۱–ت۱۵ in `PACK.md`/`STEP-2-BRIEF.md`; ت۱۶–ت۳۲ in `STEP-2-PACK.md`; ت۳۳ in `STEP-3-BRIEF.md` §7;
**ت۳۴–ت۵۴ in [`STEP-3-PACK.md`](./STEP-3-PACK.md)'s decisions section.** Read them there **once** and
move on. The ones a fresh session is most likely to reopen:

- **ت۳۱ — the ledger's base unit is RIAL.** Still the most expensive thing to forget: the toman→rial
  ×10 belongs at the `PostingRule` boundary in **step 4**, and no test catches its absence because the
  entry stays balanced.
- **ت۳۳ — Excel and PDF live in `packages/core/export`, not `apps/bazaar`.** Verified by grep five
  times now. Card 28 is the one bounded exception (it imports the React half).
- **ت۴۵ — the engine is `/api/accounting/reports/**`; `app/(protected)/reports/` is untouched.** That
  directory is the phase-9 POS sales dashboard. Cards 27, 29, 30 and 32 all honoured it.
- **ت۴۶ — nothing under `components/reports/**` may know a report.** Enforced by a committed test,
  and now **measured** by card 32 having needed no renderer change at all.
- **ت۴۹ — `ReportResult` is grouped; the trial balance is the degenerate one-group case.** 🔴 **Half
  built — see the verdict section above.** Card 36 closes it.
- **ت۵۲ — a grouped report exports as flat detail rows** with the group as a leading column. A subtotal
  row in the same column makes the sheet double-count. ⚠️ **Still proven only against a hand-built
  fixture**, and it stays that way until card 36 makes a real grouped report exist.
- **ت۵۳ — a saved report has `status: DRAFT | FINAL`**, `isShared` beside it. Two values, not four.
- **§۴-۲ platform policy stays in `accounting-suite.md`** — reference it, do not copy. **Dev data is
  never wiped**; a card needing a blank slate makes a new organization.

## Live dev fixture state — measured by me, not inherited

From `psql` before **and** after wave 6:

- Org `80727180-0da7-48c8-bcf6-b1e34a90a013` (لوازم‌التحریر نمونه): **366 accounts**, the **364
  originals are the ت۱۲ witness** → filter `WHERE "createdAt" < '2026-09-27'`, never `count(*) = 364`.
- **9 journal entries**, all balanced, unchanged across waves 5 and 6. Cost centers: `287eb3bc` ·
  `8d272761` · `95e7cc3c`.
- 🔴 **Only 3 of those 366 accounts carry any movement.** I found this while checking card 30's footer.
  «Nine entries is a thin trial balance» is thinner than it sounds — the whole report exercises
  **three** accounts, so a correct دفتر کل here has **3 groups**. **Tell every card this**, or it will
  read a 3-row report as a bug. Not fixable by wiping (rule 4); a card needing more coverage creates a
  new organization.
- Org `f9cd248a-92cf-4594-9d56-eda52ffe7a48` (آوین): 3 book sets — the only place rule 7 is provable.
- 🔴 **`ReportDefinition` now has 8 rows** (2 before wave 6): 4 definitions × the 2 orgs that have
  books, all `isSystem: true` / `FINAL`. آتیلیس has **none**, correctly — its empty-book early return
  fires before the upsert. **Trap ۱۰ is fully closed: an additive column on that table is not remotely
  free.** None is pending; card 36 should need no migration at all.
- **6 users.** `admin-atilis@dev.local` (`ADMIN`, org with zero books) is a real documented fixture —
  `DEV_LOGINS.md:19`. Cards keep half-inventing it.
- 🔴 **The db container is named `atlas-postgres-dev`, not `atlas-db-dev`.** A `grep` for `db` in
  `docker ps` misses it and reads as "the database container does not exist". It cost me a second look.
- Logins: [`DEV_LOGINS.md`](../../DEV_LOGINS.md). **Do not go discover the password.**
- Postgres credentials for a direct `psql`: user `atlas`, db `bazaar_db` (`POSTGRES_USER=atlas`; `-U postgres` fails).

## Open questions

**None blocking any more.** ✅ **س۵ was answered by Saeed on 1405/07/13 — `nexus` stays and the npm
registry is that same mirror — so card [35](./cards/35.md) is unblocked.** `BZR-M10` released the
card's step-1 stop condition in the card itself and re-dispatched it after card 36. Details in
[`STEP-3-PACK.md`](./STEP-3-PACK.md)'s open-questions section. The original entry is kept below as
`BZR-M9` wrote it.

- 🔴 **س۵ — which npm registry is the intended steady state? BLOCKS card 35.** Repo `.npmrc` and
  `docker/.npmrc` point at the nexus mirror; `~/.npmrc` points at `registry.npmjs.org`. I confirmed
  this is **live, not stale documentation**, and card 35 stopped on it by design. Put to Saeed in chat
  on 1405/07/12, **unanswered at handoff.** Until he answers, **the lockfile card 28 rewrote remains
  unvalidated.** Technical note for whoever resolves it: for pnpm a **project-level `.npmrc` outranks
  `~/.npmrc`**, so an install from the repo root resolves through nexus regardless — card 35's real
  job is arguably independent of س۵. I did **not** override the stop condition, because my own handoff
  instructed me to let it stand. Only `scripts/dev/set-npm-registry.sh` may change it.
- س۴ (a maturity-ledger row for reporting) is the manager's, answered **yes, at retro**.
  `ledger.sh best reports` still returns `unknown`. Level for `bazaar/accounting-reports` stays
  **L2 / local** until phase 25's Playwright card.

## Traps found this session

1. 🔴 **Preflighting a wave the previous session did not preflight paid in the same run — three waves
   running now.** Wave 5: card 30 named `lib/sample-data.ts`, which is a **directory**
   (`lib/sample-data/index.ts`), so its row ۸ grep could never match. Wave 6: **card 32's row ۱۳ would
   have pushed a worker outside its own paths** — it required `buildLedger` to survive only in
   `sample-data`, but `treasury/cash-bank/components/cash-bank-table.tsx` is a legitimate consumer in a
   different feature, so an obedient worker would either fail the row or edit another feature's file.
   Also card 32's `schema.prisma` line numbers were **5 lines stale** (card 33 lengthened the file).
   All fixed **before** dispatch (`efe3de8a`, `315fee48`). → **Preflight every wave, and check the
   specifics preflight cannot: line numbers, and whether a grep's "no consumers left" is actually true.**
2. 🔴 **A card whose stop condition is already documented as true is not a card — it is a question.**
   Card 35 stopped on the `~/.npmrc` disagreement, which `BROWSER_TESTING.md` §۶ **already recorded
   before the card was written**. So it was near-certain to fire on dispatch and spent a worker spawn
   re-confirming a known fact. → **Ask Saeed directly instead of packaging the question as a card.**
   Worth promoting at retro.
3. 🔴 **A card that forbids a file in which a closed card reserved a line for it is a defect in the
   card.** Card 32's `must:` forbade `runner.ts` and said to «`SendMessage` the owner» — **but card 26
   is closed, so there is no owner**, making the instruction unactionable. Meanwhile `runner.ts:44`'s
   own comment, written by card 26, reserved exactly that spot for card 32. The worker added 7 lines
   (one `case` to a registration `switch`, `runReport` untouched) and reported it. **Correct call
   against a wrong instruction.** Same class as `BZR-M8`'s `@atlas/print` authorization. 🔴 **And I
   made it worse:** my dispatch prompt hardened the wording to «report it, do not edit it», removing
   even the `SendMessage` escape. → **When a card forbids a file, check whether that file has a
   reserved seam for this card before repeating the prohibition in your prompt.**
4. **The API cap killed a worker and cost nothing, because the protocol was followed.** I checked the
   repo **first** (`HEAD` unchanged, both new files absent, paths clean — it died before writing
   anything), then resumed **the same agent** with `SendMessage` rather than re-dispatching or spawning
   fresh, with «commit before anything else» first and a three-stage commit order. It then delivered in
   four commits. → **Never re-dispatch on a cap; the cap is account-wide and no model escapes it.**
5. **Chasing a worker's odd number cleared it, for the fourth consecutive session.** Card 30 reported a
   footer of `1,500,000`; my own `psql` gave **two different numbers** (gross movement `4,740,000`,
   all-time netted `1,340,000`). Neither matched — but it is consistent: the date range is required
   with no default so the worker chose its own, and this org has **three reversals**, so a range ending
   before a reversal yields a larger closing than all-time. **What the row asserts is equality, and
   equality holds three independent ways.** → **Verification is still mostly a clearing function, not
   a catching one. Verify anyway, and do not claim the magnitude you did not check.**
6. **The separate-message "no browser tools" instruction is now 7 of 7** — and naming **which rows are
   static** (as `BZR-M8` advised) worked: neither wave-5 nor wave-6 worker over-deferred. Card 32
   deferred only the visual half of row ۱ and proved the other thirteen rows with `curl`/`psql`/`git`.

Nothing new was promoted to `PITFALLS.md` this session; traps 2 and 3 are the reusable ones and belong
there at retro (ت۳۰ and ت۳۱ are free).

## Tools and scripts created or changed this session

None created. Used: `./scripts/ops/preflight.sh` (wave 5: 8/10 with one real card defect and one bad
argument of mine; wave 6: **13 checks, 0 failures**), `./scripts/ops/ledger.sh` (recorded `BZR-M9`;
`next-code bazaar` now returns `BZR-M10`), `./scripts/ops/session-report.sh --self`.
Docs changed outside this phase: **none.**

## Do this first

1. **Check `db` separately** — the container is **`atlas-postgres-dev`** (ت۲۸: the app's `Up` proves
   nothing either way; five sessions, five checks, three found it down). Then bring up **by app name**:
   `docker compose -f docker-compose.dev.yml up -d bazaar`.
   ⚠️ **Tell Saeed about kalapix:** `atlas-kalapix-dev` and `atlas-kalapix-worker-dev` were **down 7
   days** (`Exited (0)` / `Exited (137)`) and I did **not** touch them — kalapix is always-on per
   `~/projects/AGENTS.md` rule 2, and the decision is his. Note `atlas-kalapix-api-dev` **did** come up
   on its own, because it is in bazaar's `depends_on` chain.
2. **Dispatch wave 7: card [36](./cards/36.md), alone.** It re-enters card 26's `runner.ts` and
   `types.ts` and changes a contract four definitions and one renderer depend on — it is an
   `impl-build` card and it shares files with nothing else. **Preflight its five paths first.** Its
   rows ۴ and ۱۱ are the regression guards (the trial balance must come out byte-identical, and card
   28's 12 render tests must pass unchanged); rows ۲ and ۹ are what it exists for.
3. **Card 35 stays blocked until Saeed answers س۵.** Do not "fix" the `.npmrc` disagreement and do not
   override the stop condition. If he answers, the card resumes at its step 2 — the remaining rows are
   `pnpm install --frozen-lockfile`, the `Scope: all 27 workspace projects` line, a clean
   `git status pnpm-lock.yaml`, the `@atlas/print` symlink, and `tsc`.
4. **Card 31 is wave 8 and runs after card 36.** It has four inherited rows plus two caveats, all in
   `STEP-3-PACK.md` under «Rows deferred to card 31». Do not let it re-derive them, do not let it
   re-report card 29's `pdf-lib` false positive (the card's own grep is mis-scoped and the pack says
   so), and 🔴 **do not let it re-run card 29 · ۴ب/۹ج against دفتر کل until card 36 has landed** — see
   the ت۴۹ note in the verdict section.
5. **Tell every card that only 3 of 366 accounts carry movement.** It is the single most common way a
   worker misreads this fixture set.
6. **Verify every worker claim against the repo.** Six consecutive sessions now, and mostly it
   *clears* a worker who looked wrong.
7. **Measure at the wave boundary, then decide whether to take another.** `BZR-M8` closed two waves in
   210k; I closed two in 205k. Neither is a rule — `./scripts/ops/session-report.sh --self` at the
   boundary is.
