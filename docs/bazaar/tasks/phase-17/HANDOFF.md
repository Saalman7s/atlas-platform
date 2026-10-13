# HANDOFF — bazaar / phase 17, step 5

> Written by manager session `BZR-M15` (`32eee509`) on 1405/07/21 (2026-10-13) at **20% context**
> (199k of 1M). Predecessor handoff: **none — first manager session of this phase.**
> (`BZR-M14` held the code from 1405/07/09 but did zero work; I closed its row.)
> ⚠️ English by policy (`docs/core/playbook/LANGUAGE.md`); your only reader is you. Saeed and
> technician ۰۴ get their report in chat, in Persian.
> App and phase: **`bazaar`, phase `17`, step `5`.** Pack: [`PACK.md`](./PACK.md).

## Where the phase stands

**The pack exists and nothing has been dispatched.** Steps 1–4 and 6 of phase 17 are done and
live; step 5 — closing a Jalali quarter, valuing inventory, the monthly report, and the profit
split — starts at the canonical Prisma schema, because `AccountingPeriod`,
`ProfitDistribution` and `ProfitShareSetting` do not exist yet. Thirteen cards in six waves are
written, pre-flighted on the points I could check cheaply, and waiting. **Nothing is in flight,
no worker holds uncommitted work, and there is one open question that needs Saeed, not you.**

I handed off instead of dispatching wave 1 because I crossed 195k while auditing the pack. That
was the right trade: dispatching would have put wave 1's three worker reports into a context
already at the ceiling.

## Cards

Paths, agents and waves are in [`PACK.md`](./PACK.md)'s ownership table — not repeated here.
Status below; the pack's own column agrees with it.

| # | status | agent | commit | note |
|---|---|---|---|---|
| ۰۱ | ⬜ not started | `impl-build` | | wave 1, alone. Schema + migration. **Everything depends on it** |
| ۰۲ · ۰۳ · ۰۴ | ⬜ not started | `impl-build` ×3 | | wave 2, 3-way parallel. Pure math, no DB |
| ۰۵ · ۰۶ · ۰۷ · ۰۸ | ⬜ not started | `impl-build` ×3 · `impl-feature` | | wave 3, 4-way parallel |
| ۰۹ · ۱۱ | ⬜ not started | `impl-build` · `impl-feature` | | wave 4 |
| ۱۰ · ۱۲ | ⬜ not started | `impl-build` · `impl-feature` | | wave 5 |
| ۱۳ | 🚫 **blocked on environment** | `impl-verify` | | wave 6. Written in full on purpose. See below |

## Decisions already made — do not relitigate

🔴 **Read them where they live and move on. Do not reproduce them in a new document.**

- **ت۱..ت۱۳ — the fixed inputs** are in [`BRIEF.md`](./BRIEF.md). They came from Saeed or from
  measurement. Cards cite them as `BRIEF ت<n>`.
- **ق۱..ق۱۳ — the architect's decisions**, including the three reconciliations, are in
  [`PACK.md`](./PACK.md). Cards cite them as `ق<n>`.

The two most expensive to forget, because no test catches either:

1. 🔴 **`PRODUCT_COST` is never subtracted separately from period profit** (BRIEF ت۱). It is
   already inside COGS. Adding it again is double-counting and nothing errors.
2. 🔴 **COGS reads `Σ ExpenseAllocation.amount` over the period's CONFIRMED `ProductionOrder`s —
   NOT `ProductionOrder.totalCost`** (ق, reconciliation 1). I verified the premise myself:
   `lib/production/compute-production-cost.ts:55` is `totalCost = inputsTotal + expenseTotal`,
   and `inputsTotal` was already counted in `purchasesValue` when the goods were bought.
   Card ۰۶'s acceptance greps that neither `totalCost` nor `landedUnitCost` appears in
   `collect-period-inputs.ts`. **Keep that grep.**

Decisions **I** made this session that are not in either document:

3. **Acceptance strategy is forced by the machine, not chosen.** No docker, no `psql`, no origin.
   Builder cards are accepted by `vitest` over `apps/bazaar/lib/**` plus `tsc --noEmit` and
   nothing else. **Card ۱۳ is the live psql/UI proof, written in full and marked blocked from the
   day it was written** — do not fold any of it into a builder card and do not treat it as a gap
   to delegate later. That is exactly what §۴-۶ب forbids.
4. **`BZR-M14` is closed and you are not it.** I am `BZR-M15`; its row was a bare code
   reservation with zero commits and zero files (`cb6fac3c`). Get your own code with
   `./scripts/ops/ledger.sh claim`, and read `open --app bazaar` before assuming you need to.
5. **Do not call `ledger.sh add-session` while your session is alive.** It is a *closing*
   operation; calling it at the start puts your row in the "closed but alive" state §۲-۰ warns
   about, which is worse than not registering at all. `claim` at the start, `add-session` at the end.

## Open questions

