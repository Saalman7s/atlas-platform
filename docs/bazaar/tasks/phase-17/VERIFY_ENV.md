# Verify environment for card 13 (built by card 13f, 1405/07/25, this station)
Separate DB `bazaar_phase17_verify` on `localhost:15432` (atlas/atlas) — `bazaar_db` untouched.

**Recreate DB + migrate:**
```bash
docker exec atlas-postgres-dev psql -U atlas -d postgres -c "CREATE DATABASE bazaar_phase17_verify OWNER atlas;"
cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase17_verify" \
  npx prisma migrate deploy --config prisma.config.bazaar.ts
```
**Run the fixture** (idempotent — safe to re-run; refuses on any DB name but the one above).
`--tsconfig` is required: the script imports real `apps/bazaar/lib/*` by relative path, which
needs bazaar's own `@/*` alias. Prints org ids, users, target quarter, expected sums every run.
```bash
cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase17_verify" \
  npx tsx --tsconfig ../../../apps/bazaar/tsconfig.json prisma/bazaar/scripts/phase17-verify-fixture.ts
```
**Start the app on 4105** — `apps/bazaar/package.json`'s `dev` hardcodes `-p 3007`, so
`PORT=4105 pnpm dev:bazaar` does **not** change the port:
```bash
pnpm --filter @atlas/bazaar exec next dev -p 4105
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4105/login   # → 200
```
## Logins — password `Phase17Verify#1405` for all
- org A (featureCapital on): `super-admin@phase17.verify.local` SUPER_ADMIN,
  `admin@phase17.verify.local` ADMIN, `operator@phase17.verify.local` OPERATOR
- org B (featureCapital off): `admin-b@phase17.verify.local` ADMIN
## Target quarter and expected sums (org A, printed live by the script)
Target **۱۴۰۵ فصل ۱** (2026-03-20T20:30Z .. 2026-06-21T20:29:59.999Z); following quarter for
chain rows is ۱۴۰۵ فصل ۲ (ends 2026-09-22) — both already past on this station.
- `purchasesValue` (Σ netAmount+allocatedExpense, confirmed): **1,050,000**
- production conversion (Σ ExpenseAllocation, confirmed orders): **200,000**
- Σ `ProductionOrder.totalCost` (must be strictly greater, ق۱): **1,250,000**
- `periodExpenses` (PERIOD_COST): **300,000**
- revenue (confirmed invoices − confirmed returns): **375,000** (one `DRAFT` `VRFY-PI-2`, 30kg,
  ≤ quarter end, stays unconfirmed for card 13 row 3; no `AccountingPeriod`/snapshot exist yet)
- expected PERIOD_END valuation of ۱۴۰۵ ف۱, org A (card 13g): **982,135** — 55kg روغن زرد
  (70 produced − 20 sold + 5 returned) × ۱۷,۸۵۷, via real `valueStockAt`, printed live. Card
  13g replaced hardcoded `purchaseUnitCost: 0` on sale/return items with `resolveCostBasis`
  (`lib/pricing/pricing-settings.ts`) — RETURN's `StockMove.unitCost` no longer `0`, no longer
  zeroing this (card ۱۶'s diagnosis). org B's one item stays `0` — productC genuinely has none.
