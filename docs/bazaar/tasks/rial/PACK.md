# PACK — bazaar / ریال — واحد ذخیره‌سازی ریال + تنظیم نمایش تومان

> **spec: this file.** There is no `docs/bazaar/features/*.md` for this change (`ls docs/bazaar/features/` → no rial/money/currency doc, measured 1405/08/10). The product-owner decision below **is** the spec; cards cite it as `PACK §<n>`.
> **۰۴ decision, 1405/08/10, verbatim:** «کل برنامه و دیتای ذخیره ریال شوند ولی در تنظیمات نرم افزار امکانی تحت عنوان نمایش تومان بجای ریال با انتخاب فقط در فاکتوروپرینت یا کل نرم افزار هم وجود داشته باشد»
> → three parts: **(۱)** every stored money amount becomes rial (×۱۰ data migration) · **(۲)** every label and formatter says ریال · **(۳)** a setting «نمایش تومان به‌جای ریال» with a scope choice — *only invoices/prints* or *the whole app* — that is **display-only** (÷۱۰ on display, ×۱۰ on input while toman is shown).
> **Copy reference is `apps/bazaar` itself.** The rial-native accounting module (phase 24 step 2–3) already solved every hard sub-problem in this app: `ت۱۸`/`ت۳۱` of [`tasks/phase-24/STEP-2-PACK.md`](../phase-24/STEP-2-PACK.md) and `apps/bazaar/lib/accounting/format.ts`. `ledger.sh best` has no row for `money-unit`.
> phase status: [`ROADMAP.md`](../../ROADMAP.md). **Card** status: only the ownership table below.
> Commit prefix: `feat(bazaar):` unless a card says otherwise. Written by the architect session for `BZR-M27`, 1405/08/10.

## 🔴 The gate — no card starts before this is true

**Card [25](../phase-19/cards/25.md) of phase 19 («محصول» → «کالا» in every user-visible string) must have landed and been merged into `bazaar/bzr-m27-rial`.** Measured 1405/08/10: its row in [`tasks/phase-19/PACK.md`](../phase-19/PACK.md) is still `⬜`. Card 25 rewrites user-visible strings in **the same ~78 files** this pack's sweep cards rewrite; running them in either overlap order produces a merge conflict in every file and a silent half-revert in the loser. There is no partial unblock — the gate is all-or-nothing for cards 01–17.

Check before dispatching anything: `git log --oneline bazaar/bzr-m27-rial | grep -i 'کارت ۲۵'` → one commit.

## The four things every card must not get wrong

🔴 **۱. `Int` is four bytes and the ceiling is the whole problem.** Postgres `INTEGER` (verified: `grep '"total" INTEGER' migrations/` → that is what Prisma `Int` emits) maxes at **2,147,483,647**. Today that is 2.1 billion *toman*; after ×۱۰ it is 2.1 billion **rial = 214,748,364 toman**. A quarterly `AccountingPeriod.revenue`, a `CapitalMove.amount`, a `FixedAsset.cost` or a wholesale `Invoice.total` passes that. This exact arithmetic is already written down in this repo — `ت۱۸`, [`STEP-2-PACK.md`](../phase-24/STEP-2-PACK.md):62 — and is why `JournalLine.debit/credit` were made `BigInt` instead of following the app's `Int // تومان` convention. **OQ-1 decides the width; cards 01 and 02 are not dispatched until it is answered.**

🔴 **۲. The accounting ledger is already rial and is NOT migrated.** `JournalEntry.totalDebit/totalCredit` and `JournalLine.debit/credit` are `BigInt // ریال` (schema `:2249`, `:2250`, `:2293`, `:2294`). `ت۳۱` settled it: «واحد پایهٔ دفتر کل **ریال** است. تومان یک تفاوت **نمایشی** است، نه یک واحد ذخیره‌سازی» — which is ۰۴'s decision, two phases early. **Any card that multiplies a `JournalEntry`/`JournalLine`/`Account` amount by 10 double-converts a ledger that was never in toman.** The data migration (card 02) must name these four columns in an explicit exclusion list, not rely on a type filter.

🔴 **۳. Display routes through exactly one pair of functions, and the pair is already there.** `formatToman` + `parseTomanInput` in `apps/bazaar/app/(protected)/products/lib/format.ts` are the app's only money formatter/parser: **307 call sites in 75 files** and **14 parse sites in 11 files** (measured). Card 03 re-homes them to `apps/bazaar/lib/money/display.ts` as unit-aware functions plus a `useMoney()` hook. Measured and load-bearing: of those 75 files, `products/lib/format.ts` is the definition itself and `lib/periods/reopen-preconditions.ts` only names `formatToman` in a comment (0 calls); of the **73 real callers, 70 carry `'use client'`** — so a hook covers all but three. The three exceptions, with their call counts: `invoices/[id]/receipt/receipt-content.tsx` (11 calls), `reports/financial-statements/page.tsx` (4), `customers/components/balance-badge.tsx` (1). Each already receives, or sits one prop away from, `StoreSettings`, so they take the explicit-argument form. **No card invents a second formatter.** There are already three near-duplicates in the tree and they are the reason this rule exists: `formatRial(string)` (`lib/accounting/format.ts:7`), a second `formatRial(bigint)` (`lib/accounting/journal/balance.ts:36`), and `formatTomanFa` (`lib/periods/reopen-preconditions.ts:147`).

