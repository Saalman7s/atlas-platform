# PACK — bazaar / ریال — واحد ذخیره‌سازی ریال + تنظیم نمایش تومان

> **spec: this file.** There is no `docs/bazaar/features/*.md` for this change (`ls docs/bazaar/features/` → no rial/money/currency doc, measured 1405/08/10). The product-owner decision below **is** the spec; cards cite it as `PACK §<n>`.
> **۰۴ decision, 1405/08/10, verbatim:** «کل برنامه و دیتای ذخیره ریال شوند ولی در تنظیمات نرم افزار امکانی تحت عنوان نمایش تومان بجای ریال با انتخاب فقط در فاکتوروپرینت یا کل نرم افزار هم وجود داشته باشد»
> → three parts: **(۱)** every stored money amount becomes rial (×۱۰ data migration) · **(۲)** every label and formatter says ریال · **(۳)** a setting «نمایش تومان به‌جای ریال» with a scope choice — *only invoices/prints* or *the whole app* — that is **display-only** (÷۱۰ on display, ×۱۰ on input while toman is shown).
> **All 15 open questions were answered by ۰۴ on 1405/08/10**, plus one follow-up on placement (same day) — §«پرسش‌های باز» below is struck through and every card now states the decided behaviour with no option text. **This file was revised against those answers the same day** (architect pass ۲: `Decimal(20,0)` instead of `BigInt` changed the shape of the pack — three cards added, **20 total**).
> **Copy reference is `apps/bazaar` itself.** The rial-native accounting module (phase 24 step 2–3) already solved every hard sub-problem in this app: `ت۱۸`/`ت۳۱` of [`tasks/phase-24/STEP-2-PACK.md`](../phase-24/STEP-2-PACK.md), `apps/bazaar/lib/accounting/format.ts`, and `apps/bazaar/app/api/journal-entries/shared.ts` — the only `BigInt`/`Decimal` serializer that exists in this app today. `ledger.sh best` has no row for `money-unit`.
> phase status: [`ROADMAP.md`](../../ROADMAP.md). **Card** status: only the ownership table below.
> Commit prefix: `feat(bazaar):` unless a card says otherwise. Written by the architect session for `BZR-M27`, 1405/08/10.

## 🔴 The gate — no card starts before this is true

**`bazaar/bzr-m23-phase19` must be merged into `bazaar/bzr-m27-rial` first, with its cards 24 · 24b · 24c · 25 all landed.** Measured on that branch, 1405/08/10:

| phase-19 card | what it does | status there | what it leaves behind |
|---|---|---|---|
| 24 | `Product.supplierId` optional | ✅ `accb7ae2` | migration `20261025000000_product_supplier_optional` |
| 24b | `InvoiceItem.supplierId` optional | ✅ `66175d0c` | migration `20261026000000_invoice_item_supplier_optional` |
| 24c | `SalesReturnItem.supplierId` optional | ⬜ | **one more migration**, timestamp not yet known |
| 25 | «محصول» → «کالا» in every user-visible string | ⬜ | rewrites user-visible strings in the same ~78 files this pack's sweep cards rewrite |

Three consequences, all load-bearing:

1. **Card 25 and this pack's sweep cards (05–11) edit the same files.** Running them in either overlap order produces a merge conflict in every file and a silent half-revert in the loser. There is no partial unblock — the gate is all-or-nothing for all 20 cards.
2. 🔴 **The rial migrations must sort *after* phase 19's two (soon three).** This pack uses `20261101000000` (card 01), `20261101000100` (card 02) and `20261101000200` (card 13) — all later than `20261026…`. **Card 01's first action after the merge is `ls packages/core/database/prisma/bazaar/migrations/`**; if card 24c landed with a timestamp ≥ `20261101000000`, stop and report rather than renumber someone else's applied migration.
3. 🔴 **Every line number and file count in this pack is pre-merge.** The schema is 2469 lines here and 2473 on the phase-19 branch, and card 24c adds more. Each card re-measures with the grep it names (sweep contract item 1) and reports a mismatch *before* editing.

Check before dispatching anything:
```bash
git log --oneline bazaar/bzr-m27-rial | grep -iE 'کارت ۲۵|کارت 24c'   # → two commits
ls packages/core/database/prisma/bazaar/migrations/ | tail -5          # → nothing ≥ 20261101000000
```

## The five things every card must not get wrong

🔴 **۱. Every money column becomes `Decimal @db.Decimal(20,0)`, and that is a *type* change in app code, not just in Postgres.** ۰۴ answered **OQ-1 = د**. `numeric(20,0)` has no practical ceiling, which closes the hole `ت۱۸` recorded (`INTEGER` maxes at 2,147,483,647 — after ×۱۰ that is only 214,748,364 toman, which a quarterly `AccountingPeriod.revenue` or a wholesale `Invoice.total` passes). The price: **Prisma 7.8.0 types a `Decimal` column as `Prisma.Decimal` on every read** — verified in the generated client (`@prisma/bazaar-client/index.d.ts:81222`, where `JournalLine.exchangeRate` is `Decimal | null`) — and `Prisma.Decimal` supports no `+`, no `-`, no `Math.round`, and does not cross the server→client-component boundary as a plain value. Left alone that breaks every arithmetic site in `lib/**`, all 307 display call sites, and the 73-of-119 API route files that name a money field.

**Card [01b](./cards/01b.md) exists so that none of that happens:** one `$extends` *result* extension in `apps/bazaar/lib/db.ts` maps all 92 money fields back to `number` at the read boundary, so the rest of the app keeps the `number` contract it has today. Card [01c](./cards/01c.md) closes the two things a result extension cannot reach — `_sum` aggregates and `$queryRaw` rows. **After card 01c, no other card may let a `Prisma.Decimal` into app code, and no other card needs to care that the column type changed.**

🔴 **۲. The accounting ledger is already rial, is NOT migrated, and is NOT converted to `Decimal`.** `JournalEntry.totalDebit/totalCredit` and `JournalLine.debit/credit` are `BigInt // ریال` (schema `:2249`, `:2250`, `:2293`, `:2294`). `ت۳۱` settled it: «واحد پایهٔ دفتر کل **ریال** است. تومان یک تفاوت **نمایشی** است، نه یک واحد ذخیره‌سازی» — ۰۴'s decision, two phases early. **OQ-13 = الف** then puts the whole accounting module outside the display setting: it is always rial, on screen and on paper. **Any card that multiplies a `JournalEntry`/`JournalLine`/`Account` amount by 10 double-converts a ledger that was never in toman.** Card 02 names those four columns in an explicit exclusion list and does not rely on a type filter — in the one place in this app that balances to zero either way, a 10× error leaves every test green.

🔴 **۳. Display routes through exactly one pair of functions, and the pair is already there.** `formatToman` + `parseTomanInput` in `apps/bazaar/app/(protected)/products/lib/format.ts` are the app's only money formatter/parser: **307 call sites in 75 files** and **14 parse sites in 11 files** (measured). Card 03 re-homes them to `apps/bazaar/lib/money/display.ts` as unit-aware functions plus a `useMoney()` hook. Measured and load-bearing: of those 75 files, `products/lib/format.ts` is the definition itself and `lib/periods/reopen-preconditions.ts` only names `formatToman` in a comment (0 calls); of the **73 real callers, 70 carry `'use client'`** — so a hook covers all but three. The three exceptions, with their call counts: `invoices/[id]/receipt/receipt-content.tsx` (11 calls), `reports/financial-statements/page.tsx` (4), `customers/components/balance-badge.tsx` (1). Each already receives, or sits one prop away from, `StoreSettings`, so they take the explicit-argument form. **No card invents a second formatter.** There are already three near-duplicates in the tree and they are the reason this rule exists: `formatRial(string)` (`lib/accounting/format.ts:7`), a second `formatRial(bigint)` (`lib/accounting/journal/balance.ts:36`), and `formatTomanFa` (`lib/periods/reopen-preconditions.ts:147`).

🔴 **۴. «نمایش تومان» never reaches a stored value, a computation, or an API payload — with one named exception ۰۴ chose.** The precedent is `Organization.showCostCenterAsSubsidiary` — «**فقط نمایشی**… هیچ اثری روی ساختار ذخیره‌سازی ندارد — داده بایت‌به‌بایت یکسان است در هر دو حالت» (`lib/store-settings.ts:37-42`). Same contract here, and ۰۴ restated it on the same day: «محاسبات و ثبت کلا به ریال باشد». The *only* places the setting may change a number are the display edges: `÷۱۰` when a formatter renders, `×۱۰` when a parser reads an input back. `lib/pricing/**`, `lib/costing/**`, `lib/periods/**`, `lib/money/allocate.ts` and every API route keep working in rial and never read the setting.
**The one exception: OQ-10 = ج** — the supplier-invoice import unit radio's *default* now comes from the display setting. That is a display setting reaching a **storage** path, which this rule otherwise forbids; ۰۴ chose it for the click it saves. Card 06 implements it, and it is the subject of **NQ-2**, because with OQ-8's seeded value that radio now defaults to تومان on all three existing installs.

