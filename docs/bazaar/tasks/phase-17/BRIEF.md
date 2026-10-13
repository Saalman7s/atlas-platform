# Architect brief — bazaar / phase 17, step 5

> Written by manager `BZR-M15` on 1405/07/21 (2026-10-13). English by policy
> (`docs/core/playbook/LANGUAGE.md`) — your only reader is the architect agent, and the
> cards you produce are English too.
>
> **Your deliverable is a task pack, not code.** Write `PACK.md` + one `cards/NN.md` per
> card in this directory. Do not implement anything, do not dispatch workers, do not edit
> `apps/**` or `packages/**`. If you find a bug on the way, it is a line in your report.

## What step 5 is

The last step of phase 17: **closing a Jalali quarter and distributing profit.**
Period close, end-of-month inventory valuation, the monthly report, and the split between
partners (`PARTNER`) and investors (`INVESTOR`).

- Spec: [`features/purchasing-costing-and-investors.md`](../../features/purchasing-costing-and-investors.md)
  — §۳-۴ (models), §۴-۳ to §۴-۵ (formulas), §۵-۴ (the close flow), §۶ (traps), §۸ (open points).
  **Read those sections. Do not read the whole 1800-line file.**
- Status row: [`ROADMAP.md`](../../ROADMAP.md) row ۱۷.

## Measured starting state — do not re-measure this

| fact | evidence |
|---|---|
| `Stakeholder`, `CapitalMove`, `CapitalMoveKind` **exist** | `packages/core/database/prisma/bazaar/schema.prisma:1386`, `:1408`, `:1419` |
| `AccountingPeriod`, `ProfitDistribution`, `ProfitShareSetting`, `PeriodStatus`, `LossBearing`, `DistributionSettlement` **do not exist** | grep over the same file returned nothing |
| `apps/bazaar/lib/capital/` holds exactly one file: `credit-moves.ts` | `ls` |
| `apps/bazaar/app/api/periods`, `.../accounting-periods`, `apps/bazaar/lib/periods` **do not exist** | `ls` |
| worktree clean, no phase-17 pack existed before this brief | `git status` |

So step 5 starts at the canonical Prisma schema. Remember `AGENTS.md`: edit
`packages/core/database/prisma/bazaar/schema.prisma` **and** keep
`apps/bazaar/prisma/schema.prisma` in sync; Prisma 7 means `--config`, never `--schema`.

## Copy references — the ledger was asked and mostly has no answer

`./scripts/ops/ledger.sh best` returns **`unknown`** for `period-close`,
`profit-distribution`, `costing` and `capital`. There is no other app to copy from; this is
net-new domain logic. The references are **inside bazaar**, and these are their real layers:

| module | layer | why it is the reference |
|---|---|---|
| `inventory` | **L3** | `lib/inventory` — 13 unit tests including a concurrency test on `apply-stock-move`. Strongest internal pattern in this app. `StockMove` is a complete dated ledger, so quantity at any date is reconstructible from it |
| `reports-export` | **L3** | `lib/reports` — 14 unit tests on gross profit and date ranges. The date-range and aggregation idiom to follow |
| `accounting-ledger` | L2 | `lib/accounting` — phase 24's engine. Pure logic has vitest coverage; API/UI were only proven by hand |

## Decisions already fixed — treat as input, do not relitigate

1. 🔴 **`PRODUCT_COST` is NEVER subtracted separately from period profit.** It is already
   inside `landedUnitCost` and `ProductionOrder.totalCost` and enters through COGS. Adding
   it again is double-counting. **Only `PERIOD_COST` is subtracted.** (ROADMAP row ۱۷.)
2. 🔴 **Depreciation — Saeed's decision, 1405/07/21.** Phase 21 is not built, so `netProfit`
   is overstated. **Step 5 does not wait for phase 21.** Every surface showing profit or a
   stakeholder's share must carry «استهلاک لحاظ نشده» **on that same screen**, and **no
   estimated/manual depreciation field may be created**. Full text and rationale: spec §۸-۴.
   This must appear as a real acceptance row, not a note.
3. **Rounding is remainder-bearing: remainder goes to the largest share**, so `Σ` equals the
   original amount exactly. Applies to profit split, expense allocation and halving an odd
   amount alike. (Trap §۶-۳.) Note `landedUnitCost` already rounds with `Math.round`
   (recorded deviation ۶) — say in the pack how the two interact.
4. **`CapitalMove.occurredAt`, never `createdAt`**, for time-weighting. (Trap §۶-۵.)
5. **Jalali quarters** via `@atlas/persian-date`. Manual date math is forbidden. A quarterly
   figure is the formula run over the whole quarter, **not** the sum of three months
   (rounding error would compound three times). (Trap §۶-۶ and §۴-۳.)
6. **A closed period's snapshot is never recomputed.** `status = CLOSED` freezes the numbers.
7. **The monthly report writes nothing** — no period close, no `CapitalMove`, no
   distribution. The single exception is the end-of-month inventory valuation snapshot.
8. **Counting tooling already exists — do not rebuild it.** `/api/inventory/count` (phase 10)
   records differences as `ADJUSTMENT` `StockMove`s. The only thing step 5 adds is
   **valuation** of that quantity, not a new counting flow. (§۴-۳.)