🔴 **۴. «نمایش تومان» never reaches a stored value, a computation, or an API payload.** The precedent is `Organization.showCostCenterAsSubsidiary` — «**فقط نمایشی**… هیچ اثری روی ساختار ذخیره‌سازی ندارد — داده بایت‌به‌بایت یکسان است در هر دو حالت» (`lib/store-settings.ts:37-42`). Same contract here. The *only* place the setting may change a number is the display edge: `÷۱۰` when a formatter renders, `×۱۰` when a parser reads an input back. `lib/pricing/**`, `lib/costing/**`, `lib/periods/**`, `lib/money/allocate.ts` and every API route keep working in rial and never read the setting.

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
- 🔴 **Another worktree (`bzr-m24`, branch `bazaar/bzr-m23-phase19`) is editing `apps/bazaar/app/(protected)/products/**`, `apps/bazaar/app/api/products/**` and the `Product` model right now.** Those are phase-19 cards 24/25. That is a different checkout — you cannot collide on disk — but it is why the gate above exists.
- Builder cards are accepted by `vitest` over pure logic in `apps/bazaar/lib/**` plus `tsc --noEmit`. Live flows are card [17](./cards/17.md) (`impl-verify`).
- `cd apps/bazaar && npx vitest run lib/<dir>` · `cd apps/bazaar && npx tsc --noEmit`.
- **Lint is `cd apps/bazaar && npx eslint <files>`** — flat config at `apps/bazaar/eslint.config.js`. Never `next lint --file`.
- 🔴 **`tsc --noEmit` carries one pre-existing error** — `lib/sponsor/import-roster.ts:21`, missing `@atlas/excel-import` types (phase-17 retro finding 5, still open). It is **not yours**. Every `pass:` means "no new errors beyond that one".
- **Start the `nexus` container before any host `pnpm install`** — the repo `.npmrc` points at it and nothing auto-starts it after a reboot. `npx vitest` / `npx tsc` / `npx eslint` against the existing `node_modules` do not need it.
- **Prisma is v7**: `--config prisma.config.bazaar.ts`, never `--schema`. Canonical schema is `packages/core/database/prisma/bazaar/schema.prisma`; `apps/bazaar/prisma/schema.prisma` is the secondary copy and gets the identical edit (both are 2469 lines and byte-identical today — keep them so).

## Inventory — every money store in bazaar

### A. Schema money columns — **92 columns across 30 models**

Measured from `packages/core/database/prisma/bazaar/schema.prisma` (2469 lines). All are `Int // تومان` today unless noted. Percent columns (`pricingMarkupPercent`, `discountPercent`, `companyPercent`, `managementSharePercent`, `capitalSharePercent`, `percent`, `ratePercent`, `annualRatePercent`), counts, quantities (`qty`, `stockQty`, `outputQty`, `packQty`, `shortageQty`), sequence numbers, years/months and `usefulLifeYears` are **not** money and are **not** touched. The `card` column below is the card that owns the *display* of these amounts; **all 92 columns are migrated by card [02](./cards/02.md) alone.**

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

🔴 **Excluded on purpose — already rial, never ×۱۰** (`PACK` §«۲» above): `JournalEntry.totalDebit` `JournalEntry.totalCredit` `JournalLine.debit` `JournalLine.credit` (all `BigInt`). Also excluded: `JournalLine.exchangeRate` `JournalLine.foreignAmount` (`Decimal`, foreign currency — see **OQ-13**).

### B. Money outside a column

| store | where | owner card |
|---|---|---|
| `PeriodReopenBackup.payload` `Json` + `payloadSha256` | schema `:1756`; written by `lib/periods/reopen-period.ts:376-397` from a canonicalized snapshot of periods + capital moves + valuation snapshots. **×۱۰ breaks the integrity hash; not-×۱۰ leaves a toman island.** → **OQ-3** | 02 |
| `Payment.rawResponse` `Json` | schema `:979` — raw card-reader device response, in *device* units already (`CardReaderTerminal.amountUnit`) | 13 |
| `ReportDefinition.parameters` / `columns` / `grouping` / `sort` `Json` | schema `:2372-2375`; accounting report engine. Column `unit` label flows through `packages/core/export` (`src/types.ts:25-29`, `«<header> (<unit>)»`) and is already `ریال` via `RIAL_UNIT_LABEL` (`lib/accounting/report/runner.ts:216`) | 11 (label only) |
| **Seeds carry no money** | verified: `seed.ts`, `seed-prod.js`, `seed-dev-users.ts`, `add-tenant.ts` → **0** hits for price/amount/total/cost | — |
| `scripts/phase17-verify-fixture.ts` (1078 L) · `phase19-verify-fixture.ts` (1440 L) · `phase21-verify-fixture.ts` (1379 L) | money literals + asserted expectations. Each refuses to run against any DB but its own (`phase19-verify-fixture.ts:80,95`) | 16 |
| `scripts/restore-aaween-avin-base-prices.ts` | 33 hard-coded base prices for the real tenant `aaween`. **Never run — awaiting Saeed's decision** (file header, `🔴 اجرا نشده`) | 16 |
| `scripts/backfill-sale-item-cost.ts` | one-off cost backfill; reads `apps/bazaar/lib` `valueStockAt`. Never run from this station | 16 |
| `apps/bazaar/lib/sample-data/index.ts` | sample journal entries + the figures behind the 8 phase-24 demo shells | 11 |
| `apps/bazaar/app/(protected)/customers/demo-data.ts` | CRM demo money | 09 |

### C. Where money is formatted or parsed today — the choke points

| # | function / site | reach (measured) | file |
|---|---|---|---|
| **1** | `formatToman(value)` → `` `${v.toLocaleString('en-US')} تومان` `` | **307 call sites / 75 files** | `app/(protected)/products/lib/format.ts:1` |
| **2** | `parseTomanInput(raw)` → digits-only `Number` | **14 call sites / 11 files** | same file, `:7` |
| 3 | `formatTomanFa(amount)` → `` `${v.toLocaleString('fa-IR')} تومان` `` — a *private duplicate* of (1) with Persian digits, used in a stored precondition **message** | 1 site (`:200`) | `lib/periods/reopen-preconditions.ts:147` |
| 4 | `formatRial(amount: string)` → `BigInt(...).toLocaleString('fa-IR')` + `RIAL_UNIT_LABEL` — **already correct**, the model to follow | 7 files | `lib/accounting/format.ts:7,15` |
| 5 | `formatRial(amount: bigint)` — a second private duplicate, inside a balance error message | 1 site (`:68`) | `lib/accounting/journal/balance.ts:36` |
| 6 | raw inline `` `${n.toLocaleString(...)} تومان` `` in **API error messages** | 7 sites / 4 routes | `api/purchase-invoices/[id]/route.ts:171,270` · `api/invoices/[id]/payments/route.ts:95` · `api/payments-out/route.ts:284,291` · `api/payments-out/[id]/route.ts:219,226` |
| 7 | `toDeviceAmount` / `fromDeviceAmount` — toman ⇄ card-terminal unit, `×10` / `÷10` | 2 fn, driver-wide | `lib/payment/card-reader/types.ts:62-78` |
| 8 | `RIAL_TO_TOMAN = 10`, `toToman()` — supplier PDF invoice rial→toman, once at parse | 1 site (`:168`) | `lib/pdf-invoice/parse-invoice.ts:44,167` |
| 9 | `roundCash(amount, step)` | 1 fn | `lib/store-settings.ts:211` |
| 10 | `roundSellPrice` / `computeSellPrice` — threshold + two steps, all money | 2 fn | `lib/pricing/compute-sell-price.ts:63,76` |
| 11 | `splitProportional` / `landedUnitCost` — "remainder in whole toman" | 2 fn | `lib/money/allocate.ts:23,59` |