🔴 **۵. Toman display is exact — there is no rounding and nothing to "lose".** **OQ-6**, verbatim: «گرد به نزدیک‌ترین تومان ولی فقط با یک رقم اعشار» ⇒ **rial ÷ ۱۰, rendered with at most one decimal digit**, and ۰۴ confirmed that reading explicitly («درست است»). Any integer rial divided by ten has at most one decimal digit, so the rendering is lossless and reversible for every amount: `۱۲٬۳۴۵ ریال` → `۱٬۲۳۴٫۵ تومان`; `۱۲٬۳۵۰ ریال` → `۱٬۲۳۵ تومان`, with no trailing `٫۰`. **Consequence every sweep card depends on: a displayed column still sums to the displayed total, in both units.** The «۱ تومان گم شد» worry that `lib/money/allocate.ts:5` records does not apply to this phase, and no card needs to warn about it — pack v1 did, in four cards, and those warnings are gone. What *is* still open is the **input** side: see **NQ-3**.

## Execution environment — read before writing any test command

- **Postgres** on `localhost:15432` (`atlas-postgres-dev`, user/pass `atlas`/`atlas`). Verified listening.
- **Verify DB is `bazaar_rial_verify`.** It does not exist yet; card [16](./cards/16.md) creates it. Canonical path:
  ```bash
  docker exec atlas-postgres-dev psql -U atlas -d postgres -c "CREATE DATABASE bazaar_rial_verify OWNER atlas;"
  cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_rial_verify" npx prisma migrate deploy --config prisma.config.bazaar.ts
  ```
  🔴 **Never touch `bazaar_phase17_verify`, `bazaar_phase19_verify` or `bazaar_phase21_verify`** — they are the product owner's own review state for three earlier phases.
- **Verify app port is `4108`.** Free, measured with `ss -ltn` (only `:4100` and `:4101` are listening in the 41xx range); no 41xx port appears in `docker-compose.dev.yml` (`grep -n "410[0-9]\|411[0-9]" docker-compose.dev.yml` → nothing).
- **Never edit `apps/bazaar/.env.local`** — it is shared with other sessions' dev servers. Pass the variables on the command line; `@next/env` only assigns keys not already in `process.env`, so a launch-time override wins without changing the file:
  ```bash
  BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_rial_verify" \
    NEXTAUTH_URL="http://localhost:4108" pnpm --filter @atlas/bazaar exec next dev -p 4108
  curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4108/login   # → 200
  ```
- 🔴 **Parallel workers share this worktree — no `git checkout` / `restore` / `stash` / `reset` on any path, ever.** 1405/08/03 two files were silently reverted to HEAD mid-edit this exact way.
- Builder cards are accepted by `vitest` over pure logic in `apps/bazaar/lib/**` plus `tsc --noEmit`. Live flows are card [17](./cards/17.md) (`impl-verify`).
- `cd apps/bazaar && npx vitest run lib/<dir>` · `cd apps/bazaar && npx tsc --noEmit`.
- **Lint is `cd apps/bazaar && npx eslint <files>`** — flat config at `apps/bazaar/eslint.config.js`. Never `next lint --file`.
- 🔴 **`tsc --noEmit` carries one pre-existing error** — `lib/sponsor/import-roster.ts:21`, missing `@atlas/excel-import` types (phase-17 retro finding 5, still open). It is **not yours**. Every `pass:` means "no new errors beyond that one".
- 🔴 **Cards 01b and 01c are the two exceptions to that rule.** Between card 01 landing and card 01c finishing, `tsc` is expected to report **hundreds** of `Prisma.Decimal` errors. That is the designed sequence, not a regression. **No wave-۴ card is dispatched until card 01c has `tsc` back to the single pre-existing error** — and the manager checks that itself rather than taking it from a report.
- **Start the `nexus` container before any host `pnpm install`** — the repo `.npmrc` points at it and nothing auto-starts it after a reboot. `npx vitest` / `npx tsc` / `npx eslint` against the existing `node_modules` do not need it.
- **Prisma is v7.8.0**: `--config prisma.config.bazaar.ts`, never `--schema`. Canonical schema is `packages/core/database/prisma/bazaar/schema.prisma`; `apps/bazaar/prisma/schema.prisma` is the secondary copy and gets the identical edit (byte-identical today — keep them so, and verify with `diff` *before* committing, not after).

## Inventory — every money store in bazaar

### A. Schema money columns — **92 columns across 30 models**

Measured from `packages/core/database/prisma/bazaar/schema.prisma` (2469 lines pre-merge; re-count after the gate). All are `Int // تومان` today unless noted; **all 92 become `Decimal @db.Decimal(20,0) // ریال` in card [01](./cards/01.md)** (OQ-1 = د). Percent columns (`pricingMarkupPercent`, `discountPercent`, `companyPercent`, `managementSharePercent`, `capitalSharePercent`, `percent`, `ratePercent`, `annualRatePercent`), counts, quantities (`qty`, `stockQty`, `outputQty`, `packQty`, `shortageQty`), sequence numbers, years/months and `usefulLifeYears` are **not** money: they are not widened and not multiplied. The `card` column below is the card that owns the *display* of these amounts; **all 92 columns are migrated by card [02](./cards/02.md) alone.**

| model | money columns | n | display card |
|---|---|---|---|
| `Organization` | `pricingThreshold` `pricingStepBelow` `pricingStepAtOrAbove` `cashRoundingStep` | 4 | 04 · 15 |
| `Category` | `pricingThreshold?` `pricingStepBelow?` `pricingStepAtOrAbove?` | 3 | 15 |
| `PriceCampaign` | `roundStep` `charmDelta` | 2 | 06 |
| `Product` | `price?` `purchasePrice?` `currentUnitCost?` | 3 | 06 |
| `ImportBatchItem` | `unitPrice` `amount` `discountAmount` `netAmount` | 4 | 06 · 14 |
| `Invoice` | `subtotal` `discount` `total` `sponsorAmount` `customerAmount` `discountAmount` `eligibleAmount` | 7 | 05 |
| `InvoiceItem` | `unitPrice` `lineTotal` `discountAmount` `purchaseUnitCost` | 4 | 05 |
| `SponsorAgreement` · `SponsorBeneficiary` | `ceilingPerPerson` · `usedCeiling` | 2 | 08 |
| `SalesReturn` | `refundCustomer` `refundSponsor` `reversedDiscount` `eligibleAmount` `totalAmount` | 5 | 08 |
| `SalesReturnItem` | `unitPrice` `lineTotal` `discountAmount` `purchaseUnitCost` | 4 | 08 |
| `Shift` | `openingCash` `countedCash?` `expectedCash?` `difference?` | 4 | 08 |
| `Payment` | `amount` | 1 | 05 |
| `StockMove` | `unitCost?` | 1 | 06 |
| `PurchaseInvoice` | `subtotal` `discount` `total` | 3 | 07 |
| `PurchaseInvoiceItem` | `unitPrice` `amount` `discountAmount` `netAmount` `allocatedExpense` `landedUnitCost` | 6 | 07 |
| `PaymentOut` | `amount` | 1 | 07 |
| `ExpenseDoc` · `ExpenseAllocation` | `amount` · `amount` | 2 | 07 |
| `ProductionOrder` · `ProductionInput` | `totalCost` `outputUnitCost` · `unitCost` `amount` | 4 | 08 |
| `CapitalMove` | `amount` | 1 | 08 |
| `AccountingPeriod` | `openingInventoryValue` `purchasesValue` `closingInventoryValue` `cogs` `revenue` `grossProfit` `periodExpenses` `netProfit` `operatingProfit` `nonOperatingIncome` `nonOperatingExpense` `depreciationExpense` `wastageExpense` | 13 | 08 · 09 |
| `ProfitDistribution` | `weightedCapital` `managementAmount` `capitalAmount` `total` `lossRecoveryAmount` | 5 | 08 |
| `InventoryValuationSnapshot` · `InventoryValuationLine` | `totalValue` · `unitCost?` `value` | 3 | 08 |
| `FixedAsset` | `cost` `salvageValue` `priorAccumulatedDepreciation` | 3 | 10 |
| `DepreciationRun` · `DepreciationEntry` | `totalAmount` · `amount` `openingBookValue` `closingBookValue` | 4 | 10 |
| `AssetDisposal` | `proceeds` `bookValueAtDisposal` `result` | 3 | 10 |
| **total** | | **92** | |

🔴 **Excluded on purpose — already rial, never ×۱۰, and they stay `BigInt`** (`PACK` §«۲»): `JournalEntry.totalDebit` `JournalEntry.totalCredit` `JournalLine.debit` `JournalLine.credit`. Also excluded: `JournalLine.exchangeRate` (`Decimal(20,6)`) and `JournalLine.foreignAmount` (`Decimal(20,4)`) — foreign currency, `ت۲۱`. Those two are already `Decimal` and 🔴 **card 01b's extension must not map them to `number`**: they are genuinely fractional and `number` would quietly truncate a rate.

### B. Money outside a column