9. `lossBearing` defaults to `CAPITAL_ONLY`; `retainedProfitEarnsCapitalReturn` defaults to
   `true` (Saeed, 1405/06/13). Default settlement is `RETAINED`.
10. **Accumulated-loss recovery:** a stakeholder whose capital went negative has next
    period's share fill that hole first; only the surplus is payable. (§۴-۵.)
11. **Financial data is `ADMIN`/`SUPER_ADMIN` only.** An `OPERATOR` must not see who
    contributed what or who received what. (Trap §۶-۸.)
12. **Concurrency:** this repo has broken four times on "max + 1" under load. The settled
    pattern is `pg_advisory_xact_lock` — working example in
    `apps/bazaar/app/api/invoices/route.ts`. Decide explicitly whether period close needs it.
13. **Multi-tenant boundary is structural, not a filter.** Every model carries
    `organizationId`; `featureCapital` off means zero `CapitalMove` is produced.

## Three reconciliations only you can do

These are why this is an architect brief and not a card. The spec was written before the
code; the code then deviated with reasons. **Reconcile them in the pack, explicitly.**

1. **`conversionCost` was never built** (recorded deviation ۱۲), yet spec §۴-۲ puts it in the
   produced-goods formula, and `ProductionOrder.totalCost` sits beside `outputUnitCost`
   (deviation ۱۳, explicitly approved by Saeed). COGS §۴-۳ needs "cost of the period's
   production". **Say which field COGS actually reads, and prove it exists.**
2. **Opening inventory value for the very first period.** `StockMove` reconstructs quantity
   at any date, but there is no historical valuation. Decide how period one gets its
   `openingInventoryValue` without inventing a number, and write it as a decision.
3. **Cancelled/draft documents at the period boundary.** §۵-۴ step ۱ requires no `DRAFT`
   purchase or production left in the period. Returns (phase 5) and cancellations exist and
   revenue is "confirmed sales minus returns". State the exact status set for each input —
   the phase-24 lesson was that a report is only as honest as its stated status set.

## Acceptance tests — read this before you write a single `test:` block

🔴 **This machine has no database and no containers.** `docker ps` → `permission denied`;
`psql` is not installed; there is no push/fetch to origin. Every earlier step of this phase
was accepted with psql/UI evidence. **That is impossible here.** Therefore:

- **Builder cards are accepted by `vitest` over pure logic in `apps/bazaar/lib/**` only.**
  `apps/bazaar/vitest.config.ts` already exists. Step 5 is formula-heavy, so this is a good
  fit, not a compromise — the money math is exactly what unit tests prove best.
- **Each builder card's `test:` block is at most three commands and is a smoke test.**
  (§۴-۶.) A worker that burns its turn budget on proof commits nothing — measured four times
  in this phase's history.
- **Live psql/UI proof is a separate, clearly-marked `impl-verify` card that is BLOCKED ON
  ENVIRONMENT from the day it is written.** Write it fully — URLs, button text, expected
  strings, the fixture that sets the starting state — and mark it blocked. Do not fold it
  into a builder card and do not leave it as "a gap we will delegate later".
- 🔴 **Never write an acceptance row that asserts state this phase does not create.** If a
  row claims cross-package behaviour, prove the consumption exists with one grep **while
  writing the card**. (§۴-۶ب.)
- 🔴 **Run every "this must return no match" grep before you write it down.** Six consecutive
  waves of phase 24 found a defect this way — three card defects in two waves, all of them
  numbers or commands nobody had executed. **An unrun grep is an assertion, not a check.**

## Card-writing rules

Format is `IMPLEMENTATION_MANAGEMENT.md` §۴-۱ (pack header) and §۴-۲ (card). Obey §۴-۴:
**the pack points, it never restates.** Do not repeat the worker contract, do not repeat
`AGENTS.md`, do not re-tell a spec clause — cite `spec:` with a section number.

- One file per card. **A card over ~40 lines is probably two cards.**
- **Max ~15 owned files or 3 independent deliverables per card**, or split it. (§۴-۷.)
- Owned path globs must not overlap between cards — overlapping paths means one card.
- `paths:`, `test:`, `pass:` are mandatory. `pass:` must be **observable** — a number, a
  string in stdout, an exit code. "It works" is not a pass condition.
- `copy:` must be an **exact existing path** when the card has a real source.
- Status lives **only** in `PACK.md`'s ownership table, and anchor rows on the card's file
  link (`| [۰۳](./cards/03.md) |`), never on the bare card number — a card number repeats
  many times in a pack and the wrong row gets edited. (§۴ preamble, measured by `BZR-M5`.)
- Suggest an agent per card from §۳, and **when in doubt pick the more capable tier.**
  Schema, the close engine and the money math are `impl-build`. Under-modelling has cost
  this repo far more than over-modelling ever has.

## What to hand back

The pack, plus a **short** report naming: the card count and their waves, which cards can run
in parallel (non-overlapping paths), how you resolved the three reconciliations, and anything
in the spec you found to be wrong rather than merely incomplete. Keep the report short — it
lands in a manager context that is already 17% full.