Sites 1–2 are the pair card 03 replaces. Sites 3, 5, 6 are duplicates that **collapse into** card 03's pair (cards 11, 12). Sites 7, 8 are unit **boundaries** that invert (cards 13, 14). Sites 9–11 keep working untouched in rial — only their `// تومان` comments and the *defaults* behind 9–10 move (card 15, **OQ-4**).

### D. Measured consequence of OQ-1 option ب (BigInt everywhere)

`JSON.stringify` **throws** on `BigInt` (`ت۱۸`). `apps/bazaar/lib/db.ts` has **no** BigInt serializer today (`grep -n "BigInt\|toJSON" lib/db.ts` → nothing), and **60 of the 119** API routes under `apps/bazaar/app/api` return a money field. Under option ب every one of those routes needs a boundary conversion and every consumer's type becomes `string` — the pack grows by one serializer card and a `number`→`string` pass inside each of cards 05–11. Under option الف that cost is confined to the aggregate columns card 01 names. **This is why OQ-1 blocks card sizing, not just card 01.**

## The sweep contract — cards 05 · 06 · 07 · 08 · 09 · 10 · 11 only

Written once here because all seven do the same thing to different route trees. A sweep card's own file lists **only** its paths, its file count, and what is unusual about it.

1. **Survey first, with the real command.** `grep -rn "formatToman\|parseTomanInput\|تومان" <your paths>`. The pack's per-card file counts come from that exact grep; if your count differs, phase-19 card 25 or a sibling moved something — say so in the report before you edit.
2. **Client components use the hook.** `const { formatMoney: fmt, parseMoneyInput, unitLabel } = useMoney()` from `@/hooks/use-money`, then `formatToman(x)` → `fmt(x)`. The hook is already bound to the screen surface.
3. 🔴 **A `ColumnDef[]` is where this stops being mechanical.** A column array built at module scope cannot call a hook. Three outcomes, and you pick per site, you do not pick one and apply it everywhere: move the array into a `useMemo` inside the component (preferred — `products/components/product-list.tsx` already builds its columns inside the component and is the in-file precedent); or pass `fmt` into a factory `makeColumns(fmt)`; or, for a leaf cell renderer, let the cell component call the hook itself. **Report which sites got which.**
4. **Non-client files take the explicit form.** `formatMoney(x, resolveMoneyDisplay(settings, surface))`. There are exactly **three** such callers app-wide — `invoices/[id]/receipt/receipt-content.tsx` (card 05), `reports/financial-statements/page.tsx` and `customers/components/balance-badge.tsx` (both card 09) — and each already receives `StoreSettings` or sits one prop from something that does.
5. **Print surfaces ask for `'PRINT'`, not the default.** `useMoney('PRINT')` / `resolveMoneyDisplay(settings, 'PRINT')`. This is the half of ۰۴'s decision that the screen path cannot express, and getting it wrong means the setting's «فقط فاکتور و پرینت» option silently does nothing. Only cards 05 (receipt, label print) and 09 (printed statements) have these.
6. **Hard-coded «تومان» in JSX, labels, placeholders, `aria-label`s, toasts, empty states and chart axis/tooltip labels becomes «ریال»** — or better, `unitLabel` from the hook where the string is assembled in code rather than written in markup. A literal «ریال» inside a sweep file is a bug the moment someone turns the setting on.
7. **`// تومان` unit comments in files you own become `// ریال`.** Nobody else will do it and a stale unit comment is how the next session re-introduces a ×۱۰.
8. **Numbers themselves are not touched.** No `* 10`, no `/ 10`, no changed arithmetic, no changed API payload. Card 02 owns the data; you own the rendering. A sweep diff that contains a digit other than in a label is wrong.
9. **Keep every other byte of each file identical** — no reflow, no import reordering beyond the one you add, no quote-style change. Seven of these land in parallel and a formatting pass makes the audit unreadable.
10. **Tests that assert the old Persian string**: update the expected string only, never the expected number.
11. **Acceptance, identical for all seven** (substitute your paths):
    ```bash
    grep -rn "formatToman\|parseTomanInput\|تومان" <your paths>   # → 0, or only comments you justify
    cd apps/bazaar && npx tsc --noEmit
    cd apps/bazaar && npx eslint <your changed files>
    ```
    `pass:` the grep returns zero hits (paste the before/after counts) · `tsc` shows no new errors beyond `lib/sponsor/import-roster.ts:21` · eslint clean · `npx vitest run lib` still green. **No browser test** — standing rule, one integrated browser pass at pack end (card 17).
12. **Commit message:** `feat(bazaar): ریال در <حوزه> — کارت <NN>`

## 🔴 پرسش‌های باز — هیچ‌کدام پیش‌فرض ندارد

🔴 **هیچ گزینه‌ای زیر علامت‌خورده، پیشنهادشده یا تلویحی نیست.** تصمیم ۱۴۰۵/۰۸/۱۰ ۰۴ سه چیز را بسته (ریال شدن ذخیره، برچسب ریال، وجود تنظیم با انتخاب دامنه) و این پانزده مورد را نبسته. کارتی که `BLOCKED-ON OQ-n` خورده **dispatch نمی‌شود** تا ۰۴ انتخاب کند.

