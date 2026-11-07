# کارت ۰۱ — نتایج اجرا

**وضعیت: done.**

## Gate

```
git log --oneline | grep -iE 'کارت ۲۵|کارت 24c'
```
→ هر دو کارت لندشده‌اند (`45632d04`/`f65761ff` کارت ۲۵، `3a74493b` کارت 24c).
آخرین migration پیش از کارت ۰۱: `20261027000000_sales_return_item_supplier_optional` —
زیر `20261101000000`، پس renumbering لازم نشد.

## ۹۲ ستون `ALTER COLUMN`، گروه‌بندی به‌ازای جدول

| model | columns | n |
|---|---|---|
| `AccountingPeriod` | openingInventoryValue, purchasesValue, closingInventoryValue, cogs, revenue, grossProfit, periodExpenses, netProfit, operatingProfit, nonOperatingIncome, nonOperatingExpense, depreciationExpense, wastageExpense | 13 |
| `AssetDisposal` | proceeds, bookValueAtDisposal, result | 3 |
| `CapitalMove` | amount | 1 |
| `Category` | pricingThreshold, pricingStepBelow, pricingStepAtOrAbove | 3 |
| `DepreciationEntry` | amount, openingBookValue, closingBookValue | 3 |
| `DepreciationRun` | totalAmount | 1 |
| `ExpenseAllocation` | amount | 1 |
| `ExpenseDoc` | amount | 1 |
| `FixedAsset` | cost, salvageValue, priorAccumulatedDepreciation | 3 |
| `ImportBatchItem` | unitPrice, amount, discountAmount, netAmount | 4 |
| `InventoryValuationLine` | unitCost, value | 2 |
| `InventoryValuationSnapshot` | totalValue | 1 |
| `Invoice` | subtotal, discount, total, customerAmount, discountAmount, eligibleAmount, sponsorAmount | 7 |
| `InvoiceItem` | unitPrice, lineTotal, purchaseUnitCost, discountAmount | 4 |
| `Organization` | cashRoundingStep, pricingThreshold, pricingStepBelow, pricingStepAtOrAbove | 4 |
| `Payment` | amount | 1 |
| `PaymentOut` | amount | 1 |
| `PriceCampaign` | roundStep, charmDelta | 2 |
| `Product` | price, purchasePrice, currentUnitCost | 3 |
| `ProductionInput` | unitCost, amount | 2 |
| `ProductionOrder` | totalCost, outputUnitCost | 2 |
| `ProfitDistribution` | weightedCapital, managementAmount, capitalAmount, total, lossRecoveryAmount | 5 |
| `PurchaseInvoice` | subtotal, discount, total | 3 |
| `PurchaseInvoiceItem` | unitPrice, amount, discountAmount, netAmount, allocatedExpense, landedUnitCost | 6 |
| `SalesReturn` | refundCustomer, refundSponsor, reversedDiscount, eligibleAmount, totalAmount | 5 |
| `SalesReturnItem` | unitPrice, lineTotal, purchaseUnitCost, discountAmount | 4 |
| `Shift` | openingCash, countedCash, expectedCash, difference | 4 |
| `SponsorAgreement` | ceilingPerPerson | 1 |
| `SponsorBeneficiary` | usedCeiling | 1 |
| `StockMove` | unitCost | 1 |
| **total** | | **92** |

`grep -c 'ALTER COLUMN' .../20261101000000_rial_widen_money_columns/migration.sql` → **92**.

List matches `../PACK.md` §Inventory A exactly, column-for-column and table-for-table.
No model changed by the phase-19 merge needed widening beyond what the pack already
listed (card 24/24b/24c only touched `supplierId` nullability, not a money column).

## `// تومان` comment count — before/after