- 🔴 **For Saeed, not for you: may a CLOSED period ever be reopened?** Nothing in the spec or
  ROADMAP says, and BRIEF ت۶ only forbids *recomputation*. The architect scoped it out — no route
  in cards ۰۶/۰۷ may set `CLOSED → OPEN`, and card ۱۰ warns the user the close is irreversible
  before the click. **That default is safe and I endorse it.** If Saeed wants a correction path
  for a quarter closed by mistake, it is a 14th card, not an edit to these. Saeed signed off and
  left on 1405/07/21; technician ۰۴ is the channel now and cannot answer this one.
- ⚠️ **Before dispatching wave 5, check card ۱۲'s path against phase 9.** Card ۱۲ owns
  `apps/bazaar/app/(protected)/reports/period/**`. Phase 24's ت۴۵ records that
  `app/(protected)/reports/` is the phase-9 POS sales dashboard and was deliberately left
  untouched. A new subdirectory is probably fine, but **probably is not measured** — one `ls` of
  that directory before dispatch settles it.
- **Four empty cells in the maturity ledger.** `./scripts/ops/ledger.sh best` returns `unknown`
  for `period-close`, `profit-distribution`, `costing` and `capital`. That is an honest empty
  cell, not a ledger bug, but **fill them at the retro** or the next session repeats this lap.

## Traps found this session

1. 🔴 **`git commit` fails on this checkout with "Author identity unknown".** `user.name` and
   `user.email` are unset and nothing in the repo supplies them. Every commit needs
   `git -c user.name='Etebar Dev' -c user.email='dev@etebar.ir' commit …` to match the rest of
   the history. It cost me one failed commit and it will cost every worker one too unless the
   dispatch prompt says so. **I put it in the architect's prompt and it worked; put it in every
   worker prompt.** Reusable beyond this phase — a retro candidate for `docs/core/ops/`, or a
   one-line `git config --local`, which I did not do because the checkout is shared.
2. 🔴 **The unrun-number trap, seventh consecutive occurrence.** Card ۰۳ said `allocate.ts` has
   "three other live routes" depending on it; measured, it is **five**
   (`api/expenses/route.ts`, `lib/capital/credit-moves.ts`, `lib/costing/recompute-landed-cost.ts`,
   `lib/costing/expense-lines.ts`, `lib/purchasing/compute-items.ts`). Fixed pre-dispatch in
   `09c15295`. The card's *instruction* was right and is better justified at five — **the defect
   was the number, not the judgement.** `PITFALLS.md` already carries this class; this is one more
   witness that auditing a pack's numbers before dispatch pays every single time.
3. ⚠️ **A maturity-ledger row's `why` text goes stale while its layer stays right.** The
   `reports-export` row says "چهارده تست واحد"; the real count today is **20 `it()` across 2
   files** (12 + 8). I copied the 14 into the architect's brief and the architect corrected me
   from the repo. → **`ledger.sh best` is authoritative for the *layer and the copy reference*,
   not for counts inside its prose.** Worth a line in `MATURITY_LEDGER.md` at the retro.
4. ✅ **The architect correcting the manager's numbers is the system working.** It also found
   `lib/money/allocate.ts` has **no test file at all** while three of my cards rest on its exact
   remainder behaviour — card ۰۳ now adds one and is forbidden from editing it. I had not asked
   for that check.

## Tools and scripts created or changed this session

**None.** Used: `ledger.sh` (`open`, `close`, `claim`, `best` ×7, `show`), `session-report.sh --self`
(four times), `git show --stat` / targeted greps for the pack audit. I did not need
`preflight.sh` or `card-audit.sh --paths` because no card has been dispatched yet — **run
`card-audit.sh` on every card you close.**

## Do this first

1. **Claim your code** (`./scripts/ops/ledger.sh claim --app bazaar --title 'مدیر — bazaar / فاز ۱۷ گام ۵'`)
   and set your session title before anything else. Read `open --app bazaar` first.
2. **Pre-flight card ۰۱ and dispatch wave 1 alone.** `./scripts/ops/preflight.sh --paths …` —
   **do not pass `--port`**, it is for a *new* app and produces a false failure otherwise.
   Card ۰۱ is the schema and migration; everything else blocks on it, so it runs by itself.
   Remember `AGENTS.md`: canonical schema is `packages/core/database/prisma/bazaar/schema.prisma`,
   the app-local copy must stay in sync, and Prisma 7 means `--config`, never `--schema`.
3. **Audit card ۰۱ before wave 2** — `card-audit.sh --app bazaar --paths … --commit <hash>`, then
   read the schema diff yourself. A migration is the one card where a clean audit is not enough.
4. **Then wave 2, three cards in parallel** (۰۲ · ۰۳ · ۰۴) — non-overlapping paths, pure logic,
   no DB. This is the cheapest wave in the pack and the one that proves the money math.
5. Put the CLOSED-period reopen question to Saeed through ۰۴ whenever there is a natural moment.
   It does not block waves 1–4.
