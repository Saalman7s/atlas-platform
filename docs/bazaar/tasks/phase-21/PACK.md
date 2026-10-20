# PACK — bazaar / phase 21 — fixed assets and depreciation

> spec: [`docs/bazaar/features/fixed-assets.md`](../../features/fixed-assets.md). Cite its sections as `spec §<n>`. Its §۸ holds the eight open questions **with a decided default each** — no card is blocked on an answer.
> upstream spec this phase changes the behaviour of: [`purchasing-costing-and-investors.md`](../../features/purchasing-costing-and-investors.md) §۸-۴, and [`tasks/phase-17/PACK.md`](../phase-17/PACK.md) decisions ق۱ · ق۳ · ق۱۰ · ق۱۲ · ق۱۴ (read the one your card cites, not all).
> phase status: **only** in [`ROADMAP.md`](../../ROADMAP.md) row ۲۱. **Card** status: only the ownership table below.
> **Copy reference is `apps/bazaar` itself** — this is net-new domain logic with a very close in-app analogue (phase 17 step 5). `ledger.sh best` has no row for `fixed-assets`/`depreciation`.
> Commit prefix: `feat(bazaar):` unless a card says otherwise. Written by the architect session for `BZR-M19`, 1405/07/27.

## The one thing every card must not get wrong

🔴 **Depreciation reaches `netProfit` as a `PERIOD_COST` `ExpenseDoc`, not as a new term in `computePeriodPL`.** `apps/bazaar/lib/periods/period-pl.ts` is **owned by no card in this pack** and is not edited. `AccountingPeriod.depreciationExpense` is a **display breakout of `periodExpenses`**, never a second subtraction. Reason and the four things this inherits for free: spec §۵-۲, §۵-۴.

## Execution environment — read before writing any test command

- **Postgres is reachable on this station** at `localhost:15432` (`atlas-postgres-dev`, user/pass `atlas`/`atlas`), unlike when phase 17 started. `prisma migrate dev` still must **not** be used for the schema card — hand-write `migration.sql` (card 01) so the SQL shape stays reviewable, then `migrate deploy` onto a scratch DB and prove `migrate diff` is empty.
- Builder cards are accepted by `vitest` over pure logic in `apps/bazaar/lib/**` plus `tsc --noEmit`. Live flows are cards 15–18 (`impl-verify`), on the fixture of card 14.
- `cd apps/bazaar && npx vitest run lib/<dir>` · `cd apps/bazaar && npx tsc --noEmit`.
- 🔴 **`tsc --noEmit` carries one pre-existing error** — `lib/sponsor/import-roster.ts:21`, missing `@atlas/excel-import` types (phase 17 RETRO finding 5, still open). It is **not yours**. `pass:` conditions in this pack say "no new errors beyond that one"; do not fix it and do not argue about it.
- **Start the `nexus` container before any host `pnpm` run** — the repo `.npmrc` points at it and nothing auto-starts it. `npx vitest`/`npx tsc` against the existing `node_modules` do not need it.
- Verify app port for this phase is **4106** (`4105` is still serving the phase-17 verify fixture; `4101` is also taken; measured with `ss -ltn`, and neither appears in `docker-compose.dev.yml`).

## Ownership table — the only place card status lives