- Before: **18** occurrences of `// تومان` in `schema.prisma`.
- After: **1** occurrence remains.
- Dropped: **17** — exactly the 17 field-trailing `// تومان` comments across
  `Product`, `Invoice`, `SponsorAgreement`, `InvoiceItem`, `Payment`, `StockMove`,
  `PurchaseInvoice`, `PurchaseInvoiceItem` (one line each converted to `// ریال`, or
  dropped where the field had no trailing unit comment).
- The 1 remaining hit (`model JournalEntry` header, "... مدل‌های عملیاتی امروز Int //
  تومان ...") is a multi-line **historical prose comment**, not a field-trailing
  comment on a money column — left untouched; see Deviations below.

## Migration

Directory: `packages/core/database/prisma/bazaar/migrations/20261101000000_rial_widen_money_columns/`

Generated with `prisma migrate dev --config prisma.config.bazaar.ts --create-only
--name rial_widen_money_columns` against `bazaar_rial_verify` (seeded to the
pre-card-01 state via `migrate deploy` first), then hand-edited:

1. Removed 3 spurious `DropForeignKey`/`AddForeignKey` pairs on `Product`,
   `InvoiceItem`, `SalesReturnItem` (`supplierId` FK) that Prisma's diff engine
   emitted as an unrelated side effect of altering other columns on those same
   tables — dropping and recreating the *identical* constraint is a no-op, and
   those columns are owned by phase-19 cards 24/24b/24c, not this card.
2. Removed the redundant `SET DEFAULT n` clause Prisma paired with every
   `SET DATA TYPE DECIMAL(20,0)` on columns that already have `@default(...)`.
   Verified empirically (`CREATE TABLE ... DEFAULT 0; ALTER COLUMN ... TYPE
   numeric(20,0);` then `\d`) that Postgres carries the literal default through
   an `integer → numeric(20,0)` type change automatically — no separate
   `SET DEFAULT` needed. This is also what brought the `ALTER COLUMN` count down
   to exactly 92 (one line per column, matching the card's DDL example).
3. Renamed the generated directory from Prisma's own timestamp
   (`20261101191011_...`) to the card-mandated `20261101000000_...`.
4. Added a Persian header comment recording scope and the two edits above,
   matching the repo convention (`20261025000000_product_supplier_optional/migration.sql`
   has the same kind of header).

Verified by `psql` after `prisma migrate deploy` against `bazaar_rial_verify`
(created fresh for this card, not pre-existing — see command below):

- `\d "AccountingPeriod"` → 13 `numeric(20,0)` columns.
- `\d "JournalLine"` → `debit`/`credit` still `bigint`, `exchangeRate`/`foreignAmount`
  still `numeric(20,6)`/`numeric(20,4)` — unchanged.
- `\d "Organization"` → `displayTomanInsteadOfRial boolean default false`,
  `tomanDisplayScope "TomanDisplayScope" default 'INVOICE_AND_PRINT'`.
- `\d "CardReaderTerminal"` → `amountUnit "MoneyUnit" default 'RIAL'` — still exists
  (card 13 removes it later, pending PMO's NQ-4 confirmation).

```bash
docker exec atlas-postgres-dev psql -U atlas -d postgres -c "CREATE DATABASE bazaar_rial_verify OWNER atlas;"
cd packages/core/database
BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_rial_verify" npx prisma migrate deploy --config prisma.config.bazaar.ts
```

## Acceptance — exact commands run

```bash
cd packages/core/database && npx prisma validate --config prisma.config.bazaar.ts
# → "The schema at prisma/bazaar/schema.prisma is valid 🚀"

diff prisma/bazaar/schema.prisma ../../../apps/bazaar/prisma/schema.prisma
# → empty

grep -c 'ALTER COLUMN' prisma/bazaar/migrations/20261101000000_rial_widen_money_columns/migration.sql
# → 92

BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_rial_verify" npx prisma migrate deploy --config prisma.config.bazaar.ts
# → "All migrations have been successfully applied."

docker exec atlas-postgres-dev psql -U atlas -d bazaar_rial_verify -c '\d "AccountingPeriod"' | grep -c 'numeric(20,0)'
# → 13

docker exec atlas-postgres-dev psql -U atlas -d bazaar_rial_verify -c '\d "JournalLine"' | grep -E 'debit|credit|exchangeRate|foreignAmount'
# → debit bigint · credit bigint · exchangeRate numeric(20,6) · foreignAmount numeric(20,4)

docker exec atlas-postgres-dev psql -U atlas -d bazaar_rial_verify -c '\d "Organization"' | grep -iE 'displayToman|tomanDisplayScope'
# → both columns present with the specified defaults

docker exec atlas-postgres-dev psql -U atlas -d bazaar_rial_verify -c '\d "CardReaderTerminal"' | grep amountUnit
# → amountUnit "MoneyUnit" default 'RIAL' — still present

pnpm --filter @atlas/database db:generate:bazaar
# → "Generated Prisma Client (v7.8.0) to ./../../../node_modules/@prisma/bazaar-client"
```

All pass.

## Deviations & improvements

1. **Generated the migration via `prisma migrate dev --create-only` against a real
   DB instead of hand-writing 92 `ALTER TABLE` blocks.** Safer and matches the
   repo's documented workflow (`docs/core/DATABASE_MIGRATIONS.md` "روش ۱"/"روش ۲").
   Hand-edited afterward only to strip the two kinds of noise Prisma's diff
   introduced (see Migration section above) — both verified empirically before
   removing, not assumed.
2. **Fixed two now-false inline design comments** while touching their lines
   anyway, instead of leaving a contradiction next to the new type:
   - `Product.price` comment said "تومان — عمداً Int نه Decimal" (intentionally
     Int, not Decimal) — now literally false since this card makes it `Decimal`.
     Rewritten to "ریال — قیمت فروش".
   - The purchasing-section banner above `enum PurchaseInvoiceStatus` said
     "⚠️ همهٔ مبالغ `Int` تومان‌اند، نه Decimal" — rewritten to record the card-01
     change with a date, rather than deleted, so the history stays legible.
3. **Left one stale comment untouched, flagged instead of fixed**: the
   `model JournalEntry` header's 3-line wrapped sentence contrasting JournalEntry's
   `BigInt`/rial with "بقیهٔ bazaar (Invoice و مدل‌های عملیاتی امروز Int // تومان)"
   is now imprecise (those models are `Decimal`/ریال after this card, not
   `Int`/تومان) — but rewriting a wrapped multi-line Persian sentence correctly
   felt riskier than it was worth for a historical-rationale comment outside this
   card's explicit scope (the card's rule is about *field-trailing* `// تومان`
   comments, not prose). Whoever next edits `JournalEntry`'s header should update
   it; noting it here so it isn't lost.
4. Similarly **did not touch** the broader "تومان" prose inside `Organization`'s
   `cashRoundingStep` doc comment ("گرد کردن مبلغ دریافتی نقدی به نزدیک‌ترین مضرب
   (تومان)... زیر ۱۰۰۰ تومان خرد نمی‌دهد") — out of the card's literal
   `// تومان`-trailing-comment scope, and not safe to silently fold into the
   92-column sweep without the architect/card-02 session deciding whether that
   comment belongs to this card or to whichever card documents the ×۱۰ rationale.
5. No `UPDATE` **statement** anywhere in the migration — `grep -iw 'UPDATE' migration.sql`
   only matches the word inside two of my own header-comment sentences ("هیچ
   `UPDATE` این‌جا نیست", "کارت ۰۲ با `UPDATE` می‌نویسد"), never a SQL `UPDATE`
   clause. Verified by eye: every statement in the file is `CREATE TYPE`,
   `ALTER TABLE ... ALTER COLUMN`, or `ALTER TABLE ... ADD COLUMN`.

## Needed outside my paths

Nothing. All edits stayed inside the three owned paths (both schema copies, one
new migration directory).