| store | where | decision | owner card |
|---|---|---|---|
| `PeriodReopenBackup.payload` `Json` + `payloadSha256` | schema `:1756`; written by `lib/periods/reopen-period.ts:376-397` from a canonicalized snapshot of periods + capital moves + valuation snapshots | **OQ-3 = الف: not touched.** The payload stays in toman, the hash stays valid, no new column, no `updatedAt`. Card 02 names it in the exclusion list and writes one comment recording that any backup taken before this migration is in toman | 02 |
| `Payment.rawResponse` `Json` | schema `:979` — raw card-reader device response, in *device* units | not touched, not migrated. After OQ-11 = ب the device unit is always rial | 13 |
| `ReportDefinition.parameters` / `columns` / `grouping` / `sort` `Json` | schema `:2372-2375`; accounting report engine. The `unit` label flows through `packages/core/export` (`src/types.ts:25-29`) and is already `ریال` via `RIAL_UNIT_LABEL` (`lib/accounting/report/runner.ts:216`) | **OQ-13 = الف: the accounting module is outside the setting.** Nothing changes, in this pack or later | — |
| **Seeds carry no money** | verified: `seed.ts`, `seed-prod.js`, `seed-dev-users.ts`, `add-tenant.ts` → **0** hits for price/amount/total/cost | — | — |
| `scripts/phase17-verify-fixture.ts` (1078 L) · `phase19-verify-fixture.ts` (1440 L) · `phase21-verify-fixture.ts` (1379 L) | money literals **and** asserted expectations. Each refuses to run against any DB but its own (`phase19-verify-fixture.ts:80,95`) | ×۱۰ on both sides, together | 16 |
| `scripts/restore-aaween-avin-base-prices.ts` | 33 hard-coded base prices for the real tenant `aaween`. **Never run — awaiting Saeed's decision** (file header, `🔴 اجرا نشده`) | ×۱۰ the figures; it stays un-run | 16 |
| `scripts/backfill-sale-item-cost.ts` | one-off cost backfill; reads `apps/bazaar/lib`'s `valueStockAt`. Never run from this station | unit comments only | 16 |
| `apps/bazaar/lib/sample-data/index.ts` | the figures behind the 8 phase-24 demo shells, plus `sampleJournalEntries`/`journalEntryTotals` | **OQ-12 = الف:** demo figures ×۱۰ + ریال label. 🔴 The journal samples are **ledger** samples, already rial, and do **not** move | 11 |
| `apps/bazaar/app/(protected)/customers/demo-data.ts` | CRM demo money | **OQ-12 = الف** applies here too: ×۱۰ + ریال | 09 |

### C. Where money is formatted or parsed today — the choke points

| # | function / site | reach (measured) | file | this phase |
|---|---|---|---|---|
| **1** | `formatToman(value)` → `` `${v.toLocaleString('en-US')} تومان` `` | **307 call sites / 75 files** | `app/(protected)/products/lib/format.ts:1` | re-homed by 03 |
| **2** | `parseTomanInput(raw)` → digits-only `Number` | **14 call sites / 11 files** | same file, `:7` | re-homed by 03 |
| 3 | `formatTomanFa(amount)` — a *private duplicate* of (1) with Persian digits, inside a stored precondition **message** | 1 site (`:200`) | `lib/periods/reopen-preconditions.ts:147` | deleted by 12 |
| 4 | `formatRial(amount: string)` → `BigInt(...).toLocaleString('fa-IR')` + `RIAL_UNIT_LABEL` — **already correct**, the model to follow | 7 files | `lib/accounting/format.ts:7,15` | untouched (OQ-13) |
| 5 | `formatRial(amount: bigint)` — a second private duplicate, in a balance error message | 1 site (`:68`) | `lib/accounting/journal/balance.ts:36` | deleted by 12 |
| 6 | raw inline `` `${n.toLocaleString(...)} تومان` `` in **API error messages** | 7 sites / 4 routes | `api/purchase-invoices/[id]/route.ts:171,270` · `api/invoices/[id]/payments/route.ts:95` · `api/payments-out/route.ts:284,291` · `api/payments-out/[id]/route.ts:219,226` | rewritten by 12 |
| 7 | `toDeviceAmount` / `fromDeviceAmount` — toman ⇄ card-terminal unit, `×10` / `÷10` | 2 fn, driver-wide | `lib/payment/card-reader/types.ts:62-78` | **both deleted** (OQ-11 = ب), card 13 |
| 8 | `RIAL_TO_TOMAN = 10`, `toToman()` — supplier PDF invoice rial→toman, once at parse | 1 site (`:168`) | `lib/pdf-invoice/parse-invoice.ts:44,167` | **inverts**, card 14 |
| 9 | `roundCash(amount, step)` | 1 fn | `lib/store-settings.ts:211` | works untouched; comment + default move (04/15) |
| 10 | `roundSellPrice` / `computeSellPrice` — threshold + two steps, all money | 2 fn | `lib/pricing/compute-sell-price.ts:63,76` | works untouched; defaults ×۱۰ (15) |
| 11 | `splitProportional` / `landedUnitCost` — "remainder in whole toman" | 2 fn | `lib/money/allocate.ts:23,59` | works untouched; comments (15) |
| **12** | `serializeEntryAmounts` / `serializeLineAmounts` — the app's **only** existing `BigInt`/`Decimal` → `string` boundary | 2 fn | `app/api/journal-entries/shared.ts:33,44` | **read, not edited** — copy source for 01b |

### D. Why `Decimal(20,0)` costs three cards instead of one

**OQ-1 = د** buys an unlimited ceiling and pays for it at the Prisma boundary. Measured 1405/08/10:

| what | measurement | consequence if nothing is done |
|---|---|---|
| Prisma 7.8.0 read type for a `Decimal` column | `Decimal \| null` in the generated client (`index.d.ts:81222`) | no `+`, no `Math.round`, no plain-value crossing into a client component |
| `@prisma/adapter-pg` mapping | Postgres `numeric` (oid 1700) → `ColumnTypeEnum.Numeric` → `Prisma.Decimal` (`adapter-pg/dist/index.js:138,228`) | the same for `$queryRaw` rows — where **TypeScript cannot catch it**, because those row types are hand-written |
| API route files naming a money field | **73 of 119** (60 of them return one in a response) | every one needs a `.toString()`/`.toNumber()` boundary and every consumer's type changes |
| `Prisma.TransactionClient` annotations | **31 non-test files** | `$extends` changes the client type, so each must take the extended `Tx` |
| `: PrismaClient` parameter annotations | 3 files — `lib/db.ts`, `lib/periods/close-period.ts:123`, `lib/periods/reopen-period.ts:35` | same |
| money `_sum` aggregates | **19 non-test source files** (13 sites in `lib/periods/collect-period-inputs.ts` alone) | a `result` extension does **not** cover `aggregate`/`groupBy`; these keep returning `Decimal` |
| money `$queryRaw` row types | **2 sites**, both selecting `PurchaseInvoice."total"` and declaring it `number`: `api/payments-out/route.ts:156`, `api/payments-out/[id]/route.ts:108` | 🔴 the declared type becomes a lie at runtime and `tsc` stays silent — the single most dangerous spot in this pack, because it decides whether a supplier payment exceeds an invoice |

The design that keeps all of this to three cards: **card [01](./cards/01.md)** changes the columns · **card [01b](./cards/01b.md)** restores `number` at the read boundary with one `$extends` result extension plus a `toRial()` helper for what it cannot reach · **card [01c](./cards/01c.md)** applies that helper to the 19 aggregate files and the 2 raw rows and re-points the 34 client-type annotations. After 01c, **cards 02–18 see exactly the `number` contract the app has today**: no sweep card, no API route, no arithmetic lib and none of the 307 display sites changes because of `Decimal`.

🔴 **Known and accepted ceiling.** Reading a `numeric(20,0)` back as a JS `number` is exact only to `Number.MAX_SAFE_INTEGER` = 9,007,199,254,740,991 ریال (≈ ۹۰۰ هزار میلیارد تومان). Card 01b's helper **throws** above that instead of silently losing precision, so the failure would be loud and dated. Accepting that is the architect's call, not a ۰۴ question — it is many millions of times the largest amount in the three installs today, and the alternative (string/`Decimal` arithmetic throughout) is a larger phase than this one.

## The sweep contract — cards 05 · 06 · 07 · 08 · 09 · 10 · 11 only

Written once here because all seven do the same thing to different route trees. A sweep card's own file lists **only** its paths, its file count, and what is unusual about it.