| # | پرسش | گزینه‌ها | پیامد یک‌خطی آن گزینه |
|---|---|---|---|
| **OQ-1** | عرض ستون پس از ×۱۰ — سقف `Int` چهاربایتی ۲٬۱۴۷٬۴۸۳٬۶۴۷ ریال است، یعنی **۲۱۴٬۷۴۸٬۳۶۴ تومان** (همان حساب `ت۱۸`) | الف) فقط ستون‌های **تجمعی** به `BigInt`: ۱۳ ستون `AccountingPeriod` + ۵ ستون `ProfitDistribution` + `CapitalMove.amount` + `Invoice.total/subtotal` + `PurchaseInvoice.total/subtotal` + `FixedAsset.cost` + `InventoryValuationSnapshot.totalValue` + `DepreciationRun.totalAmount`؛ بقیه `Int` | کم‌ترین دامنه؛ ولی مرز `Int`/`BigInt` از این به بعد یک چیز است که هر کارت آیندهٔ بازار باید بداند، و یک قلم فاکتور عمده‌فروشی بالای ۲۱۴ میلیون تومان باز هم سرریز می‌کند |
| | | ب) **هر ۹۲ ستون** `BigInt` — عیناً همان کاری که `ت۱۸` با دفتر کل کرد | یک قاعده در کل اپ، سرریز ناممکن؛ **سنجیده: ۶۰ از ۱۱۹ route باید در مرز API به `string` تبدیل کنند و `lib/db.ts` هیچ serializer ندارد** (بند D بالا) — پک یک کارت serializer و یک پاس `number`→`string` در هفت کارت جاروب اضافه می‌کند |
| | | ج) `Int` بماند و سقف ۲۱۴٬۷۴۸٬۳۶۴ تومان پذیرفته شود | هیچ کد اضافه‌ای؛ سرریز `Int` در Postgres خطای درج می‌دهد نه داده‌ی خراب، ولی سر بستن یک دوره رخ می‌دهد — بدترین لحظهٔ ممکن |
| | | د) `Decimal(20,0)` روی هر ۹۲ ستون | سقف عملاً بی‌نهایت و بی‌دردسرِ `string`؛ ولی `Prisma.Decimal` «از route handler به کامپوننت کلاینت تمیز serialize نمی‌شود» — تصمیم ۱۱ فاز ۱۷، نقل‌شده در `lib/pricing/pricing-settings.ts:14` |
| **OQ-2** | دورهٔ مالی **بسته** (`CLOSED`) و اسنپ‌شات ارزش‌گذاری‌اش ×۱۰ شوند؟ | الف) بله، همه بی‌استثنا | «یک واحد در کل دیتابیس»؛ ولی عددی که مدیر مالی یک بار بسته و امضا کرده عوض می‌شود |
| | | ب) نه — دورهٔ بسته با واحد قدیم می‌ماند و جدول یک ستون `unit` می‌گیرد | تاریخ مالی دست‌نخورده می‌ماند؛ هر خواننده‌ی `AccountingPeriod` (صورت‌های مالی، توزیع سود، `reopen-preconditions`) باید واحد هر ردیف را بخواند — یعنی همان دوگانگی تومان/ریال که این فاز می‌خواهد ببندد، برای همیشه |
| | | ج) همه ×۱۰ ولی دورهٔ بسته با برچسب «بازمحاسبه‌نشده» قفل شود | عدد هم‌خوان می‌شود و «دست نخورده» هم دیده می‌شود؛ یک وضعیت تازه روی `AccountingPeriod` |
| **OQ-3** | `PeriodReopenBackup.payload` (JSON + `payloadSha256`) — بکاپ اجباری هر بازگشایی، شرط ۲ ۰۴ در فاز ۱۷ | الف) دست نخورد؛ هش معتبر می‌ماند و payload به واحد تومان | هیچ ریسکی روی ممیزی؛ بکاپی که روزی برای بازگرداندن استفاده شود، عدد تومانی را روی ستون ریالی می‌نشاند |
| | | ب) ×۱۰ و هش بازمحاسبه | payload هم‌واحد می‌شود؛ «دست‌زدن بعدی با psql قابل کشف می‌شود» (کامنت schema `:1742`) دیگر درست نیست — چون این migration خودش دست زده و هش را هم عوض کرده |
| | | ج) ×۱۰ در payload نو + نگه‌داشتن هش قدیم در یک ستون تازه `payloadSha256Legacy` | هم هم‌واحد و هم قابل‌اثبات؛ یک ستون روی جدولی که عمداً «فقط-درج» و بی‌`updatedAt` طراحی شده |
| | | د) ستون `unit` روی جدول، payload دست‌نخورده | ارزان‌ترین و صادق‌ترین ثبت؛ هر مصرف‌کنندهٔ آیندهٔ بکاپ باید تبدیل را خودش بزند |
| **OQ-4** | پله‌های گرد کردن بعد از ×۱۰ — `cashRoundingStep` (پیش‌فرض ۰)، `pricingThreshold` ۱۰۰٬۰۰۰ / `stepBelow` ۵٬۰۰۰ / `stepAtOrAbove` ۱۰٬۰۰۰ (`DEFAULT_SELL_PRICING_SETTINGS`)، `PriceCampaign.roundStep` / `charmDelta` | الف) همه ×۱۰ — ستون‌های ذخیره‌شده **و** پیش‌فرض‌های کد (۵٬۰۰۰ → ۵۰٬۰۰۰) | رفتار مو به مو همان دیروز؛ `compute-sell-price.test.ts` و `campaign-price.test.ts` همه‌ی اعداد انتظارشان ×۱۰ می‌شوند |
| | | ب) ستون‌ها ×۱۰ ولی پیش‌فرض کد به عدد گِردِ ریالی **بازنویسی** شود (مثلاً پله ۵۰٬۰۰۰ ریال) | پیش‌فرض برای کاربر ریالی خوانا می‌شود؛ هر نصبی که روی پیش‌فرض نشسته قیمت پیشنهادی‌اش عوض می‌شود — چیزی که `pricing-settings.ts:29` صریحاً «قیمت پیشنهادی **همهٔ** نصب‌های موجود عوض می‌شود» می‌نامد |
| | | ج) پله‌ها ×۱۰ نشوند | پلهٔ گرد کردن ۱۰ برابر ریزتر می‌شود (۵٬۰۰۰ ریال = ۵۰۰ تومان) — یعنی قیمت‌ها دیگر گِرد نیستند و «سرک» صندوق عملاً از بین می‌رود |
| **OQ-5** | «فقط در فاکتور و پرینت» شامل چه سطح‌هایی است؟ | الف) فقط فیش فروش (`invoices/[id]/receipt`) و برگهٔ چاپ لیبل (`barcode-assign/print`) | تحت‌اللفظ «فاکتور و پرینت»؛ فاکتور خرید و اسناد چاپی حسابداری ریال می‌مانند |
| | | ب) الف + فاکتور خرید + صورت‌های مالی چاپی | هر چیزی که روی کاغذ می‌رود یک واحد دارد |
| | | ج) ب + خروجی اکسل گزارش‌ها (`packages/core/export`، ستون `unit`) | فایل تحویلی به حسابدار هم هم‌واحد است؛ `packages/core/export` یک پکیج مشترک است و فقط برچسبش از caller می‌آید (تغییری در پکیج لازم نیست) |
| | | د) ب + پیامک/اعلان | **سنجیده: بازار امروز هیچ پیامکی نمی‌فرستد** — `grep -rln "@atlas/sms\|sendSms" apps/bazaar/lib apps/bazaar/app/api` → صفر. این گزینه یک قاعده برای آینده است، نه کار امروز |
| | | ه) هر چهار | |
| **OQ-6** | در حالت نمایش تومان، مبلغی که بر ۱۰ بخش‌پذیر **نیست** (مثل ۱۲٬۳۴۵ ریال) چطور دیده شود؟ | الف) با اعشار: «۱٬۲۳۴٫۵ تومان» | بی‌اتلاف و برگشت‌پذیر؛ اول بار است که در این اپ مبلغ اعشاری روی صفحه می‌آید، و ورودی هم باید اعشار بپذیرد |
| | | ب) گرد به نزدیک‌ترین تومان | خوانا؛ جمع ستون با جمع نمایش‌داده‌شده نمی‌خواند («۱ تومان گم شد» — همان چیزی که `lib/money/allocate.ts:5` درباره‌اش نوشته شده) |
| | | ج) به پایین | همیشه کم‌تر از واقعیت نشان می‌دهد |
| | | د) همان عدد را ریالی نشان بده (برچسب همان ردیف «ریال» شود) | هیچ عددی دروغ نمی‌شود؛ دو واحد در یک جدول |
| **OQ-7** | تنظیم per-org است یا per-user؟ | الف) **per-organization** — یک/دو ستون روی `Organization`، عیناً الگوی `showCostCenterAsSubsidiary` | ارزان‌ترین؛ تمام سیم‌کشی‌اش از قبل هست (۷ فایل، بند «کپی» کارت ۰۴) |
| | | ب) per-user | هر کاربر واحد خودش را دارد؛ جدول `User` و یک مسیر API تازه، و provider تنظیمات فروشگاه دیگر تنها منبع نیست |
| | | ج) per-org با override هر کاربر | انعطاف کامل؛ دو لایه ادغام مثل `resolveSellPricingSettings` |
| | | د) per-org + یک کلید per-device برای صندوق | صندوق‌دار می‌تواند تومان ببیند و دفتر ریال؛ یک حالت ذخیره‌نشده (localStorage) که هیچ‌جای این اپ سابقه ندارد |
| **OQ-8** | پیش‌فرض برای سه نصب موجود — تعاونی، لوازم‌التحریر نمونه، آوین (`lib/store-settings.ts:166-176`) | الف) نمایش **ریال** | «کل برنامه ریال شود» تحت‌اللفظ؛ هر سه نصب فردا صبح همهٔ اعدادشان ۱۰ برابر می‌بینند |
| | | ب) نمایش **تومان، دامنه = کل نرم‌افزار** | هیچ کاربری تغییری نمی‌بیند و migration بی‌صدا رد می‌شود؛ هدف فاز تا وقتی کسی تنظیم را عوض نکند دیده نمی‌شود |
| | | ج) نمایش تومان فقط در فاکتور/پرینت | کاغذ عوض نمی‌شود، صفحه‌ها ریال می‌شوند |
| | | د) ریال برای سازمان تازه، تومان برای این سه (مقدار per-org در migration نشانده شود) | مهاجرت بی‌شوک برای مشتری فعلی؛ دو رفتار هم‌زمان در میدان، و پشتیبانی باید بپرسد «کدام سازمان؟» |
| **OQ-9** | ورودی کاربر وقتی تومان نشان داده می‌شود | الف) ×۱۰ بی‌هیچ نشانه‌ای | ساده‌ترین؛ کاربری که واحد را ندیده ۱۰ برابر یا یک‌دهم وارد می‌کند و هیچ‌چیز جلویش را نمی‌گیرد |
| | | ب) ×۱۰ + نمایش معادل ریالی زیر فیلد | خطا سر ورود دیده می‌شود؛ ۱۴ فیلد ورودی مبلغ باید یک سطر کمکی بگیرند |
| | | ج) ورودی **همیشه ریال** باشد حتی وقتی نمایش تومان است | هیچ تبدیل ورودی‌ای وجود ندارد (کم‌ریسک‌ترین از نظر داده)؛ با «نمایش تومان در کل نرم‌افزار» ناسازگار به‌نظر می‌رسد — فرم ریال، جدول تومان |
| **OQ-10** | واحد فایل فاکتور فروشنده در import (رادیوی موجود، پیش‌فرض `RIAL`، `ImportBatch.currency`) | الف) رادیو بماند؛ `RIAL` بی‌تبدیل ذخیره شود و `TOMAN` ×۱۰ (یعنی `RIAL_TO_TOMAN` معکوس می‌شود) | کم‌ترین تغییر و دقیقاً درست؛ `ImportBatch.currency` همان معنای امروز را نگه می‌دارد |
| | | ب) رادیو حذف شود، همیشه ریال | یک مسیر کمتر؛ فروشندهٔ تومانی (فاز ۳ الف-۱، واقعی) بی‌صدا ۱۰ برابر وارد می‌شود |
| | | ج) پیش‌فرض رادیو از تنظیم «نمایش تومان» بیاید | کمترین کلیک برای کاربر؛ یک تنظیم **نمایشی** به یک مسیر **ذخیره‌سازی** وصل می‌شود — دقیقاً چیزی که بند ۴ بالا منع می‌کند |
| **OQ-11** | کارتخوان — `CardReaderTerminal.amountUnit` (`MoneyUnit`, پیش‌فرض `RIAL`) و `CardPaymentRequest.amountToman` | الف) ستون بماند؛ `toDeviceAmount` از این پس **ریال** می‌گیرد و برای دستگاه تومانی ÷۱۰ می‌کند | مرز تک‌نقطه‌ای دست‌نخورده می‌ماند (`types.ts:62`)؛ نام فیلد `amountToman` و تستش عوض می‌شوند |
| | | ب) ستون حذف شود، همیشه ریال به دستگاه | «اکثر PSPهای ایرانی ریالی‌اند» (کامنت `types.ts:23`)؛ دستگاه تومانی دیگر پشتیبانی نمی‌شود |
| | | ج) مبلغ درخواست همچنان تومان بماند، یک تبدیل در مرز POS | کارتخوان دست نمی‌خورد؛ یک نقطهٔ تبدیل تازه در صندوق — همان «تلهٔ ۱۰ برابری» که `types.ts:62-66` می‌گوید یک بار در این پروژه رخ داده |
| **OQ-12** | هشت صفحهٔ دموی فاز ۲۴ (خزانه ×۳، مالیات ×۳، حقوق، مراکز هزینه) که از `lib/sample-data` می‌خورند — سنجیده: هر هشت `sample-data` را import می‌کنند | الف) اعداد نمونه ×۱۰ و برچسب ریال | دمو با بقیهٔ اپ هم‌خوان؛ کار واقعی روی داده‌ای که هیچ‌کس ذخیره نمی‌کند |
| | | ب) فقط برچسب ریال، اعداد نمونه دست‌نخورده | ارزان؛ «۵۰٬۰۰۰ ریال» جای «۵۰٬۰۰۰ تومان» روی یک صفحهٔ دمو عدد غیرواقعی نشان می‌دهد |
| | | ج) دست نخورند | هشت صفحه «تومان» می‌گویند و فاز ناتمام به نظر می‌رسد |
| **OQ-13** | گزارش‌ها و اسناد حسابداری فاز ۲۴ که **از قبل** ریال‌اند (`JournalLine`, `RIAL_UNIT_LABEL`, `formatRial`) | الف) بیرون از دامنهٔ تنظیم بمانند — همیشه ریال | دفتر رسمی همیشه ریال است (واقعیت حسابداری ایران)؛ «نمایش تومان در کل نرم‌افزار» در یک ماژول اثر نمی‌کند و کاربر می‌پرسد چرا |
| | | ب) داخل دامنهٔ تنظیم بیایند (در حالت تومان ÷۱۰) | یک‌دستی کامل؛ `formatRial` ورودی `string`/`BigInt` دارد و ÷۱۰ روی `BigInt` اعشار را می‌اندازد (به **OQ-6** وابسته است) |
| | | ج) داخل دامنه، ولی فقط صفحه‌ها نه گزارش چاپی/اکسل | صفحه خوانا، سند رسمی سرجایش | |
| **OQ-14** | ضرب ×۱۰ تومان→ریال در مرز `PostingRule` — کارِ حمل‌شدهٔ فاز ۲۴ («هیچ تستی نگرفتنش را نمی‌فهمد، چون سند متوازن می‌ماند»، ردیف ۲۴ `ROADMAP.md`) | الف) حذف شود — بعد از این فاز عملیات هم ریال است، پس تبدیل دوم غلط می‌شود | یک تلهٔ شناخته‌شده بسته می‌شود و گام ۴ حسابداری یک مجهول کمتر دارد |
| | | ب) بماند و گام ۴ تصمیم بگیرد | این پک به ماژول حسابداری دست نمی‌زند؛ گام ۴ باید بداند که مبدأ از تومان به ریال عوض شده و ممکن است نداند |
| **OQ-15** | اجرای migration روی سه نصب production (آوین زنده است) | الف) دستی، توسط سعید/PMO، بعد از بکاپ | مسئولیت جای درستش؛ کسی باید یادش بماند |
| | | ب) خودکار در entrypoint کانتینر | هیچ گامی فراموش نمی‌شود؛ یک migration برگشت‌ناپذیرِ ×۱۰ بی‌حضور آدم اجرا می‌شود |
| | | ج) دستی + یک گزارش dry-run **اجباری** پیش از `APPLY=1` (الگوی `restore-aaween-avin-base-prices.ts`) | همان الگویی که این مخزن برای داده‌ی واقعی آوین از قبل انتخاب کرده؛ یک کارت بیشتر (کارت ۰۲ همین حالا این را می‌سازد) |

