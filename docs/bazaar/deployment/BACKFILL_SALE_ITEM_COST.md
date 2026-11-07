# Runbook — backfill zero-cost sale/return items (card 20, phase 17)

**Script:** `packages/core/database/prisma/bazaar/scripts/backfill-sale-item-cost.ts`

## What it fixes

Before card 18, the POS wrote `InvoiceItem.purchaseUnitCost = Product.purchasePrice ?? 0`,
so every sale of a produced-only good (no `purchasePrice`) was recorded at cost **0**, and
a return of it copied the same 0 onto `SalesReturnItem.purchaseUnitCost`/`StockMove.unitCost`.
Since valuation uses the *latest* inbound costed move, a zero-cost return can still value a
product's whole current stock at 0 today.

The script finds every `InvoiceItem.purchaseUnitCost = 0` on a `CONFIRMED` invoice, looks up
the real cost from the `StockMove` ledger (`valueStockAt` — the app's own valuation function)
at the invoice's `confirmedAt`, and writes it back, cascading onto any
`SalesReturnItem`/`StockMove` that returned that item. Genuinely uncosted items (no inbound
move, or the inbound move itself cost 0 — e.g. a gift) are **left at 0** and listed.

**Prerequisite:** run only after this branch is deployed — card 18 (`5a51b418`) stops new zero-cost rows, and the phase-17 migrations create the `AccountingPeriod`/snapshot tables the refusal check reads.

## Steps (set `BAZAAR_DATABASE_URL` and run with `npx tsx --tsconfig apps/bazaar/tsconfig.json
packages/core/database/prisma/bazaar/scripts/backfill-sale-item-cost.ts`)

1. **Backup first:** `pg_dump -U <user> -h <host> -d bazaar_db -F c -f bazaar_db_pre_card20.dump`
2. **`--report`** (read-only) — read the whole output, especially "blocked"/"ambiguous".
3. If 0 blocked and 0 ambiguous, **`--apply --expect-items <N> --expect-returns <M>`** with
   the exact counts `--report` just printed — it refuses otherwise, so nobody applies blind
   or against a stale report.
4. **Re-run `--report`** — should show 0 fixable rows. A second `--apply` is then a no-op.

## Reading a refusal

If a target row falls inside a `CLOSED` `AccountingPeriod`, or before an existing
`InventoryValuationSnapshot.asOf`, `--apply` refuses the **whole run** (one transaction, no
partial writes) and lists every blocked document with its period/snapshot. Those numbers are
frozen on purpose (ق۷/ق۱۴) — reopen the period first (card 15, `SUPER_ADMIN`-only), then
re-run `--report`/`--apply`.

## Rollback

`pg_restore --clean -d bazaar_db bazaar_db_pre_card20.dump` (or `psql -f` for a plain dump).
Nothing partial to clean up — `--apply` commits everything in one run or nothing.