1. **Survey first, with the real command.** `grep -rn "formatToman\|parseTomanInput\|تومان" <your paths>`. The pack's per-card file counts come from that exact grep **before** the phase-19 merge; if your count differs, card 25 or a sibling moved something — say so in the report before you edit.
2. **Client components use the hook.** `const { formatMoney: fmt, parseMoneyInput, unitLabel } = useMoney()` from `@/hooks/use-money`, then `formatToman(x)` → `fmt(x)`. The hook is already bound to the screen surface.
3. 🔴 **A `ColumnDef[]` is where this stops being mechanical.** A column array built at module scope cannot call a hook. Three outcomes, and you pick per site — you do not pick one and apply it everywhere: move the array into a `useMemo` inside the component (preferred — `products/components/product-list.tsx` already builds its columns inside the component and is the in-file precedent); or pass `fmt` into a factory `makeColumns(fmt)`; or, for a leaf cell renderer, let the cell component call the hook itself. **Report which sites got which.**
4. **Non-client files take the explicit form.** `formatMoney(x, resolveMoneyDisplay(settings, surface))`. There are exactly **three** such callers app-wide — `invoices/[id]/receipt/receipt-content.tsx` (card 05), `reports/financial-statements/page.tsx` and `customers/components/balance-badge.tsx` (both card 09) — and each already receives `StoreSettings` or sits one prop from something that does.
5. **Print surfaces ask for `'PRINT'`, not the default** — `useMoney('PRINT')` / `resolveMoneyDisplay(settings, 'PRINT')`. 🔴 **OQ-5 = الف closes the list at two, and both are card 05's:** the sales receipt `invoices/[id]/receipt/**` and the shelf-label sheet `barcode-assign/print/**`. **Every other surface in every other card is `'SCREEN'`** — including `reports/financial-statements/page.tsx` (card 09) and `shifts/components/shift-report.tsx` (card 08), both of which are printable and both of which are nonetheless screen. Do not infer a print surface from the word "print" in a path; the list is closed and asking for `'PRINT'` anywhere else is a bug.
6. **Hard-coded «تومان» in JSX, labels, placeholders, `aria-label`s, toasts, empty states and chart axis/tooltip labels becomes «ریال»** — or better, `unitLabel` from the hook where the string is assembled in code rather than written in markup. A literal «ریال» inside a sweep file is a bug the moment someone turns the setting on.
7. **`// تومان` unit comments in files you own become `// ریال`.** Nobody else will do it, and a stale unit comment is how the next session re-introduces a ×۱۰.
8. **Numbers themselves are not touched.** No `* 10`, no `/ 10`, no changed arithmetic, no changed API payload. Card 02 owns the data; you own the rendering. A sweep diff that contains a digit other than in a label is wrong. **Two exceptions, each named in its own card:** card 11's demo figures and card 09's `customers/demo-data.ts` (OQ-12 = الف).
9. **Keep every other byte of each file identical** — no reflow, no import reordering beyond the one you add, no quote-style change. Eight of these land in parallel and a formatting pass makes the audit unreadable.
10. **Tests that assert the old Persian string**: update the expected string only, never the expected number.
11. **You will not see a `Prisma.Decimal`.** Card 01c finished three waves before yours and the read boundary hands you `number`, exactly as today (`PACK` §«۱»). If a money value arrives as an object or a string, **stop and report** — that is a card-01b/01c defect, not something to patch with a local `Number()`.
12. **Acceptance, identical for all seven** (substitute your paths):
    ```bash
    grep -rn "formatToman\|parseTomanInput\|تومان" <your paths>   # → 0, or only comments you justify
    cd apps/bazaar && npx tsc --noEmit
    cd apps/bazaar && npx eslint <your changed files>
    ```
    `pass:` the grep returns zero hits (paste the before/after counts) · `tsc` shows no new errors beyond `lib/sponsor/import-roster.ts:21` · eslint clean · `npx vitest run lib` still green. **No browser test** — standing rule, one integrated browser pass at pack end (card 17).
13. **Commit message:** `feat(bazaar): ریال در <حوزه> — کارت <NN>`

## ~~پرسش‌های باز~~ — هر پانزده مورد پاسخ گرفت، ۱۴۰۵/۰۸/۱۰

~~🔴 هیچ گزینه‌ای زیر علامت‌خورده، پیشنهادشده یا تلویحی نیست. کارتی که `BLOCKED-ON OQ-n` خورده dispatch نمی‌شود تا ۰۴ انتخاب کند.~~
**۰۴ هر پانزده مورد را روی ۱۴۰۵/۰۸/۱۰ بست (با `AskUserQuestion`)، و همان روز یک پیام تکمیلی دربارهٔ جای تنظیم فرستاد.** جدول زیر فقط برای ردگیری تصمیم می‌ماند؛ **متن گزینه‌های ردشده عمداً پاک شده** تا هیچ کارتی دوباره از آن تغذیه نکند. **هیچ کارتی `BLOCKED-ON OQ-n` ندارد.**

| # | پرسش | **پاسخ ۰۴** | اثرش روی پک |
|---|---|---|---|
| ~~OQ-1~~ | عرض ستون پس از ×۱۰ | **د) `Decimal(20,0)` روی همهٔ ۹۲ ستون** | کارت ۰۱ بازنویسی شد؛ **دو کارت تازه** ۰۱b (مرز خواندن) و ۰۱c (پاکسازی تایپ) — بند D |
| ~~OQ-2~~ | دورهٔ **بسته** هم ×۱۰ شود؟ | **الف) بله، همه بی‌استثنا** | کارت ۰۲ هیچ `WHERE` روی وضعیت دوره ندارد؛ ستون `unit` ساخته نمی‌شود؛ هیچ وضعیت تازه‌ای روی `AccountingPeriod` نمی‌آید |
| ~~OQ-3~~ | `PeriodReopenBackup.payload` | **الف) دست نخورد — تومان می‌ماند، هش معتبر** | کارت ۰۱ هیچ ستونی به این جدول اضافه نمی‌کند؛ کارت ۰۲ آن را در لیست استثنا می‌نویسد |
| ~~OQ-4~~ | پله‌های گرد کردن | **الف) همه ×۱۰ — ستون‌ها و پیش‌فرض‌های کد** | کارت ۰۲ ستون‌ها؛ کارت ۱۵ `DEFAULT_SELL_PRICING_SETTINGS` (۱۰۰٬۰۰۰→۱٬۰۰۰٬۰۰۰ · ۵٬۰۰۰→۵۰٬۰۰۰ · ۱۰٬۰۰۰→۱۰۰٬۰۰۰) و تست‌هایش |
| ~~OQ-5~~ | «فقط فاکتور و پرینت» = چه سطح‌هایی | **الف) فیش فروش + برگهٔ چاپ لیبل، همین دو** | بند ۵ قرارداد جاروب: فهرست **بسته** است؛ فقط کارت ۰۵ سطح `'PRINT'` دارد |
| ~~OQ-6~~ | مبلغ بخش‌ناپذیر بر ۱۰ در حالت تومان | **ریال÷۱۰ با حداکثر یک رقم اعشار** — عین پاسخ «گرد به نزدیک‌ترین تومان ولی فقط با یک رقم اعشار»، و برداشت تأییدشده («درست است») | §«۵» بالا: نمایش **بی‌اتلاف** است؛ چهار هشدار «جمع نمی‌خواند» از کارت‌های ۰۷/۰۸/۰۹/۱۰ حذف شد |
| ~~OQ-7~~ | per-org یا per-user | **الف) per-organization** | دو ستون روی `Organization`، عیناً الگوی `showCostCenterAsSubsidiary` |
| ~~OQ-8~~ | پیش‌فرض سه نصب موجود | **داده ریال؛ سه نصب موجود = «نمایش تومان، دامنهٔ فقط فاکتور/چاپ» (در migration نشانده شود)؛ سازمان تازه = ریال** | کارت ۰۱ `@default(false)`؛ کارت ۰۲ یک `UPDATE` بی‌`WHERE` روی `Organization`. → **NQ-1** |
| ~~OQ-9~~ | ورودی در حالت تومان | **ب) ورودی تومان + معادل ریالی زیر فیلد** | کارت ۰۳ تابع متن کمکی می‌دهد؛ ۱۴ فیلد ورودی در کارت‌های ۰۶/۰۷/۱۰ آن را می‌گیرند. → **NQ-3** |
| ~~OQ-10~~ | واحد فایل فاکتور فروشنده در import | **ج) پیش‌فرض رادیو از تنظیم نمایش بیاید** | کارت ۰۶ رادیو را به تنظیم وصل می‌کند؛ کارت ۱۴ تبدیل را معکوس می‌کند. 🔴 تنها استثنای §«۴». → **NQ-2** |
| ~~OQ-11~~ | کارتخوان | **ب) همیشه ریال به دستگاه؛ `amountUnit` حذف** | کارت ۱۳: حذف `toDeviceAmount`/`fromDeviceAmount`، حذف ستون `CardReaderTerminal.amountUnit` و enum `MoneyUnit`، `amountToman`→`amountRial`. → **NQ-4** |
| ~~OQ-12~~ | هشت صفحهٔ دموی فاز ۲۴ | **الف) اعداد نمونه ×۱۰ + برچسب ریال** | کارت ۱۱ (و `customers/demo-data.ts` در کارت ۰۹) |
| ~~OQ-13~~ | ماژول حسابداری که از قبل ریال است | **الف) بیرون از دامنهٔ تنظیم — همیشه ریال** | `lib/accounting/**`، `accounting/journal-entries/**`، `components/reports/report-table.tsx` و `packages/core/export` دست‌نخورده |
| ~~OQ-14~~ | ضرب ×۱۰ در مرز `PostingRule` | **الف) حذف شود** | **کارت تازهٔ ۱۸** — کارِ حمل‌شده از ردیف ۲۴ `ROADMAP.md` و `STEP-2-PACK.md:572` پاک می‌شود. سنجیده: `PostingRule` **هنوز هیچ کدی ندارد** (`grep -rn "PostingRule" apps/bazaar` → فقط سه کامنت و `postingRuleKey: null`)، پس این کارت سند است نه کد |
| ~~OQ-15~~ | اجرای migration روی production | **ج) دستی + گزارش dry-run اجباری پیش از `APPLY=1`** | کارت ۰۲ همین حالا گزارش را می‌سازد؛ اجرا روی نصب واقعی **کارت نیست** |