| card | owned paths (exclusive, file-level) | agent | wave | status | commit |
|---|---|---|---|---|---|
| [01](./cards/01.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../bazaar/migrations/20261019000000_phase21_fixed_assets/**` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۱ | ✅ | `3233030e` |
| [02](./cards/02.md) | `apps/bazaar/lib/assets/depreciation-schedule.ts` + `.test.ts` | `impl-build` | ۲ | ✅ | `791cb229` + fix `0aede172` |
| [03](./cards/03.md) | `apps/bazaar/lib/assets/period-depreciation.ts` + `.test.ts` | `impl-build` | ۲ | ✅ | `83dc3911` |
| [04](./cards/04.md) | `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/api/settings/route.ts` · `apps/bazaar/app/(protected)/settings/page.tsx` · `apps/bazaar/app/(protected)/settings/hooks/use-store-settings-form.ts` · `apps/bazaar/components/layouts/layout-14/components/sidebar-primary-menu.tsx` · `apps/bazaar/config/menu.ts` | `impl-chore` | ۲ | ✅ | `8a0e884a` |
| [05](./cards/05.md) | `apps/bazaar/lib/assets/run-depreciation.ts` · `apps/bazaar/lib/assets/system-expense-category.ts` · `apps/bazaar/app/api/assets/depreciation/route.ts` | `impl-build` | ۳ | ✅ | `20a67a92` |
| [06](./cards/06.md) | `apps/bazaar/app/api/assets/route.ts` · `apps/bazaar/app/api/assets/[id]/route.ts` · `apps/bazaar/app/api/asset-groups/route.ts` · `apps/bazaar/app/api/asset-groups/[id]/route.ts` | `impl-feature` | ۳ | ✅ | `f3451cff` |
| [07](./cards/07.md) | `apps/bazaar/lib/assets/dispose-asset.ts` + `.test.ts` · `apps/bazaar/app/api/assets/[id]/dispose/route.ts` | `impl-build` | ۳ | ✅ | `c18634c0` + `7c833280` |
| [08](./cards/08.md) | `apps/bazaar/app/api/expenses/[id]/route.ts` · `apps/bazaar/app/api/expense-categories/[id]/route.ts` | `impl-feature` | ۳ | ✅ | `ef5e2bd5` |
| [09](./cards/09.md) | `apps/bazaar/lib/periods/collect-period-inputs.ts` · `apps/bazaar/lib/periods/close-period.ts` · `apps/bazaar/app/api/reports/period/route.ts` | `impl-build` | ۴ | ✅ | `a701030c` |
| [10](./cards/10.md) | `apps/bazaar/app/(protected)/assets/page.tsx` · `.../assets/types.ts` · `.../assets/hooks/**` · `.../assets/components/**` | `impl-feature` | ۴ | ✅ | `b6cf1e26` + fix `d0d1191c` |
| [11](./cards/11.md) | `apps/bazaar/app/(protected)/assets/[id]/**` | `impl-feature` | ۵ | ✅ (files landed in manager commit by mistake) | `033b12d5` |
| [11b](./cards/11b.md) | `apps/bazaar/app/api/assets/[id]/route.ts` · `.../assets/types.ts` · `.../assets/[id]/**` | `impl-feature` | ۵ | ✅ | `6d0061e1` |
| [12](./cards/12.md) | `apps/bazaar/app/(protected)/assets/depreciation/**` | `impl-feature` | ۵ | ✅ | `bc6725e3` |
| [13](./cards/13.md) | `apps/bazaar/components/reports/period-pl-breakdown.tsx` · `apps/bazaar/app/(protected)/periods/[id]/components/close-period-panel.tsx` | `impl-build` | ۵ | ✅ (+3 unowned call sites, justified) | `9ce01370` |
| [14](./cards/14.md) | `packages/core/database/prisma/bazaar/scripts/phase21-verify-fixture.ts` · `docs/bazaar/tasks/phase-21/VERIFY_ENV.md` · `apps/bazaar/.env.local` (uncommitted) | `impl-build` | ۶ | ✅ | `82a48c73` + `975d31de` |
| [15](./cards/15.md) | — (verification only) | `impl-verify` | ۷ | ✅ 5/5 (row ۵ cost-lock: precondition absent until 16) | — |
| [16](./cards/16.md) | — (verification only) | `impl-verify` | ۷ | ✅ 5/5 + cost-lock 409 | — |
| [17](./cards/17.md) | — (verification only) | `impl-verify` | ۸ | ✅ 5/5 (A closed COVERED Σ 5,249,999, net −5,442,864; C blocked OPEN; B closed NO_ASSET_REGISTER) | — |
| [18](./cards/18.md) | — (verification only) | `impl-verify` | ۸ | ✅ 5/5 (reopen×2 + re-close identical −5,442,864; month ۷ did not leak; disposal loss 3,666,668 / gain 3,000,000 not in P&L. Row ۱ closed-period 409 proven by API only — UI alert unreachable by click) | — |

## Waves — what is parallel and why the next one waits

| wave | parallel cards | why the next wave waits |
|---|---|---|
| **۱** | 01 | everything needs the generated client (`FixedAsset`, `DepreciationRun`, `AccountingPeriod.depreciationCoverage`, `Organization.featureFixedAssets`) |
| **۲** | 02 · 03 · 04 | two disjoint pure-logic modules plus the flag wiring. None imports another |
| **۳** | 05 · 06 · 07 · 08 | 05 and 07 import card 02's schedule; 08 only needs card 01's `isSystem`/marker columns, not 05's writer |
| **۴** | 09 · 10 | 09 imports card 03's resolver; 10 needs card 06's routes and ships the `types.ts`/`hooks` that 11 and 12 consume |
| **۵** | 11 · 12 · 13 | 11/12 consume card 10's types; 13 needs the fields card 09 publishes |
| **۶** | 14 | fixture needs every writer committed |
| **۷** | 15 · 16 | register+schedule and the depreciation run. 16 leaves posted runs behind, which 17 needs |
| **۸** | 17 · 18 | the close/caveat run and the reopen/disposal run. **17 before 18** — 18 reopens the period 17 closed |

**The one file two cards come near:** `apps/bazaar/config/menu.ts`. Card **04** makes the single edit (`/assets` loses `comingSoon`, gains `feature: 'fixedAssets'`, and the depreciation row is added). Cards 10–12 touch no menu file.

**The one file no card owns, deliberately:** `apps/bazaar/lib/periods/period-pl.ts`. See the red box at the top.

## Decisions of this pack — what a worker would otherwise re-derive, wrongly

### ق۱ — a fixed asset is not inventory, and the proof is one required column

`PurchaseInvoiceItem.productId` is **required** (`schema.prisma:1053`) and confirming a purchase invoice writes an inbound `StockMove` per line. So registering a fridge as a purchase line would create a `Product`, put it in stock, and add its cost to that quarter's `purchasesValue` — one full pass through `cogs`, like a sack of flour. `FixedAsset` is therefore a standalone document whose `cost` never touches `purchasesValue`, `cogs` or any `StockMove`. spec §۲.

### ق۲ — but the money side must stay connected, or a stakeholder's contribution vanishes

`PaymentOut` gets a nullable `fixedAssetId` beside the existing `purchaseInvoiceId`/`expenseDocId` (`schema.prisma:1076-1079`). This is not for reporting: `app/api/payments-out/route.ts` already creates a `CapitalMove` of kind `CONTRIBUTION` for any payment carrying `paidByStakeholderId`. A fridge bought with an investor's money must weigh in phase 17's time-weighted capital. Without the column that contribution is unrecordable.

### ق۳ — one clock, and it is the one `PERIOD_COST` already uses

Period membership of a depreciation charge is `ExpenseDoc.occurredAt`, set to the **last instant of its Jalali month** (`jalaliMonthRange().endDate`). This is not a new rule — it is phase 17's ق۳ row for `periodExpenses`, unchanged. Do not introduce a second date column, and do not filter depreciation by `DepreciationRun.createdAt`: a run executed in Mehr for Shahrivar must land in Shahrivar's period.

### ق۴ — `jalaliMonthRange` already exists. Do not write a Jalali month helper

`apps/bazaar/lib/periods/jalali-quarter.ts:52` exports `jalaliMonthRange(jalaliYear, jalaliMonth): JalaliRange`, with tests (`jalali-quarter.test.ts`, 29 cases, stable under `TZ=UTC`, including the 1404/12/30 leap rollover). Every card that needs month boundaries imports it. A second implementation is how the leap-year bug comes back.

### ق۵ — the system-generated expense doc must be unforgeable *and* undeletable

Three separate holes, all closed by card 01's columns plus card 08:

1. a user deletes the depreciation `ExpenseDoc` (`app/api/expenses/[id]/route.ts` DELETE) ⟹ `periodExpenses` silently drops;
2. a user flips the «استهلاک دارایی ثابت» category's `stage` to `PACKAGING` ⟹ `expenseKindForStage` makes it `PRODUCT_COST` ⟹ the whole charge silently leaves `periodExpenses` and lands in landed cost instead. This is precisely the bug class the `ExpenseCategory.kind` comment at `schema.prisma:1152` exists to prevent;
3. a hand-made doc titled «استهلاک» gets counted as coverage ⟹ the caveat is removed on a number nobody computed. So coverage is keyed on `depreciationRunId: { not: null }`, never on a category name.

### ق۶ — no `JournalEntry`, no `PostingRule`, and this was measured

`grep -c "model PostingRule" packages/core/database/prisma/bazaar/schema.prisma` → **`0`**. Phase 24 was closed by Saeed at the end of step 3; step 4 (`PostingRule`) never got a pack. Building a posting engine for depreciation would be phase 24 step 4 under another name. So `DepreciationRun.entriesPostedAt DateTime?` is a **flag** — `null` means "no accounting voucher issued yet" — exactly the precedent of `AccountingPeriod.entriesReissueRequired` (`schema.prisma:1544-1548`). One nullable column, no engine. spec §۴.

### ق۷ — `PARTIAL` coverage blocks the close, and the close screen offers the fix

A period closed with half its depreciation posted freezes a wrong `netProfit` and distributes it. So a missing month is a preflight **blocker** (`DEPRECIATION_MONTHS_MISSING`), in the same `PreflightFinding[]` shape card 06 of phase 17 built — not a warning with an acknowledgement. To keep it from being a dead end, card 13 puts a "run the missing months" action next to the finding. spec §۵-۴ and open question س۳.

### ق۸ — reopen deletes the valuation snapshot but **not** the depreciation

`lib/periods/reopen-period.ts` deletes the `PERIOD_END` snapshot because it is derived from the close. Depreciation runs are derived from the **asset register**, not from the close, so they survive untouched, and a re-close recomputes `periodExpenses` from the same `ExpenseDoc` rows and lands on the same `netProfit`. Phase 17 card 13 row ۲۳ ("re-close of ف۲ left netProfit unchanged at 81,430") must still pass after this phase. The only way a re-close moves the number is a user running a missing month while the period is open — which is the whole point of reopening. spec §۵-۵.

### ق۹ — the caveat gate stays structural

Today `components/reports/period-pl-breakdown.tsx:96` renders «استهلاک لحاظ نشده» **unconditionally**, and phase 17's ق۱۰ says that unconditionality is the only reason three separate screens cannot forget it. Making it conditional reopens that guard. So: the coverage prop is **required with no default**, and if it is `undefined` at runtime the component renders the **phase 17 caveat**, not nothing. Card 13 owns this and its `pass:` greps the string is still in the file.