## Ownership table — the only place card status lives

**Every card is blocked on the gate above (phase-19 card 25 merged) in addition to the `blocked on` column.**

| card | owned paths (exclusive, file-level) | agent | wave | blocked on | status | commit |
|---|---|---|---|---|---|---|
| [01](./cards/01.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `apps/bazaar/prisma/schema.prisma` · `.../bazaar/migrations/20261101000000_rial_widen_money_columns/**` | `impl-build` | ۱ | **OQ-1 · OQ-3 · OQ-7** | ⬜ | |
| [02](./cards/02.md) | `.../bazaar/migrations/20261101000100_rial_convert_amounts/**` · `packages/core/database/prisma/bazaar/scripts/rial-migration-report.ts` · `packages/core/database/package.json` (one script line) | `impl-build` | ۲ | 01 · **OQ-1 · OQ-2 · OQ-3 · OQ-4 · OQ-8 · OQ-15** | ⬜ | |
| [03](./cards/03.md) | `apps/bazaar/lib/money/display.ts` + `.test.ts` · `apps/bazaar/hooks/use-money.ts` · `apps/bazaar/app/(protected)/products/lib/format.ts` | `impl-build` | ۱ | **OQ-5 · OQ-6 · OQ-9** | ⬜ | |
| [04](./cards/04.md) | `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/api/settings/route.ts` · `apps/bazaar/app/(protected)/settings/**` (page, `hooks/`, `components/`) · `apps/bazaar/providers/store-settings-provider.tsx` | `impl-feature` | ۳ | 01 · 03 · **OQ-5 · OQ-7 · OQ-8** | ⬜ | |
| [05](./cards/05.md) | `apps/bazaar/app/(protected)/pos/**` · `apps/bazaar/app/(protected)/invoices/**` · `apps/bazaar/app/(protected)/barcode-assign/**` | `impl-metronic` | ۴ | 03 · 04 | ⬜ | |
| [06](./cards/06.md) | `apps/bazaar/app/(protected)/products/components/**` · `.../products/hypermarket-quick-add/**` · `.../inventory/**` · `.../import/**` · `.../price-campaigns/**` | `impl-feature` | ۴ | 03 · 04 | ⬜ | |
| [07](./cards/07.md) | `apps/bazaar/app/(protected)/purchases/**` · `.../expenses/**` · `.../suppliers/**` · `.../settlement/**` · `apps/bazaar/components/expense-lines-editor.tsx` | `impl-feature` | ۴ | 03 · 04 | ⬜ | |
| [08](./cards/08.md) | `apps/bazaar/app/(protected)/periods/**` · `.../stakeholders/**` · `.../sponsors/**` · `.../production/**` · `.../returns/**` · `.../shifts/**` | `impl-metronic` | ۴ | 03 · 04 | ⬜ | |
| [09](./cards/09.md) | `apps/bazaar/app/(protected)/reports/**` · `.../dashboard/**` · `.../customers/**` · `apps/bazaar/components/reports/period-pl-breakdown.tsx` | `impl-metronic` | ۴ | 03 · 04 | ⬜ | |
| [10](./cards/10.md) | `apps/bazaar/app/(protected)/assets/**` | `impl-feature` | ۴ | 03 · 04 | ⬜ | |
| [11](./cards/11.md) | `apps/bazaar/app/(protected)/tax/**` · `.../treasury/**` · `.../payroll/**` · `.../accounting/cost-centers/**` · `apps/bazaar/lib/sample-data/index.ts` | `impl-chore` | ۴ | 03 · **OQ-12 · OQ-13** | ⬜ | |
| [12](./cards/12.md) | `apps/bazaar/app/api/purchase-invoices/[id]/route.ts` · `apps/bazaar/app/api/invoices/[id]/payments/route.ts` · `apps/bazaar/app/api/payments-out/route.ts` · `apps/bazaar/app/api/payments-out/[id]/route.ts` · `apps/bazaar/lib/periods/reopen-preconditions.ts` + `.test.ts` · `apps/bazaar/lib/accounting/journal/balance.ts` + `.test.ts` | `impl-chore` | ۳ | 03 | ⬜ | |
| [13](./cards/13.md) | `apps/bazaar/lib/payment/card-reader/**` · `apps/bazaar/app/api/invoices/[id]/card-payment/route.ts` · `apps/bazaar/app/api/card-reader-terminals/**` | `impl-build` | ۳ | **OQ-11** | ⬜ | |
| [14](./cards/14.md) | `apps/bazaar/lib/pdf-invoice/parse-invoice.ts` + its test · `apps/bazaar/app/api/import/pdf/parse/route.ts` | `impl-build` | ۳ | **OQ-10** | ⬜ | |
| [15](./cards/15.md) | `apps/bazaar/lib/pricing/**` · `apps/bazaar/lib/money/allocate.ts` + `.test.ts` · `apps/bazaar/lib/costing/**` · `apps/bazaar/lib/settlement/**` · `apps/bazaar/lib/reports/**` · `apps/bazaar/lib/production/**` · `apps/bazaar/lib/capital/**` · `apps/bazaar/lib/assets/**` · `apps/bazaar/lib/inventory/**` | `impl-build` | ۲ | **OQ-4** | ⬜ | |
| [16](./cards/16.md) | `packages/core/database/prisma/bazaar/scripts/phase17-verify-fixture.ts` · `phase19-verify-fixture.ts` · `phase21-verify-fixture.ts` · `restore-aaween-avin-base-prices.ts` · `backfill-sale-item-cost.ts` | `impl-build` | ۵ | 01 · 02 | ⬜ | |
| [17](./cards/17.md) | nothing — read-only verification, writes only `$CLAUDE_JOB_DIR/tmp/rial-verify.md` | `impl-verify` | ۶ | 01–16 | ⬜ | |

### Waves

| wave | cards | why they can run together |
|---|---|---|
| ۱ | 01 · 03 | schema and the display core touch no common path; 03 needs no column |
| ۲ | 02 · 15 | 02 is the data migration; 15 is pure-logic units/comments/defaults |
| ۳ | 04 · 12 · 13 · 14 | settings plumbing + three independent unit boundaries |
| ۴ | 05 · 06 · 07 · 08 · 09 · 10 · 11 | the seven display sweeps — disjoint route trees, all consuming card 03's pair |
| ۵ | 16 | fixtures, after the migration exists |
| ۶ | 17 | live verification |

### Agent recommendation, one line each

| card | agent | why |
|---|---|---|
| 01 · 02 | `impl-build` | Prisma schema + a destructive, irreversible data migration — §۳ row 1; getting it wrong is the most expensive thing in this pack |
| 03 | `impl-build` | net-new core abstraction (unit-aware format/parse + hook) that 7 sweep cards then depend on; a wrong signature costs seven re-dispatches |
| 04 | `impl-feature` | a settings panel whose exact 7-file pattern already exists in-repo (`showCostCenterAsSubsidiary`) — following it faithfully, deciding nothing |
| **05 · 08 · 09** | **`impl-metronic`** | 🔴 **the phase-16 lesson, `PROMPTS.md` §۲.** These read as "swap one call for a hook, 30/18/18 times" and are not: a `ColumnDef[]` built outside the component body cannot call a hook, a `useMemo` factory can, a print surface must take the *print* scope not the screen scope, and a receipt is a Metronic layout where a unit label changes column width. That is a pile of small judgements, not one decision — exactly the shape that burned 1168 messages on Sonnet and finished on Opus. POS (7 files, the live till), periods/returns/shifts (18 files, financial snapshots) and reports/dashboard (18 files, chart axes + KPI tiles) are the three worst |
| 06 · 07 · 10 | `impl-feature` | same sweep, but the surfaces are conventional list/detail/form screens with ≤12 files each and no chart or print layout in them |
| 11 | `impl-chore` | 8 demo shells + one sample-data file; fully specified, label-only, no judgement — **but it runs with `omitClaudeMd: true`, so its card carries its own repo rules** |
| 12 | `impl-chore` | 7 inline message strings in 4 routes + 2 private duplicate formatters to delete; mechanical once card 03 exists. Same `omitClaudeMd` caveat |
| 13 · 14 | `impl-build` | two 10× unit boundaries, each with an existing test suite that must invert; `types.ts:62-66` records that this project has already shipped this bug once |
| 15 | `impl-build` | rounding/allocation/costing arithmetic with real remainder behaviour — `splitProportional` must still sum exactly to the total after the step defaults move |
| 16 | `impl-build` | 3897 lines of fixture across three files where every money literal *and* every asserted expectation moves together; a mis-scaled expectation reads as a passing test |
| 17 | `impl-verify` | independent live proof; **dispatch with a result file under `$CLAUDE_JOB_DIR/tmp` updated after each row**, and budget one resume (1405/07/29, BZR-M22) |

### Migration owner

**Card [02](./cards/02.md) is the sole owner of the ×۱۰.** No other card multiplies, divides or re-scales a stored value. Card 01 owns column *width* and the new settings column(s) and writes **no** `UPDATE`. Cards 05–11 change *display* only. Card 15 may change a *default constant* (pending OQ-4) but never a stored row. Card 16 rescales **fixtures**, which are not production data.

Applying the migration to a real installation is **not** a card — see **OQ-15**. Nothing in this pack runs against anything but `bazaar_rial_verify`.

> **پاسخ‌های ۰۴، ۱۴۰۵/۰۸/۱۰ (BZR-M27، با AskUserQuestion):**
> **OQ-1 = د)** `Decimal(20,0)` روی همهٔ ستون‌های پولی · **OQ-2 = الف)** همه ×۱۰، دورهٔ بسته هم · **OQ-3 = الف)** `PeriodReopenBackup.payload` دست نخورد (تومان، هش معتبر) · **OQ-4 = الف)** همهٔ پله‌های گرد کردن ×۱۰، ستون‌ها و پیش‌فرض‌های کد · **OQ-5 = الف)** «فاکتور و پرینت» = فیش فروش + برگهٔ چاپ لیبل · **OQ-6** — عین پاسخ: «گرد به نزدیک‌ترین تومان ولی فقط با یک رقم اعشار» ⇒ ریال÷۱۰ با حداکثر یک رقم اعشار (مثلاً «۱٬۲۳۴٫۵ تومان»؛ بخش‌پذیر بر ۱۰ ⇒ بی‌اعشار) · **OQ-7 = الف)** per-organization · **OQ-8** — عین پاسخ: «همه تبدیل به ریال بشوند ولی تنظیم مشاهده تومان در فاکتور و چاپ وجود داشته باشد تا بتوانند مثل قدیم تومان مشاهده کنند ولی ریال ثبت شود» ⇒ داده ریال؛ برای سه نصب موجود تنظیم = **نمایش تومان، دامنه فقط فاکتور/چاپ** (در migration نشانده شود)؛ سازمان تازه = ریال · **OQ-9 = ب)** ورودی به تومان + معادل ریالی زیر فیلد · **OQ-10 = ج)** پیش‌فرض رادیوی واحد import از تنظیم نمایش · **OQ-11 = ب)** همیشه ریال به دستگاه کارتخوان؛ `amountUnit` حذف · **OQ-12 = الف)** دموهای فاز ۲۴ اعداد ×۱۰ + برچسب ریال · **OQ-13 = الف)** دفتر کل/اسناد فاز ۲۴ همیشه ریال، بیرون از تنظیم · **OQ-14 = الف)** ×۱۰ مرز `PostingRule` حذف شود · **OQ-15 = ج)** اجرای production دستی + گزارش dry-run اجباری پیش از `APPLY=1`.
> هیچ پرسش بازی نمانده؛ کارت‌ها پس از ادغام کارت ۲۵ فاز ۱۹ در این شاخه dispatch می‌شوند. معماری باید کارت‌های ۰۱/۰۲ را برای `Decimal` (نه `BigInt`) بازبینی کند.
> **۰۴، ۱۴۰۵/۰۸/۱۰ (پس از پاسخ‌ها):** برداشت OQ-6 تأیید شد («درست است»). و عین پیام: «در تنظیمات اولیه نرم افزار بتوانیم انتخاب کنیم که نمایش فاکتور و چاپ فاکتور را به ریال ببینیم یا تومان ولی محاسبات و ثبت کلا به ریال باشد» ⇒ انتخاب ریال/تومانِ فاکتور و چاپ باید در **تنظیمات اولیهٔ نرم‌افزار** (راه‌اندازی/تنظیمات سازمان) در دسترس باشد؛ محاسبه و ذخیره همیشه ریال. کارت تنظیمات (۰۴) باید این را پوشش دهد — اگر «تنظیمات اولیه» یک ویزارد راه‌اندازی جدا هم دارد، آن‌جا هم بیاید.