**پیام تکمیلی ۰۴، همان روز:** «در تنظیمات اولیه نرم افزار بتوانیم انتخاب کنیم که نمایش فاکتور و چاپ فاکتور را به ریال ببینیم یا تومان ولی محاسبات و ثبت کلا به ریال باشد.» ⇒ انتخاب باید در **تنظیمات اولیهٔ نرم‌افزار** در دسترس باشد. سنجیده ۱۴۰۵/۰۸/۱۰: **بازار هیچ ویزارد راه‌اندازی/اولین-اجرا ندارد** (`find apps/bazaar/app -type d | grep -iE "setup|onboard|wizard"` → صفر؛ `grep -rln "تنظیمات اولیه\|onboarding\|firstRun"` → صفر)، پس «تنظیمات اولیه» همان صفحهٔ `/settings` است و کارت ۰۴ آن را پوشش می‌دهد. چون مقدار روی `Organization` می‌نشیند، اگر روزی ویزاردی ساخته شد فقط یک کنترل لازم دارد، نه یک ستون.

## پرسش‌های تازه که از تلاقی پاسخ‌ها درآمدند — NQ، ۱۴۰۵/۰۸/۱۰

🔴 **این چهار مورد از دل خود پاسخ‌ها درآمد، نه از جدول قدیم. هیچ‌کدام پیش‌فرض ندارد و هیچ‌کدام تصمیم معمار نیست.**
**چطور با آن‌ها کار می‌شود:** هر کارت درگیر، رفتار **پاسخ‌دادهٔ ۰۴** را پیاده می‌کند — یعنی معطل نمی‌ماند — و همان یک خط را طوری می‌نویسد که با پاسخ تازه یک‌خطی عوض شود (یک `const` یا یک شرط، نه یک ساختار). کارت **هیچ گزینه‌ای را خودش انتخاب نمی‌کند**: اگر به آن خط رسید و NQ باز بود، همان‌جا می‌نویسد «NQ-n باز است، الف را پیاده کردم» و در گزارش اسمش را می‌برد.

| # | پرسش | گزینه‌ها | کارت درگیر |
|---|---|---|---|
| **NQ-1** | **OQ-8 با OQ-5 جمع نمی‌شود.** سه نصب موجود «نمایش تومان، دامنهٔ فقط فاکتور/چاپ» می‌گیرند، و OQ-5 = الف آن دامنه را فقط **فیش فروش + برگهٔ لیبل** تعریف کرده. یعنی صبح بعد از مهاجرت، آوین (زنده) **همهٔ صفحه‌هایش** را ریال و ده‌برابر می‌بیند و تنها جایی که مثل دیروز تومان می‌ماند فیش فروش است. ۰۴ دو بار «فاکتور و چاپ» گفته، پس ممکن است همین مراد بوده باشد — ولی «تا بتوانند مثل قدیم تومان مشاهده کنند» با این ترکیب برآورده نمی‌شود | الف) همان پاسخ تأیید شود — صفحه‌ها ریال، فیش و لیبل تومان · ب) سه نصب موجود دامنهٔ «کل نرم‌افزار» بگیرند تا هیچ‌چیز به چشم کاربر عوض نشود و خودشان وقتی خواستند عوض کنند · ج) آوین (زنده) «کل نرم‌افزار»، دو نصب نمونه «فاکتور/چاپ» | **02** (مقدارِ `UPDATE`) · 17 ردیف ۴ |
| **NQ-2** | **OQ-10 با OQ-8 جمع نمی‌شود.** پیش‌فرض رادیوی «واحد پول فاکتور» از تنظیم نمایش می‌آید، و تنظیم سه نصب موجود «تومان» است ⇒ رادیو برای هر سه **تومان** پیش‌فرض می‌شود، در حالی که `parse-invoice.ts:42` می‌گوید «بیشتر فاکتورهای فروشنده **ریال** است» و امروز پیش‌فرض ستون `ImportBatch.currency` هم `RIAL` است. اگر کاربر رادیو را نبیند، هر فاکتور ورودی ۱۰ برابر ذخیره می‌شود — همان تلهٔ ۱۰ برابری که `types.ts:62` می‌گوید یک بار در این پروژه رخ داده | الف) همان پاسخ بماند — پیش‌فرض از تنظیم، یعنی تومان برای سه نصب · ب) پیش‌فرض از تنظیم **فقط وقتی دامنه «کل نرم‌افزار» است**، وگرنه ریال · ج) پیش‌فرض رادیو همیشه ریال بماند و تنظیم نمایش به این مسیر وصل نشود | **06** (سیم‌کشی پیش‌فرض) · 14 |
| **NQ-3** | **OQ-9 دربارهٔ اعشار ورودی ساکت است.** نمایش تومان تا یک رقم اعشار است (OQ-6)، پس «۱٬۲۳۴٫۵ تومان» روی صفحه دیده می‌شود. آیا کاربر هم می‌تواند **۱٬۲۳۴٫۵** تایپ کند (= ۱۲٬۳۴۵ ریال)؟ امروز `parseTomanInput` فقط رقم نگه می‌دارد و نقطه/ممیز را می‌اندازد، یعنی بی‌تغییر، «۱۲۳۴٫۵» به ۱۲٬۳۴۵ **تومان** تبدیل می‌شود — یک خطای صد‌برابری | الف) بله، یک رقم اعشار پذیرفته شود — ورودی هم بی‌اتلاف می‌شود · ب) فقط تومان صحیح؛ تا وقتی نمایش تومان روشن است مبلغی که بر ۱۰ بخش‌پذیر نیست قابل **وارد کردن** نیست (نمایشش درست است، تایپش نه) · ج) اعشار پذیرفته شود ولی به نزدیک‌ترین ریال گرد شود | **03** (`parseMoneyInput`) · 06 · 07 · 10 |
| **NQ-4** | **حذف `CardReaderTerminal.amountUnit` پشتیبانی دستگاه تومانی را برمی‌دارد.** ستون `@default(RIAL)` است، ولی آوین زنده است و ممکن است ترمینالی با `TOMAN` ثبت شده باشد. از این ایستگاه قابل بررسی نیست (دیتابیس production در دسترس نیست) و `DROP COLUMN` برگشت‌ناپذیر است | الف) همین حالا ستون و enum `MoneyUnit` حذف شوند · ب) ستون بماند و نادیده گرفته شود (deprecated + یک هشدار در لاگ وقتی `TOMAN` است) · ج) حذف فقط بعد از این‌که PMO با یک کوئری تأیید کند هیچ ترمینال `TOMAN` در سه نصب نیست | **13** (migration حذف ستون) |

> **پاسخ‌های ۰۴، ۱۴۰۵/۰۸/۱۰ (BZR-M28، با AskUserQuestion):**
- NQ-1 = **الف** — صفحه‌ها ریال، فیش فروش و برگهٔ لیبل تومان (همان پاسخ OQ-5/OQ-8 تأیید شد).
- NQ-2 = **ج، با این عین پاسخ:** «تنظیم پیش فرض ریال باشد برای این سه مورد دستی به تومان تنظیم خواهیم کرد» ⇒ پیش‌فرض رادیوی واحد فاکتور ورودی **همیشه ریال**؛ مهاجرت برای سه نصب موجود چیزی را تومان نمی‌کند — ۰۴ خودش دستی تنظیم می‌کند. (کارت 02 و 06 و 14 مطابق این خوانده شوند.)
- NQ-3 = **الف** — یک رقم اعشار تومان پذیرفته شود (۱۲۳۴٫۵ تومان = ۱۲٬۳۴۵ ریال، بی‌اتلاف) — کارت 03 `parseMoneyInput`.
- NQ-4 = **ج** — حذف ستون `CardReaderTerminal.amountUnit` و enum `MoneyUnit` فقط پس از این‌که PMO با یک کوئری روی سه نصب تأیید کند هیچ ترمینال `TOMAN` نیست. ⇒ کارت 13 بخش `DROP` را **جدا** نگه دارد (مایگریشن جدا) و تا تأیید PMO اجرا/ادغام نشود.

## Ownership table — the only place card status lives

**Every card is blocked on the gate above (phase-19 branch merged, cards 24c + 25 landed) in addition to the `blocked on` column.**

