# PACK — bazaar / phase 17 step 5 — closing a Jalali quarter and distributing profit

> spec: [`docs/bazaar/features/purchasing-costing-and-investors.md`](../../features/purchasing-costing-and-investors.md) — §۳-۴ (models) · §۴-۳ to §۴-۵ (formulas) · §۵-۴ (close flow) · §۶ (traps) · §۸-۴ (depreciation)
> brief: [`BRIEF.md`](./BRIEF.md) — the thirteen fixed decisions (ت۱..ت۱۳) live there and are **not** repeated here. Cite them as `BRIEF ت<n>`.
> phase status: **only** in [`ROADMAP.md`](../../ROADMAP.md) row ۱۷. **Card** status: only the ownership table below.
> **Copy reference for this step is `apps/bazaar` itself.** `./scripts/ops/ledger.sh best` returns `unknown` for `period-close`, `profit-distribution`, `costing`, `capital` — this is net-new domain logic. In-app layers: `inventory` **L3** (`lib/inventory` — 13 `it()` cases across 3 files, including a real-DB concurrency test) · `reports-export` **L3** (`lib/reports` — 20 `it()` cases across 2 files; the brief's «14» undercounts, measured 1405/07/21) · `accounting-ledger` L2 (`lib/accounting`).
> Commit prefix: `feat(bazaar):` unless a card says otherwise. Written by the architect session for `BZR-M15`, 1405/07/21.

## Execution environment — read before writing any test command

🔴 **No database, no containers, no origin on this machine.** `docker ps` → permission denied; `psql` absent. Every builder card is accepted by **`vitest` over pure logic in `apps/bazaar/lib/**`** plus `tsc --noEmit`, and nothing else. `apps/bazaar/vitest.config.ts` exists (it aliases `@` → app root, so `@/...` imports work under vitest). Run tests from `apps/bazaar`:

```bash
cd apps/bazaar && npx vitest run lib/<dir>
cd apps/bazaar && npx tsc --noEmit
```

- `prisma migrate dev` is **impossible here** (it dials the DB). Card 1 hand-writes `migration.sql`, exactly like `migrations/20260905140000_phase17_expense_category_stage_and_parent/migration.sql` does (idempotent `DO $$ … EXCEPTION WHEN duplicate_object` blocks, Persian comments). `prisma validate` and `prisma generate` need no DB — `prisma.config.bazaar.ts` carries the build-safe fallback URL.
- **Start the `nexus` container before any host `pnpm` run.** It is not in `docker-compose.dev.yml` and nothing auto-starts it; the repo `.npmrc` points at it, so a host `pnpm install` stalls with no useful error when it is down. `npx vitest`/`npx tsc` against the existing `node_modules` do not need it.
- Live psql/UI proof is **card 13**, written in full and **BLOCKED ON ENVIRONMENT from the day it was written**. Do not fold any of it into a builder card.

## Ownership table — the only place card status lives

| card | owned paths (exclusive, file-level) | agent | wave | status | commit |
|---|---|---|---|---|---|
| [۰۱](./cards/01.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `packages/core/database/prisma/bazaar/migrations/20261013000000_phase17_step5_period_close/**` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۱ | ✅ | `74fb9cc8` — migration replayed on a scratch DB after all 32 earlier ones, `migrate diff` empty; worker added FK indexes + `@@unique([snapshotId, productId])` |
| [۰۲](./cards/02.md) | `apps/bazaar/lib/periods/jalali-quarter.ts` · `.../period-pl.ts` · `.../period-lock.ts` · their `*.test.ts` | `impl-build` | ۲ | ✅ | `2d1143bd` — 29 tests, same count under `TZ=UTC`; library rollover of 1404/12/30 caught and handled |
| [۰۳](./cards/03.md) | `apps/bazaar/lib/capital/weighted-capital.ts` · `.../profit-split.ts` · `.../share-settings.ts` · their `*.test.ts` · `apps/bazaar/lib/money/allocate.test.ts` (new file only) | `impl-build` | ۲ | ✅ | `f9d8dc28` — 33 tests; worker clamps negative weighted capital to 0 in the capital pool (else close would throw), put ق۱۲ zero-stakeholder rule in `splitPeriodProfit`, echoes `weightedCapital` per row for card ۰۶ |
| [۰۴](./cards/04.md) | `apps/bazaar/lib/inventory/valuation.ts` · `apps/bazaar/lib/inventory/valuation.test.ts` | `impl-build` | ۲ | ✅ | `9b5ebdac` — 6 tests incl. qty-0 omission and mixed-set Σ |
| [۰۵](./cards/05.md) | `apps/bazaar/lib/inventory/write-valuation-snapshot.ts` · `apps/bazaar/app/api/inventory/valuation/route.ts` | `impl-build` | ۳ | ✅ | `a71b78aa` — preview and commit share `computeStockValuation`; `asOf` via `endOfTehranDay`; 409 inside a CLOSED period and on P2002 |
| [۰۶](./cards/06.md) | `apps/bazaar/lib/periods/collect-period-inputs.ts` · `.../close-period.ts` · `apps/bazaar/app/api/periods/route.ts` · `apps/bazaar/app/api/periods/[id]/route.ts` · `apps/bazaar/app/api/periods/[id]/preflight/route.ts` · `apps/bazaar/app/api/periods/[id]/close/route.ts` | `impl-build` | ۳ | ✅ | `7a4dcb9f` — `purchasesValue` stores purchases + production conversion (one column); `close` accepts optional `{settlement}` so the PAID branch is reachable; PATCH whitelist empty |
| [۰۷](./cards/07.md) | `apps/bazaar/lib/periods/closed-period-guard.ts` · `apps/bazaar/app/api/purchase-invoices/[id]/confirm/route.ts` · `apps/bazaar/app/api/production-orders/[id]/confirm/route.ts` · `apps/bazaar/app/api/expenses/route.ts` · `apps/bazaar/app/api/expenses/[id]/route.ts` · `apps/bazaar/app/api/payments-out/route.ts` · `apps/bazaar/app/api/payments-out/[id]/route.ts` | `impl-build` | ۳ | ✅ | `43308d18` — guard in 6 routes, POS untouched; PATCH on a payment already in a closed period is rejected for any field, not only date moves |
| [۰۸](./cards/08.md) | `apps/bazaar/app/api/reports/period/route.ts` | `impl-feature` | ۳ | ✅ | `828a18e0` — tsc clean once ۰۶ landed; no writes (grep); `distributions: []` closed vs `null` live |
| [۰۹](./cards/09.md) | `apps/bazaar/app/(protected)/periods/page.tsx` · `.../periods/types.ts` · `.../periods/hooks/**` · `.../periods/components/period-list.tsx` · `.../periods/components/period-form-sheet.tsx` · `apps/bazaar/components/reports/period-pl-breakdown.tsx` · `apps/bazaar/config/menu.ts` | `impl-build` | ۴ | ✅ | `1349062e` — breakdown renders all 8 figures + caption «سود دوره» vs dashboard gross profit; caveat string ×2; menu rows without `feature: capital` (ق۱۲); row link to `/periods/[id]`; form defaults to current Jalali quarter; audit's OUTSIDE on `hooks/use-periods.ts` is the `dir/**` glob false positive (HANDOFF trap 2) |
| [۱۰](./cards/10.md) | `apps/bazaar/app/(protected)/periods/[id]/**` | `impl-build` | ۵ | ✅ | `18d99bd4` — reopen submit = reason ≥10 ∧ no blockers ∧ (no warnings ∨ ticked); client ack key mirrors server `warningKey` (not imported: `node:crypto`); own `fetch` for reopen so a 409's fresh warnings survive (`apiFetch` drops them); stakeholder `kind` joined client-side — **gap:** `PeriodDistributionRow` has no `kind`, close it in a later card; OUTSIDE ×6 = glob false positive (`[id]` brackets) |
| [۱۱](./cards/11.md) | `apps/bazaar/app/api/profit-share-settings/route.ts` · `apps/bazaar/app/(protected)/stakeholders/components/profit-share-settings-sheet.tsx` · `.../stakeholders/components/stakeholders-toolbar.tsx` · `.../stakeholders/hooks/use-profit-share-settings.ts` · `.../stakeholders/types.ts` | `impl-feature` | ۴ | ✅ | `b971456b` + `611a6663` — GET never creates a row (`exists:false` + defaults), PUT upserts; client hint runs `validateProfitShares` over live partners; audit caught a hand-made `<input>`, fixed to `@atlas/ui` `Input` |
| [۱۲](./cards/12.md) | `apps/bazaar/app/(protected)/reports/period/**` | `impl-feature` | ۵ | ✅ | `8c25271c` + `6afb2fbd` — server guard page + client body; query disabled until picker is set; audit fixed the reopen banner to card ۱۰'s exact string (shown only when `entriesReissueRequired`); OUTSIDE ×3 = `dir/**` false positive |
| [13f](./cards/13f.md) | `packages/core/database/prisma/bazaar/scripts/phase17-verify-fixture.ts` · `docs/bazaar/tasks/phase-17/VERIFY_ENV.md` · `apps/bazaar/.env.local` (uncommitted) | `impl-build` | ۶ | ✅ | `5ad3967e` — DB `bazaar_phase17_verify`, orgs A (capital on) / B (off), target ۱۴۰۵ ف۱ + ف۲; real `lib/*` functions, confirm transactions replicated with historical `confirmedAt`; script refuses any other DB name; idempotent (14 table counts equal on rerun); app on 4105 (`next dev -p 4105` — `PORT=` is ignored, `dev` hardcodes `-p 3007`); hit the 110-turn cap once, resumed |
| [۱۶](./cards/16.md) | `apps/bazaar/app/api/inventory/valuation/route.ts` · `apps/bazaar/lib/inventory/write-valuation-snapshot.ts` · its new pure helper + test | `impl-build` | ۷ | ✅ | `6fb40076` — pure `resolveValuationAsOf` (`lib/inventory/valuation-as-of.ts`, 5 tests incl. = `jalaliQuarterRange().startDate`); GET and POST both basis-aware now; `valueStockAt` keeps `createdAt <= asOf`. Diagnosis of `totalValue = 0`: fixture writes `purchaseUnitCost: 0` on sale/return items, so the RETURN move (unitCost 0) is the latest inbound and zeroes valuation — fixture defect (open question for production: see HANDOFF) |
| [13g](./cards/13g.md) | `packages/core/database/prisma/bazaar/scripts/phase17-verify-fixture.ts` · `docs/bazaar/tasks/phase-17/VERIFY_ENV.md` | `impl-build` | ۷ | ✅ | `34550549` — cost via `resolveCostBasis` (`lib/pricing/pricing-settings.ts`, `currentUnitCost ?? purchasePrice`) on all 3 sites; DB dropped+recreated, 0 periods / 0 snapshots; script prints org-A ۱۴۰۵ ف۱ PERIOD_END valuation **982,135** via real `valueStockAt` and fails if ≤0; one zero-cost item left = org B productC (never bought). 🔴 **found:** real POS `app/api/invoices/route.ts:163` + `invoices/autosave/route.ts:98` snapshot `purchasePrice ?? 0`, so a produced-only product sells at cost 0 — production COGS defect, needs its own card |
| [۱۷](./cards/17.md) | `apps/bazaar/app/(protected)/periods/[id]/**` | `impl-build` | ۷ | ✅ | `5780c66c` — `valuation-snapshot-sheet.tsx` (GET preview → POST), button on both missing-snapshot findings, date from period `startDate`/`endDate` via `tehranDayKey`; 409 → `toast.error`; table copied from `profit-distribution-table.tsx` (capital-ledger-sheet is a div list). **gap:** `ValuationLine` has no product name, sheet shows `productId` — needs a name in `lib/inventory/valuation.ts`/route in a later card |
| [۱۸](./cards/18.md) | `apps/bazaar/app/api/invoices/route.ts` · `apps/bazaar/app/api/invoices/autosave/route.ts` · new helper + test under `apps/bazaar/lib/pricing/` | `impl-build` | ۸ | ✅ (۰۴ approved 1405/07/27) | `5a51b418` — one helper `lib/pricing/resolve-invoice-item-cost.ts` (`resolveCostBasis(product) ?? 0`, 4 tests) used by both POS writers; product queries use `include` so `currentUnitCost` is loaded; `returns/route.ts:131` copies the item cost (unchanged, now inherits the right value); no backfill of existing rows — question for ۰۴ |
| [۱۹](./cards/19.md) | `apps/bazaar/app/api/reports/period/route.ts` | `impl-feature` | ۸ | ✅ | `4e656f0d` — live `purchasesValue` = purchases + production conversion (as `close-period.ts:110`); live branch returns real `reopenCount`/`entriesReissueRequired` from the period row (monthly: `false`); smoke on org A ف۲ OPEN-after-reopen: 550,000 / 1 / true |
| [۲۰](./cards/20.md) | `packages/core/database/prisma/bazaar/scripts/backfill-sale-item-cost.ts` · `docs/bazaar/deployment/BACKFILL_SALE_ITEM_COST.md` | `impl-build` | ۹ | ✅ (۰۴ approved 1405/07/27) | `c4ca7819` — `--report` (default) / `--apply --expect-items N --expect-returns M`, one transaction; cost = `valueStockAt` at `confirmedAt`, `> 0` only; cascades to `SalesReturnItem` + RETURN `StockMove`; refuses inside CLOSED periods via `assertPeriodOpen` (proven on scratch DB) and before a frozen snapshot (logic only, not exercised); ambiguous multi-row returns refused; report lists zero-valued products. **Not run on production** — station cannot reach it; runbook `docs/bazaar/deployment/BACKFILL_SALE_ITEM_COST.md` for Saeed/PMO, after deploy |
| [۱۳](./cards/13.md) | — (verification only; edits nothing) | `impl-verify` | ۶ | ✅ **all 27 rows (BZR-M18)** · **run C:** ۱۹ ✅ (partner at −59,102 ⟹ `lossRecoveryAmount` 48,858 = total, payable 0, shown in table) · ۲۳ ✅ (ف۲ re-close netProfit 81,430 unchanged) · ۲۷ ✅ after card ۱۹ (banner on `/reports/period`; opening 982,135 + purchases 550,000 − closing 1,353,565 = cogs 178,570) · **run B2:** ۱۶ ۱۷ ۲۶ ✅ (۲۶: JS-canonical sha ≠ psql `jsonb::text` sha, as the card allows); ۱۹ ⏭ no negative balance was set up; ۲۷ ❌ `/reports/period` live branch dropped `entriesReissueRequired` after reopen ⟹ card ۱۹. Final DB: org A ف۱ + ف۲ CLOSED, org B ف۱ CLOSED · **run B1 ✅ (BZR-M18):** rows ۱ ۳ ۶ ۹ ۱۳ ✅ on a recreated DB, snapshots made via card ۱۷ sheet, closed figures match `/reports/period` exactly; ⚠ live preview before close showed purchases 1,050,000 vs stored 1,250,000 (production term missing from live path — scouting) · **run A ✅ (BZR-M18):** rows ۲ ۴ ۵ ۷ ۸ ۱۱ ۱۲ ۱۴ ۱۵ ۱۸ ۲۰–۲۵ ✅, ۱۰ «پیش‌شرطش نیست» (ف۱ is a loss; mirror LOSS_ABSORBED checked ✅), 0 ❌; migrations 36/36; PERIOD_END value 982,135 = expected; card wording gaps: row ۴ also needs `OPENING_SEED`, row ۸ `purchasesValue` column = purchases + production (ق۱, by design) · prev run A (BZR-M17): row ۴ ❌ — first period cannot close (`OPENING_SEED` stored end-of-day vs lookup at `startDate`) ⟹ cards ۱۶/۱۷; rest unreachable. Rerun A+B after ۱۷ | |
| [۱۴](./cards/14.md) | `packages/core/database/prisma/bazaar/migrations/20261015000000_phase17_step5_period_reopen/migration.sql` · `packages/core/database/prisma/bazaar/schema.prisma` · `apps/bazaar/prisma/schema.prisma` · `apps/bazaar/lib/periods/reopen-preconditions.ts` · `apps/bazaar/lib/periods/reopen-preconditions.test.ts` | `impl-build` | ۲ʹ | ✅ | `e82fbbf5` — 10 tests; 34 migrations replayed on scratch DB, `migrate diff` empty; named relations `PeriodClosedBy`/`PeriodReopenedBy` |
| [14b](./cards/14b.md) | `apps/bazaar/lib/periods/reopen-preconditions.ts` · `apps/bazaar/lib/periods/reopen-preconditions.test.ts` | `impl-build` | ۳ʹ | ✅ | `a947e9a7` — 11 tests; returns `{ blockers, warnings }`, each finding has `severity` + `subjectId`; ack key = `code:subjectId` (`LATER_PERIOD_CLOSED:1405-3`, `DISTRIBUTION_PAID:<stakeholderId>`); input gained `paidAmount` (payable = total − lossRecovery); local `formatTomanFa` because `lib/` never imports from `app/`; explicit no-age-finding test |
| [۱۵](./cards/15.md) | `apps/bazaar/lib/periods/reopen-period.ts` · `apps/bazaar/lib/periods/reopen-period.test.ts` · `apps/bazaar/app/api/periods/[id]/reopen/route.ts` | `impl-build` | ۴ | ✅ | `6fa5b8f1` + `fd78bc00` — 20 tests; `computeReopenGate` shared by GET and POST; backup payload canonicalized once then hashed (determinism tested), carries `reason` + `acknowledgedWarnings`; snapshot delete keyed on `asOf = endDate`, same as `collectPeriodInputs`; audit caught `[A,A]` passing as an ack of `{A,B}` — duplicates now refused outright |

## Waves — what is parallel and why the next one waits

| wave | parallel cards | why the next wave waits |
|---|---|---|
| **۱** | ۰۱ | every other card needs the generated client (`AccountingPeriod`, `ProfitDistribution`, `ProfitShareSetting`, the valuation snapshot models, `CapitalMove.period`) |
| **۲** | ۰۲ · ۰۳ · ۰۴ | three disjoint pure-logic modules. None imports another. Everything downstream imports all three |
| **۲ʹ** | ۱۴ | schema card alone, before wave ۳. Carries the backup model and reopen columns for `AccountingPeriod`; wave ۳ cards need the regenerated client |
| **۳** | ۰۵ · ۰۶ · ۰۷ · ۰۸ | ۰۶ reads the snapshot rows ۰۵ writes, but only through the **model** (card ۰۱), not through ۰۵'s route — so they are genuinely parallel. ۰۷ imports `period-lock.ts` from card ۰۲ |
| **۴** | ۰۹ · ۱۱ · ۱۵ | ۰۹ ships `types.ts`, `hooks/` and the shared `period-pl-breakdown.tsx` that ۱۰ and ۱۲ both consume; ۱۵ reuses `collectPeriodInputs` and the lock discipline from card ۰۶ |
| **۵** | ۱۰ · ۱۲ | both import card ۰۹'s breakdown component and its types |
| **۶** | ۱۳ | verification runs last, and cannot run here at all |

**The one file two cards come near:** `apps/bazaar/config/menu.ts`. Card ۰۹ adds **both** new rows (`/periods` and `/reports/period`) in one edit. Card ۱۲ touches no menu file.

---

## Decisions of this pack — the questions a worker would otherwise re-derive, wrongly

### ق۱ — reconciliation ۱: what COGS actually reads for "cost of the period's production"

🔴 **`ProductionOrder.totalCost` is the wrong number to add, and adding it double-counts.** It exists and is correct for what it is (`apps/bazaar/lib/production/compute-production-cost.ts:55` → `const totalCost = inputsTotal + expenseTotal`; schema line `1321`: `totalCost Int @default(0)`), but `inputsTotal` is the cost of goods **already counted in `purchasesValue`** when they were bought. Production is an internal transformation, not an acquisition: it consumes inventory value and re-labels it. The only **new** value a production order brings into the business is its conversion cost.

So the period's production term is:

```
productionConversionValue = Σ ExpenseAllocation.amount  where productionOrderId ∈ the period's CONFIRMED ProductionOrders
                          ≡ ProductionOrder.totalCost − Σ ProductionInput.amount
```

That is precisely what spec §۴-۲'s `conversionCost` *meant*; the field was never built (deviation ۱۲) because Saeed wanted separate expense rows, and those rows reach the same number through `ExpenseAllocation.productionOrderId`. **No new field is created.** `computeProductionCost()` already returns this value as `expenseTotal`.

Proof the arithmetic closes: buy 100kg butter landed 1,000,000 → `purchasesValue` 1,000,000. Produce: consume all of it (`inputsTotal` 1,000,000) plus 200,000 wage → `totalCost` 1,200,000, output 70kg. Nothing sold, so `closingInventoryValue` = 1,200,000. COGS must be 0, and `0 + 1,000,000 + X − 1,200,000 = 0` ⟹ `X = 200,000` = the conversion cost. Adding `totalCost` instead would make COGS −1,000,000.

This is the same rule as `BRIEF ت۱` seen from the other side: a `PRODUCT_COST` expense is counted **exactly once**, on whichever side of the ledger its allocation sits.

**The leak this exposes, and the guard for it:** a `PRODUCT_COST` `ExpenseDoc` with no `ExpenseAllocation` row at all would be counted on neither side and vanish from the P&L. Today it cannot happen — `app/api/expenses/route.ts:132` refuses a `PRODUCT_COST` doc with zero targets and `:159` refuses non-`CONFIRMED` targets. Card ۰۶'s preflight asserts it anyway (one cheap query) because a future route could re-open it silently.

### ق۲ — reconciliation ۲: `openingInventoryValue` for the very first period

Three parts, none of which invents a number:

1. **Period N > 1** — `openingInventoryValue` = the **stored** `closingInventoryValue` of the immediately preceding `CLOSED` period. Never recomputed (`BRIEF ت۶`). If the preceding period is missing or still `OPEN`, the close is **refused** with an explicit message. A chain with a hole is not a chain.
2. **Period one** — a required `InventoryValuationSnapshot` with `basis = OPENING_SEED` at the period's `startDate`, produced by the same valuation function every other snapshot uses (card ۰۴). The unit cost is **reconstructed from the `StockMove` ledger**: the `unitCost` of the latest inbound move (`qty > 0`, `unitCost IS NOT NULL`) at or before that instant. `StockMove.unitCost` is written on every inbound path — `landedUnitCost` by the purchase confirm, `outputUnitCost` by the production confirm — so this is a reconstruction, not a guess.
   🔴 **Never `Product.currentUnitCost`** for a historical snapshot. It is a live cache that has moved on (its own schema comment says it is deliberately approximate); using it would value last quarter's stock at this quarter's prices and `BRIEF ت۶` would then freeze that wrong number forever.
3. **Stock with no resolvable cost is labelled, not guessed.** A product with positive quantity and no inbound move carrying a `unitCost` (ADJUSTMENT-only stock, the 210 phase-0 imports) contributes **0** to the value and **1** to `uncostedProductCount`. The close is still allowed; the number is published with «موجودی بدون بهای شناخته‌شده: N کالا» on the same screen. Precedent and principle: `BRIEF ت۲` — a missing number stated plainly is honest, a guessed one is not.

### ق۳ — reconciliation ۳: the exact status set, and the exact date field, for every input

🔴 **One clock: the `StockMove` ledger.** `StockMove` has no event-date column, only `createdAt`, and the move is created in the same `$transaction` as the document's confirm. So **period membership for anything with an inventory side is `confirmedAt`, never the user-entered document date.** If `purchasesValue` were filtered by `invoiceDate` while the valuation walked `StockMove.createdAt`, a back-dated invoice would add to this quarter's purchases while its goods appeared in next quarter's opening inventory — COGS overstated here, understated there, and no error anywhere. `invoiceDate` and `producedAt` stay user-facing document dates, shown in the UI, never used for period membership.

| snapshot field | source | status set | date field |
|---|---|---|---|
| `revenue` | `Invoice` minus `SalesReturn` | both `CONFIRMED` only — `DRAFT` and `CANCELLED` excluded | each on its **own** `confirmedAt` (a return is counted when the return was confirmed, not when the original sale was) |
| | amount = `Σ (customerAmount + sponsorAmount)` − `Σ (refundCustomer + refundSponsor)` | | identical to `app/api/reports/summary/route.ts` so the two published numbers cannot contradict |
| `purchasesValue` | `PurchaseInvoiceItem` | parent `PurchaseInvoice.status = CONFIRMED` | `PurchaseInvoice.confirmedAt` |
| | amount = `Σ (netAmount + allocatedExpense)` — see ق۴, **not** `landedUnitCost × qty` | | |
| production term | `ExpenseAllocation` | parent `ProductionOrder.status = CONFIRMED` | `ProductionOrder.confirmedAt` |
| | amount = `Σ ExpenseAllocation.amount` (ق۱) | | |
| `periodExpenses` | `ExpenseDoc` | `expenseCategory.kind = PERIOD_COST` **only** (`BRIEF ت۱`). `ExpenseDoc` has no status column — the row exists or it does not | `ExpenseDoc.occurredAt` (no inventory side, so the user's "this quarter's rent" is the right clock) |
| `opening` / `closingInventoryValue` | `InventoryValuationSnapshot` | ق۲ | snapshot `asOf` |

**Preflight (§۵-۴ step ۱) uses the document date, because a `DRAFT` has no `confirmedAt`:** any `DRAFT` `PurchaseInvoice` with `invoiceDate ≤ endDate`, or `DRAFT` `ProductionOrder` with `producedAt ≤ endDate`, blocks the close. **`≤ endDate`, not "inside the period"** — a draft dated before the period that is confirmed afterwards lands in a later period's purchases while its goods were already sold, which is the same split-clock bug from the other direction.

### ق۴ — how remainder-bearing rounding and `Math.round` interact

They do not collide, because they are used in disjoint situations, and the close engine must respect the boundary:

- `splitProportional(total, weights)` (`apps/bazaar/lib/money/allocate.ts`) is for **splitting one total into N stored rows** — profit split, loss absorption, halving an odd amount. `Σ result === total` exactly, remainder to the largest weight, ties to the first index, so the caller's ordering must be deterministic. This is `BRIEF ت۳`, already built and already used by `lib/capital/credit-moves.ts` and `app/api/expenses/route.ts`. **Do not write a second splitter.** It has no test file today; card ۰۳ adds one.
- `Math.round` is used **only** where the output is a single per-unit number with nowhere to put a remainder (`landedUnitCost` — deviation ۶; `outputUnitCost` — deviation ۱۳), and in both cases the **exact** total is stored in a separate column (`netAmount + allocatedExpense`; `ProductionOrder.totalCost`).
- 🔴 **Therefore the close engine reads the exact-total columns and never multiplies a rounded unit cost by a quantity.** `Σ landedUnitCost × qty` can differ from `Σ (netAmount + allocatedExpense)` by up to half a toman per line, and that residue would be frozen into a snapshot and then show up as "the shares do not add up".
- **Inventory valuation is the one place with no exact-total column to fall back on** — it is inherently `qty × unitCost`. So the snapshot stores the value it used, per product line, which is what makes the number explainable a quarter later. Same reasoning as `ProfitDistribution.weightedCapital` being stored.

### ق۵ — concurrency: `pg_advisory_xact_lock`, yes, and exactly where (`BRIEF ت۱۲`, answered explicitly)

**There is no "max + 1" anywhere in step 5** — `AccountingPeriod` is keyed by `@@unique([organizationId, jalaliYear, quarter])`, so a duplicate create is a `P2002` → `409`, not a race. The four historical breakages do not apply. Two real concurrency needs remain:

1. **Claiming the close.** `tx.accountingPeriod.updateMany({ where: { id, organizationId, status: 'OPEN' }, data: { status: 'CLOSED', … } })` and refuse when `count === 0`. Copy the pattern verbatim from `app/api/purchase-invoices/[id]/confirm/route.ts` (its `claimed.count === 0 → ALREADY_CONFIRMED` block, line 62). Two simultaneous closes: one wins, the other gets `409`.
2. **Stopping a document from landing in a period while it is being closed.** The claim above does not help: a confirm already in flight does not see `CLOSED`. So the close transaction takes `pg_advisory_xact_lock(hashtext('period-close:' || organizationId))` **before** reading any input, and every back-datable write path takes the **same** key before its own check (card ۰۷). A confirm then happens wholly before the close (and is counted) or wholly after (and is rejected). One shared key, exported once from `lib/periods/period-lock.ts` (card ۰۲) — never retyped.

🔴 **The POS sale and sales-return paths are deliberately NOT guarded and NOT locked.** `Invoice.confirmedAt` and `SalesReturn.confirmedAt` are always "now" — neither is user-settable — so a sale cannot land in a closed period at all. Putting this lock on the hot POS path would serialize the till against an admin's quarterly close for no benefit. Do not "complete" card ۰۷ by adding it there.

### ق۶ — the seam between the close engine and the reporting layer

One function computes, one writes, one renders. Stated as a rule because the phase-24 lesson is that two code paths producing "the same" number diverge and nobody can say which is right:

- **`computePeriodPL(inputs)`** (card ۰۲) is pure: named numeric inputs in, the seven snapshot figures out. It touches no DB, knows no status sets, and is the single definition of the arithmetic.
- **`collectPeriodInputs(db, org, range)`** (card ۰۶) is the only place the status sets and date fields of ق۳ are written down. Both the close engine and the report API call it — the report is not allowed its own query set.
- **The close engine persists `computePeriodPL`'s output as the frozen snapshot.** The report **never** persists and never closes a period (`BRIEF ت۷`).
- 🔴 **For a `CLOSED` period the report returns the stored snapshot and does not recompute** (`BRIEF ت۶`). For an `OPEN` period or an arbitrary month it computes live and the response carries `computed: 'live'`, which the UI renders as «محاسبهٔ زنده — تا بستن دوره قابل تغییر است». A closed period's response carries `computed: 'snapshot'`. Without this flag the two numbers drift and the screen cannot say which it is showing.
- **A quarterly figure is the formula run over the whole quarter, never the sum of three months** (`BRIEF ت۵`). Falls out for free: the report takes a range, not a list of months.

### ق۷ — retro-allocation into a closed period is rejected (a gap in the spec, not a detail)

Spec §۴-۳ justifies periodic averaging with "the freight and customs invoice always arrives **after** the goods, and with the periodic method every expense that arrives by quarter-end is in before the average is computed." True — and silent about one arriving **after** the close. Combined with `BRIEF ت۶` (a closed snapshot is never recomputed) the money would simply disappear: allocating a `PRODUCT_COST` expense onto a purchase invoice confirmed in a closed period raises that invoice's `allocatedExpense`, and no published number ever moves.

**Decision: card ۰۷ rejects it with `409` and a message naming the period** — «دورهٔ ۱۴۰۵ فصل ۲ بسته شده است؛ این هزینه باید در دورهٔ باز ثبت شود». The expense is then recorded against the open period, where it is visible. This applies to `ExpenseDoc` create/delete, `PurchaseInvoice` confirm, `ProductionOrder` confirm, and `PaymentOut` create/edit/delete — the four document types whose date is user-settable. Reopening is ق۱۴: **one** route may set `CLOSED → OPEN` — card ۱۵'s `POST /api/periods/[id]/reopen`, `SUPER_ADMIN` only, after a mandatory `PeriodReopenBackup`. Every other route still may not, and ق۷'s `409` guard is unchanged while the period is closed.

### ق۱۴ — a CLOSED period CAN be reopened (technician ۰۴, 1405/07/23 — supersedes the last sentence of ق۷)

Asked by `BZR-M16`, answered by Mr. Erfanian (technician ۰۴, who has written accounting software), verbatim:

> دوره مالی بسته شده قطعا قابل باز شدن هست، منتهی با پیش‌شرط‌هایی:
> ۱- سطح دسترسی با بالاترین سطح (مدیر مالی ارشد) مجاز به این کار می‌باشد
> ۲- بکاپ الزامی از همه دوره‌ها قبل از بازگشایی جهت جلوگیری از دست رفتن داده در صورت خطاهای انسانی
> ۳- در صورت هر گونه تغییر در دوره بسته‌شده، سند اختتامیه آن دوره و سند افتتاحیه دوره جدید باید مجدد صادر گردد

Consequences, before wave 3 is dispatched: card ۱۰ must not tell the user the close is irreversible;
the reopen path is new card(s) ۱۴+ designed by `impl-architect`, who also says whether cards
۰۶/۰۷/۱۰ need amending (the closing/opening entries of condition ۳ live in phase 24's books).
Until that lands, ق۷'s 409 guard stands unchanged — a closed period is still closed.

### ق۱۵ — ۰۴'s answers to the four reopen questions (1405/07/25 — refines ق۱۴, overrides `Q14-IMPACT.md` where they differ)

Mr. Erfanian, verbatim:

> ۱- نقش سوپر ادمین کفایت است
> ۲- حتی اگر سود به شریک پرداخت شده باشد، در نهایت عدم دسترسی به منزله ضعف در طراحی تلقی شده و نباید از طرف نرم‌افزار اتفاق بیفتد، اخطارهای لازم در زمان بازگشایی به کاربر مدیر داده می‌شود و در نهایت مدیر و مدیر مالی برای راهکاری جهت برگشت یا تعدیل سودهای پرداخت‌شده پیدا خواهند کرد که راهکارهای متعددی دارد
> ۳- هیچ‌کدام از دوره‌ها غیرقابل بازگشایی نیستند ولی درصورت نیاز به تغییر باید اخطارهای لازم داده شود و فقط با کاربر سوپر ادمین قابل ویرایش است، مضاف بر اینکه کارکرد همه کاربران در تاریخچه عملکرد کاربران باید ذخیره و قابل مرور باشد.
> ۴- هیچ محدودیت زمانی نخواهد داشت و باید توسط مدیر قابل ویرایش باشد فقط با اخطار و هشدار تبعات

What this means for the cards:
1. **Gate = `SUPER_ADMIN`** (`requireSuperAdmin`). No fourth role. Cards ۱۴/۱۵ already assume this.
2. **A `PAID` distribution must NOT block a reopen.** It becomes a **warning** the SUPER_ADMIN acknowledges.
   The software does not reverse or adjust the paid amount; managers settle it outside. The reopen still
   archives the distribution in `PeriodReopenBackup` and must not create a compensating `PaymentOut`.
3. **No period is un-reopenable**: a later period still `CLOSED` is a **warning** (with the chain consequence
   of ق۲ spelled out), not a refusal. Every reopen/close action must land in bazaar's user-activity history
   (measure what exists — an `ActivityLog`/audit model or not — before writing the card; if none exists, a
   general all-users activity log is a separate requirement for ۰۴'s backlog, not silently built here).
   **Measured by `BZR-M17` (scout, 1405/07/25): bazaar has no activity/audit model, writer or page.** So the
   general log is ۰۴'s backlog; inside step 5 the close/reopen record is `closedById`/`reopenedById` + the
   `PeriodReopenBackup` rows, exposed by card ۱۵'s `GET …/reopen` and listed on card ۱۰'s page.
4. **No time limit.** Old periods reopen with a consequences warning.

⇒ **Card ۱۴ is ✅ but its `reopen-preconditions.ts` refuses on findings 3 (later closed period) and 4 (PAID).
These must become warnings** — a new small card (`14b`, `impl-build`, owns only
`apps/bazaar/lib/periods/reopen-preconditions.ts` + its test) before card ۱۵ is dispatched; card ۱۵ and
card ۱۰'s reopen dialog must show the warnings and require an explicit acknowledgement, not disable the button.

### ق۱۶ — the user-activity history is its own phase, at the end (technician ۰۴, 1405/07/27)

Mr. Erfanian, verbatim:

> دفتر سابقه فعالیت کاربران یک نرم افزار حسابداری بسیار مهم است و احتمالا  باید در انتها  به عنوان یک فاز مجزا به پروژه بازار اضافه گردد؛ هر کاربر باید سطح دسترسی و نام کاربری و رمز عبور مختص به خود داشته باشد

Consequences: **not built in phase 17.** Inside step 5 the close/reopen record stays `closedById`/`reopenedById` +
`PeriodReopenBackup` (ق۱۵). A separate, final bazaar phase gets a ROADMAP row: an all-users activity log, with every
user holding their own account (username, password, role) — so every logged action names one real person, never a
shared login. Measure what bazaar's `User`/`Role` model already gives (scout) before that phase is packed.

### ق۸ — how `PAID` settlement is recorded, so capital balance stays `Σ amount`

`PaymentOut` + **two** `CapitalMove` rows, both at `endDate`: `PROFIT_RETAINED` `+share` (the distribution being credited) and `PROFIT_PAID` `−share` (it leaving again). Net effect on capital zero, which is exactly what the enum comment means by "does not reduce capital". One code path for both settlements — `RETAINED` is the first row alone — and the invariant `capitalBalance = Σ CapitalMove.amount` (relied on by `app/api/stakeholders/route.ts`'s `groupBy`) stays literally true. No zero-amount rows, no `WITHDRAWAL` (that means the owner took money out of capital, a different event). `RETAINED` is the standing procedure (`BRIEF ت۹`); `PAID` is supported and not the current practice.

### ق۹ — `ProfitDistribution.lossRecoveryAmount`, one new field

`BRIEF ت۱۰` (a negative capital balance is filled first, only the surplus is payable) is unexplainable without storing the amount that went into the hole. Same reasoning the spec already applies to `weightedCapital`: "ذخیره می‌شود تا عدد قابل توضیح باشد". So `total` stays the gross share and `lossRecoveryAmount` records how much of it was absorbed; payable = `total − lossRecoveryAmount`, derived, never stored. The recovery is computed from the stakeholder's capital balance **at `endDate`**, not today's.

### ق۱۰ — the depreciation caveat lives in one component, so no surface can omit it

`BRIEF ت۲` requires «استهلاک لحاظ نشده» on **every** surface showing `netProfit` or a stakeholder's share, as an acceptance row, and forbids any estimated or manual depreciation field. The sturdy way to get that is structural: card ۰۹ builds `components/reports/period-pl-breakdown.tsx` with the caveat inside it, and cards ۱۰ and ۱۲ render that component rather than their own layout. Each of the three cards then carries its own acceptance row greping for the string on its own page. **No card may add a depreciation input, column or settings field.** When phase 21 lands, the caveat is removed from one file.

### ق۱۱ — what `retainedProfitEarnsCapitalReturn` actually switches

`true` (default, `BRIEF ت۹`): every `CapitalMove` counts toward time-weighted capital. `false`: `PROFIT_RETAINED` moves are **excluded** from the weight, so a retained share raises the balance shown in the ledger but earns no capital return. One boolean parameter on `computeWeightedCapital`, no second function, no branch outside it.

### ق۱۲ — `featureCapital` off

`BRIEF ت۱۳`: the boundary is structural. `featureCapital = false` ⟹ zero `CapitalMove` and zero `ProfitDistribution` are produced by a close — **but the period still closes and its P&L is still published**, because a single-owner shop wants the quarterly profit number without any stakeholder split. Precedent: `openCreditForInvoice` in `lib/capital/credit-moves.ts` is silent, not erroring, when the flag is off. Where the flag is **on** and there is no active stakeholder, the close fails loudly — same choice, same reason as `NoActivePartnersError`.

### ق۱۳ — access

`ADMIN` / `SUPER_ADMIN` only, server-side, on every route and every page (`BRIEF ت۱۱`). `requireSession` + `requireAdmin` + `requireOrgId` from `@/lib/api-helpers` on API routes; `getServerSession` + `redirect('/pos')` on pages — copy `app/(protected)/stakeholders/page.tsx:15-18`. `roles` in `config/menu.ts` hides the item and is **not** the gate.