| card | owned paths (exclusive, file-level) | agent | wave | blocked on | status | commit |
|---|---|---|---|---|---|---|
| [01](./cards/01.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `apps/bazaar/prisma/schema.prisma` · `.../bazaar/migrations/20261101000000_rial_widen_money_columns/**` | `impl-build` | ۱ | — | ✅ `764e74ee` | BZR-M28 audit clean; 92 cols + `displayTomanInsteadOfRial`/`tomanDisplayScope`; migration `20261101000000_rial_widen_money_columns` on `bazaar_rial_verify`; report `verify-results/card01.md` |
| [18](./cards/18.md) | `docs/bazaar/ROADMAP.md` (row ۲۴ only) · `docs/bazaar/tasks/phase-24/STEP-2-PACK.md` (the carried-work row at `:572` only) | `impl-chore` | ۱ | — | ✅ `c4f5363f` | 2 rows, in scope |
| [01b](./cards/01b.md) | `apps/bazaar/lib/db.ts` · `apps/bazaar/lib/money/decimal.ts` + `decimal.test.ts` | `impl-build` | ۲ | 01 | ✅ `8934e25f` · report `2a18e0db` | BZR-M28 audit clean; 92 fields in `$extends`; spike on `Payment.amount` first; lib/money 22/22; tsc 155→146 locations, rest = 01c's measured set |
| [01c](./cards/01c.md) | **the `tsc` fallout, app-wide** — the 31 `Prisma.TransactionClient` annotations · `lib/periods/close-period.ts` + `reopen-period.ts` client params · the 19 money `_sum` files · the 2 money `$queryRaw` row types. 🔴 **solo wave — nothing runs beside it** | `impl-build` | ۳ | 01b | ✅ `72a4536e` `730606bc` · report `68e8f7f5` | BZR-M28: card-audit clean (62 files). tsc 8 = `import-roster.ts:21` + 7 in `app/api/journal-entries/**` (`shared.ts` `type Tx = Prisma.TransactionClient` needs the same fix — → card 01d); lib vitest 570/570; fixed 01b's `Tx` denylist (`$transaction`), exported `applyMoneyExtension` for 13 test files |
| [01d](./cards/01d.md) | `apps/bazaar/app/api/journal-entries/**` (types only) | `impl-feature` | ۳b | 01c | ✅ `177934dc` · 1 line, tsc now only `import-roster.ts:21` | added by BZR-M28: last 7 tsc errors after 01c |
| [02](./cards/02.md) | `.../bazaar/migrations/20261101000100_rial_convert_amounts/**` · `packages/core/database/prisma/bazaar/scripts/rial-migration-report.ts` · `packages/core/database/package.json` (one script line) | `impl-build` | ۴ | 01 · 01c · **NQ-1** (one `UPDATE` value) | ✅ `b282c878` · report `6ebce022` | BZR-M28 audit clean; `20261101000100_rial_convert_amounts`, 92 `* 10`; ledger + `PeriodReopenBackup` untouched (proved on own copy `bazaar_rial_c02`, dropped); Organization → toman display, scope `INVOICE_AND_PRINT` (NQ-1 = الف); `db:rial-report:bazaar` guards drift ≠ 92 |
| [04](./cards/04.md) | `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/api/settings/route.ts` · `apps/bazaar/app/(protected)/settings/page.tsx` · `.../settings/hooks/**` · `.../settings/components/**` **except `card-reader-terminals.tsx`** (card 13) · `apps/bazaar/providers/store-settings-provider.tsx` | `impl-feature` | ۴ | 01 · 01c | ✅ `0404ef40` · report `49500069` | /settings card «واحد نمایش مبلغ» (switch + scope radios); no setup wizard exists in bazaar. ⚠️ `0404ef40` also carries card 14's two files (concurrent staging) |
| [14](./cards/14.md) | `apps/bazaar/lib/pdf-invoice/parse-invoice.ts` + its test · `apps/bazaar/app/api/import/pdf/parse/route.ts` | `impl-build` | ۴ | 01c | ✅ in `0404ef40` · report `58425819` | NQ-2: default always RIAL; route.ts needed no edit; tests RIAL 12345→12345, TOMAN 1235→12350. Worker ran `git restore --staged` on 4 card-04 paths (index only, nothing lost) — rule breach logged. Leftover: schema.prisma:620 comment line (in report) → fold into a later chore |
| [15](./cards/15.md) | `apps/bazaar/lib/pricing/**` · `apps/bazaar/lib/money/allocate.ts` + `.test.ts` · `apps/bazaar/lib/costing/**` · `apps/bazaar/lib/settlement/**` · `apps/bazaar/lib/reports/**` · `apps/bazaar/lib/production/**` · `apps/bazaar/lib/capital/**` · `apps/bazaar/lib/assets/**` · `apps/bazaar/lib/inventory/**` | `impl-build` | ۴ | 01c | ✅ `88ca4ec5` `9ec11aec` · report `9e2090bd` | BZR-M29: card-audit clean on both commits; scoped vitest green in all 9 dirs; tsc only `import-roster.ts:21` |
| [03](./cards/03.md) | `apps/bazaar/lib/money/display.ts` + `display.test.ts` · `apps/bazaar/hooks/use-money.ts` · `apps/bazaar/app/(protected)/products/lib/format.ts` | `impl-build` | ۵ | 04 · **NQ-3** (one branch of `parseMoneyInput`) | ✅ `cd68cef3` · report `4afca94a` | BZR-M29: card-audit clean; lib/money vitest 42; NQ-3 = الف (integer ×10). Legacy `formatToman`/`parseTomanInput` wrappers are rial-bound per card §36 → the ~307 unmigrated call sites now show fa-IR + «ریال» and ignore the toman setting until wave ۶ moves them to `useMoney` |
| [13](./cards/13.md) | `apps/bazaar/lib/payment/card-reader/**` · `apps/bazaar/app/api/invoices/[id]/card-payment/route.ts` · `apps/bazaar/app/api/card-reader-terminals/**` · `apps/bazaar/app/(protected)/pos/hooks/use-card-payment.ts` · `apps/bazaar/app/(protected)/settings/components/card-reader-terminals.tsx` · `CardReaderTerminal` + `enum MoneyUnit` in **both** schemas · `.../migrations/20261101000200_drop_card_reader_amount_unit/**` | `impl-build` | ۵ | 01 · 04 · **NQ-4** (⏸ DROP منتظر تأیید PMO) | ✅ code `c5c39865` · ⏸ DROP | BZR-M29: card-audit clean; rial passes straight to the device (toDevice/fromDeviceAmount deleted, currency `RIAL`); API/UI no longer read `amountUnit`; lib/payment vitest 11/11. Schema + migrations untouched (NQ-4 = ج); DROP SQL parked in `verify-results/card13.md` until PMO's three TOMAN counts |
| [16](./cards/16.md) | `packages/core/database/prisma/bazaar/scripts/phase17-verify-fixture.ts` · `phase19-verify-fixture.ts` · `phase21-verify-fixture.ts` · `restore-aaween-avin-base-prices.ts` · `backfill-sale-item-cost.ts` | `impl-build` | ۵ | 01 · 02 | ✅ `b3c7f964` · report `00990ebd` | BZR-M29: card-audit clean; finished BZR-M28's orphaned edits (reviewed, kept); restore-aaween 33 rows ×10; backfill needed no change; fixtures not executed |
| [05](./cards/05.md) | `apps/bazaar/app/(protected)/pos/**` **except `pos/hooks/use-card-payment.ts`** (card 13) · `apps/bazaar/app/(protected)/invoices/**` · `apps/bazaar/app/(protected)/barcode-assign/**` | `impl-metronic` | ۶ | 03 · 04 · 13 | ✅ `70797040` · report `c53f6554` | BZR-M29: card-audit clean; 57 hits → 6 comments; `'PRINT'` only on receipt + label sheet, both gated on `isSettingsLoading`; 3 raw-`parseInt` money inputs fixed (payment dialog, manual discount, draft resume); `step` 0.1 under toman. `lib/store-settings.ts` comment wrong (claims server-rendered) → card 19 |
| [06](./cards/06.md) | `apps/bazaar/app/(protected)/products/components/**` · `.../products/hypermarket-quick-add/**` · `.../inventory/**` · `.../import/**` · `.../price-campaigns/**` | `impl-feature` | ۶ | 03 · 04 · 14 · **NQ-2** (the radio default) | ✅ `d4a2885e` `9b1a0f0f` `dc367ea8` · report `5f7c1722` | BZR-M29: card-audit clean; 2 inputs on `moneyInputValue`; import radio first wired to display (card text = stale OQ-10), corrected to always `'RIAL'` per NQ-2 = ج |
| [07](./cards/07.md) | `apps/bazaar/app/(protected)/purchases/**` · `.../expenses/**` · `.../suppliers/**` · `.../settlement/**` · `apps/bazaar/components/expense-lines-editor.tsx` | `impl-feature` | ۶ | 03 · 04 | ✅ `7b6b9df2` `3240def5` · report `a2270283` | BZR-M29: card-audit clean; 6 inputs on `moneyInputValue` (local `Math.round` helper removed after audit — it lost 1 rial per edit); `PaymentsCard` `fmt` tsc error fixed; editor label → `unitLabel` |
| [08](./cards/08.md) | `apps/bazaar/app/(protected)/periods/**` · `.../stakeholders/**` · `.../sponsors/**` · `.../production/**` · `.../returns/**` · `.../shifts/**` | `impl-metronic` | ۶ | 03 · 04 | ✅ `089e13d0` `de3a7d9c` · report `003cc597` | BZR-M29: card-audit clean; 72 hits → 3 comments; 4 money inputs (card named 2): `agreement-form-sheet` had bare `Number()`, `capital-ledger-sheet` used `parseTomanInput`; return-list columns into `useMemo`; 9 doubled «تومان» literals dropped. Open: sponsor ceiling default `'5000000'` + spinner steps → asked ۰۴ |
| [09](./cards/09.md) | `apps/bazaar/app/(protected)/reports/**` · `.../dashboard/**` · `.../customers/**` · `apps/bazaar/components/reports/period-pl-breakdown.tsx` | `impl-metronic` | ۶ | 03 · 04 | ✅ `8a8cee93` · report `8b09cad2` | BZR-M29: card-audit clean; 46 hits → 1 comment; +`daily-trend-chart.tsx` tooltip (unit-less money, inside own path — accepted); demo `roundTo` steps ×10 with amounts; no money inputs |
| [10](./cards/10.md) | `apps/bazaar/app/(protected)/assets/**` | `impl-feature` | ۶ | 03 · 04 | ✅ `cef87382` `ca72e7f5` `80f8dd52` · report `4f380304` | BZR-M29: card-audit clean; 50 hits → 0; disposal `proceeds` input added after audit; 4 inputs on `moneyInputValue` (03b) |
| [11](./cards/11.md) | `apps/bazaar/app/(protected)/tax/**` · `.../treasury/**` · `.../payroll/**` · `.../accounting/cost-centers/**` · `apps/bazaar/lib/sample-data/index.ts` | `impl-chore` | ۶ | 03 | ✅ `8a6b3813` · report `b7bd6a15` | BZR-M29: card-audit clean; 24 `formatToman` → `formatMoney` rial in 8 demo shells, sample data ×10, journal samples untouched; eslint clean |
| [12](./cards/12.md) | `apps/bazaar/app/api/purchase-invoices/[id]/route.ts` · `apps/bazaar/app/api/invoices/[id]/payments/route.ts` · `apps/bazaar/app/api/payments-out/route.ts` · `apps/bazaar/app/api/payments-out/[id]/route.ts` · `apps/bazaar/lib/periods/reopen-preconditions.ts` + `.test.ts` · `apps/bazaar/lib/accounting/journal/balance.ts` + `.test.ts` | `impl-chore` | ۶ | 03 · 01c | ✅ `e98db549` `b3e5a93c` · report `86c60d76` | BZR-M29: card-audit clean; server messages via `resolveMoneyDisplay`+`formatMoney`; 2 private formatters deleted; vitest 21/21 |
| [03b](./cards/03b.md) | `apps/bazaar/lib/money/display.ts` + `display.test.ts` · `apps/bazaar/hooks/use-money.ts` | `impl-build` | ۶ | 03 | ✅ `7b97edb8` · report `689e663a` | added by BZR-M29; card-audit clean; vitest lib/money 58; ASCII, no grouping, exact round-trip; `parseMoneyInput` RIAL now keeps a leading `-`. `formatMoneyInputValue` / `moneyInputValue` — controlled inputs showed rial while parsing toman (×10 per keystroke) |
| [19](./cards/19.md) | `apps/bazaar/app/(protected)/sponsors/components/agreement-form-sheet.tsx` (default + step only) · `apps/bazaar/lib/store-settings.ts` (doc comment only) · both `schema.prisma` (comment lines only) · the two files named in `verify-results/card01.md` (prose comments only) | `impl-chore` | ۶b | 08 · 05 | ✅ `c05ce99e` `3be431cf` · report `a7bd1086` | added by BZR-M29: leftovers + ۰۴ answer on sponsor ceiling; card-audit clean; ceiling state now rial `50_000_000` via `moneyInputValue`, step = 1,000,000 rial in both units; 3 schema comments + store-settings comment |
| [17](./cards/17.md) | nothing — read-only verification, writes only `$CLAUDE_JOB_DIR/tmp/rial-verify.md` | `impl-verify` | ۷ | 01–18 | 🟡 rows ۱ ۳ ۴ ۵ PASS · ۲ FAIL (→ card 20, recheck pending) · ۶ not run — blocked: `:4108` found down 1405/08/13 | BZR-M29: results copied to `verify-results/card17.md`. Row ۴ = NQ-1 evidence (receipt + label تومان, product list ریال). Found: `.env.local` has no `NEXTAUTH_SECRET` → run with it on the command line (not rial scope) |
| [20](./cards/20.md) | see card | `impl-build` | ۷b | 17 row ۲ | ✅ `08d95712` | BZR-M30: card-audit clean (5 files); defaults 1,000,000/50,000/100,000 rial in schema `@default` + form; labels use `unitLabel`, inputs on `moneyInputValue`; migration `20261103000000_rial_pricing_rule_defaults` (SET DEFAULT only). 🔴 worker's `migrate deploy` also applied card 02's `20261101000100_rial_convert_amounts` to `bazaar_rial_verify` (already-rial data → ×10 again). ۰۴ 1405/08/13: data stays (test data); toman display set back to false on both orgs |

### The files more than one card comes near

Four files (or sets) are touched by two cards in **different waves**. The later card re-owns the file and never starts before the earlier one is committed — the same rule phase 19 used for `app/api/inventory/count/route.ts`.

| file(s) | first | then | why the split is safe |
|---|---|---|---|
| `packages/core/database/prisma/bazaar/schema.prisma` + `apps/bazaar/prisma/schema.prisma` | **01** (wave ۱) — the 92 money columns + the two `Organization` setting columns | **13** (wave ۵) — drops `CardReaderTerminal.amountUnit` and `enum MoneyUnit`, in its own migration | keeps card 01 unblocked by **NQ-4**, and keeps two cards from editing the schema inside one wave |
| `app/api/payments-out/route.ts` · `payments-out/[id]/route.ts` · `app/api/purchase-invoices/[id]/route.ts` | **01c** (wave ۳) — the `_sum` and `$queryRaw` **types** | **12** (wave ۶) — the Persian **message strings** | 01c touches expressions, 12 touches string literals; no line is touched twice |
| `lib/costing/**` · `lib/production/**` · `lib/inventory/**` | **01c** (wave ۳) — `_sum` call sites | **15** (wave ۴) — unit comments + step defaults | same split: expressions vs. comments and constants |
| `app/(protected)/settings/components/card-reader-terminals.tsx` | **13** (wave ۵) — owns the file outright, including its 3 «تومان» device strings | — | card **04** owns `settings/**` but is explicitly carved out of this one file, so the device-unit strings move with the code that makes them true |

### Waves

| wave | cards | why they can run together |
|---|---|---|
| ۱ | 01 · 18 | the schema vs. two documentation rows — not one shared byte |
| ۲ | 01b | needs 01's regenerated client, and nothing else in the app compiles until it lands |
| ۳ | **01c alone** | 🔴 its owned set is "wherever `tsc` points", which overlaps every tree in the app. A parallel card would collide on a file 01c has not reached yet |
| ۴ | 02 · 04 · 14 · 15 | data migration · settings plumbing · the import boundary · the pure-logic libs — four disjoint trees, all on the restored `number` contract |
| ۵ | 03 · 13 · 16 | display core (needs 04's `StoreSettings` fields) · card reader (its own schema edit + migration) · fixtures (needs 02) |
| ۶ | 05 · 06 · 07 · 08 · 09 · 10 · 11 · 12 | the seven display sweeps + the server-message card — disjoint route trees, all consuming card 03's pair |
| ۷ | 17 | live verification |

🔴 **Why 04 now precedes 03 — a change from pack v1.** `resolveMoneyDisplay(settings, surface)` reads two fields that exist on `StoreSettings` only after card 04 threads them through `lib/store-settings.ts`. In v1 card 03 sat in wave ۱ and card 04 in wave ۳, so card 03 could not have typechecked. Card 03 also declares its own narrow input interface (`MoneyDisplaySettings`) instead of importing the whole `StoreSettings`, so the coupling is two field names, not a module.

### Agent recommendation, one line each

| card | agent | why |
|---|---|---|
| 01 | `impl-build` | 92 column type changes across two schema copies plus DDL on populated tables; every later card inherits this type decision |
| **01b** | **`impl-build`** | 🔴 **the highest-leverage card in the pack, and the only one with a genuine unknown.** Whether a Prisma 7 `result` extension may *override* an existing scalar field's type is not settled from the docs, so the card opens with a one-field spike and **stops** if it fails. A wrong answer here is nineteen cards of rework |
| **01c** | **`impl-build`** | ~۵۲ edits across ~۴۵ files, each one guided by a `tsc` error — except the two that `tsc` cannot see (`api/payments-out/**`'s `$queryRaw`), which decide whether a supplier payment can exceed its invoice. Mechanical in shape, not in attention |
| 02 | `impl-build` | a destructive, irreversible data migration over 92 columns plus the seeded setting value — §«۲»; the most expensive thing in this pack to get wrong |
| 03 | `impl-build` | net-new core abstraction (unit-aware format/parse + hook + the rial-equivalent hint) that eight wave-۶ cards depend on; a wrong signature costs eight re-dispatches |
| 04 | `impl-feature` | a settings panel whose exact 7-file pattern already exists in-repo (`showCostCenterAsSubsidiary`) — following it faithfully, deciding nothing |
| **05 · 08 · 09** | **`impl-metronic`** | 🔴 **the phase-16 lesson, `PROMPTS.md` §۲.** These read as "swap one call for a hook, 30/18/18 times" and are not: a `ColumnDef[]` built outside the component body cannot call a hook while a `useMemo` factory can; the receipt and the label sheet must take the *print* scope while `shift-report` and `financial-statements` must not, though both are printed; and the receipt is a Metronic layout where a unit label changes a fixed column width. That is a pile of small judgements, not one decision — exactly the shape that burned 1168 messages on Sonnet and finished on Opus. POS (13 files, the live till), periods/returns/shifts (18 files, financial snapshots) and reports/dashboard (18 files, chart axes + KPI tiles) are the three worst |
| 06 · 07 · 10 | `impl-feature` | the same sweep, but over conventional list/detail/form screens — ≤12 files each, no chart and no print layout |
| 11 | `impl-chore` | 8 demo shells + one sample-data file; fully specified, ×۱۰ + label, no judgement — **but it runs with `omitClaudeMd: true`, so its card carries its own repo rules** |
| 12 | `impl-chore` | 7 inline message strings in 4 routes + 2 private duplicate formatters to delete; mechanical once card 03 exists. Same `omitClaudeMd` caveat |
| 13 | `impl-build` | deletes a unit boundary **and** a column **and** a schema enum, with an existing test suite that loses half its cases; `types.ts:62-66` records that this project has already shipped this bug once |
| 14 | `impl-build` | the import boundary inverts and its `Math.round` must **disappear** rather than move; a round-number-only test cannot tell the two inverses apart |
| 15 | `impl-build` | rounding/allocation/costing arithmetic with real remainder behaviour — `splitProportional` must still sum exactly to the total after the step defaults ×۱۰ |
| 16 | `impl-build` | 3897 lines of fixture across three files where every money literal *and* every asserted expectation move together; a mis-scaled expectation reads as a passing test |
| 18 | `impl-chore` | two documentation rows, deleting one carried-work item. Fully specified, no code, no judgement |
| 17 | `impl-verify` | independent live proof; **dispatch with a result file under `$CLAUDE_JOB_DIR/tmp` updated after each row**, and budget one resume (1405/07/29, BZR-M22) |

### Migration owner

**Card [02](./cards/02.md) is the sole owner of the ×۱۰.** No other card multiplies, divides or re-scales a stored value. Card 01 owns column *type* and the new settings columns and writes **no** `UPDATE`. Cards 01b/01c own the read boundary and change no stored value. Card 13 owns one `DROP COLUMN` and no `UPDATE`. Cards 05–11 change *display* only, with the two named demo-data exceptions (sweep contract item 8). Card 15 changes *default constants* (OQ-4 = الف) but never a stored row. Card 16 rescales **fixtures**, which are not production data.

**Three migrations, in this order:** `20261101000000` (01 — widen) → `20261101000100` (02 — ×۱۰ and seed the setting) → `20261101000200` (13 — drop `amountUnit`). All three must sort after phase 19's `20261025…`, `20261026…` and card 24c's — see the gate.

Applying the migration to a real installation is **not** a card. **OQ-15 = ج:** manual, by Saeed/PMO, after a backup, and **only** after `db:rial-report:bazaar` (card 02) has been run and read. Nothing in this pack runs against anything but `bazaar_rial_verify`.

> **پاسخ‌های ۰۴، ۱۴۰۵/۰۸/۱۰ (BZR-M27، با AskUserQuestion):**
> **OQ-1 = د)** `Decimal(20,0)` روی همهٔ ستون‌های پولی · **OQ-2 = الف)** همه ×۱۰، دورهٔ بسته هم · **OQ-3 = الف)** `PeriodReopenBackup.payload` دست نخورد (تومان، هش معتبر) · **OQ-4 = الف)** همهٔ پله‌های گرد کردن ×۱۰، ستون‌ها و پیش‌فرض‌های کد · **OQ-5 = الف)** «فاکتور و پرینت» = فیش فروش + برگهٔ چاپ لیبل · **OQ-6** — عین پاسخ: «گرد به نزدیک‌ترین تومان ولی فقط با یک رقم اعشار» ⇒ ریال÷۱۰ با حداکثر یک رقم اعشار (مثلاً «۱٬۲۳۴٫۵ تومان»؛ بخش‌پذیر بر ۱۰ ⇒ بی‌اعشار) · **OQ-7 = الف)** per-organization · **OQ-8** — عین پاسخ: «همه تبدیل به ریال بشوند ولی تنظیم مشاهده تومان در فاکتور و چاپ وجود داشته باشد تا بتوانند مثل قدیم تومان مشاهده کنند ولی ریال ثبت شود» ⇒ داده ریال؛ برای سه نصب موجود تنظیم = **نمایش تومان، دامنه فقط فاکتور/چاپ** (در migration نشانده شود)؛ سازمان تازه = ریال · **OQ-9 = ب)** ورودی به تومان + معادل ریالی زیر فیلد · **OQ-10 = ج)** پیش‌فرض رادیوی واحد import از تنظیم نمایش · **OQ-11 = ب)** همیشه ریال به دستگاه کارتخوان؛ `amountUnit` حذف · **OQ-12 = الف)** دموهای فاز ۲۴ اعداد ×۱۰ + برچسب ریال · **OQ-13 = الف)** دفتر کل/اسناد فاز ۲۴ همیشه ریال، بیرون از تنظیم · **OQ-14 = الف)** ×۱۰ مرز `PostingRule` حذف شود · **OQ-15 = ج)** اجرای production دستی + گزارش dry-run اجباری پیش از `APPLY=1`.
> هیچ پرسش بازی از جدول قدیم نمانده. **بازبینی معماری (پاس ۲، همان روز):** `Decimal` به‌جای `BigInt` دو کارت تازهٔ ۰۱b/۰۱c ساخت، OQ-14 کارت ۱۸ را ساخت، موج‌ها بازچینش شدند (۰۴ پیش از ۰۳، ۰۱c موج تنها)، و چهار پرسش **تازه** (NQ-1 … NQ-4) از تلاقی پاسخ‌ها درآمد — بخش «پرسش‌های تازه» بالا. ۲۰ کارت.
> **۰۴، ۱۴۰۵/۰۸/۱۰ (پس از پاسخ‌ها):** برداشت OQ-6 تأیید شد («درست است»). و عین پیام: «در تنظیمات اولیه نرم افزار بتوانیم انتخاب کنیم که نمایش فاکتور و چاپ فاکتور را به ریال ببینیم یا تومان ولی محاسبات و ثبت کلا به ریال باشد» ⇒ انتخاب ریال/تومانِ فاکتور و چاپ باید در **تنظیمات اولیهٔ نرم‌افزار** (راه‌اندازی/تنظیمات سازمان) در دسترس باشد؛ محاسبه و ذخیره همیشه ریال. کارت تنظیمات (۰۴) باید این را پوشش دهد — اگر «تنظیمات اولیه» یک ویزارد راه‌اندازی جدا هم دارد، آن‌جا هم بیاید.

## درخواست از PMO (NQ-4)

Card [13](./cards/13.md) — `DROP COLUMN "CardReaderTerminal"."amountUnit" CASCADE` — منتظر تأیید PMO است.

**قبل از اجرا/ادغام migration ۲۰۲۶۱۱۰۱۰۰۰۲۰۰، لطفاً برای هر یک از سه نصب موجود کوئری زیر را اجرا کنید و نتیجه را کنار این متن یادداشت کنید:**

```sql
SELECT count(*) FROM "CardReaderTerminal" WHERE "amountUnit" = 'TOMAN';
```

**برای نصب‌های:**
- نصب ۱ (آوین): نتیجه = ___
- نصب ۲: نتیجه = ___
- نصب ۳: نتیجه = ___

اگر هر سه نتیجه صفر هستند، ستون و enum می‌تواند حذف شود. اگر هیچ‌کدام صفر نیستند، کارت ۱۳ باید به‌جای `DROP` یک `UPDATE ... SET "amountUnit" = 'RIAL'` را پیاده کند.

## ۰۴ — پاسخ ۱۴۰۵/۰۸/۱۲ (BZR-M29)

- **سقف هر نفر در فرم قرارداد اسپانسر:** پیش‌فرض = **۵۰٬۰۰۰٬۰۰۰ ریال** (همان ۵ میلیون تومان قبلی)؛ گام دکمه‌ی بالا/پایین ×۱۰ = ۱٬۰۰۰٬۰۰۰ ریال. → کارت 19.
