# Verify environment for card 13 (built by card 13f, 1405/07/25, this station)
Separate DB `bazaar_phase17_verify` on `localhost:15432` (atlas/atlas) — `bazaar_db` untouched.

**Recreate DB + migrate:**
```bash
docker exec atlas-postgres-dev psql -U atlas -d postgres -c "CREATE DATABASE bazaar_phase17_verify OWNER atlas;"
cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase17_verify" \
  npx prisma migrate deploy --config prisma.config.bazaar.ts
```
**Run the fixture** (idempotent — safe to re-run; refuses on any DB name but the one above).
`--tsconfig` is required: the script calls real `apps/bazaar/lib/*` logic by relative path, and
those files use the `@/*` alias — only resolves with bazaar's own tsconfig. Prints org ids, user
emails/roles, target quarter and expected sums every run.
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
- `super-admin@phase17.verify.local` — SUPER_ADMIN, org A (featureCapital on)
- `admin@phase17.verify.local` — ADMIN, org A
- `operator@phase17.verify.local` — OPERATOR, org A
- `admin-b@phase17.verify.local` — ADMIN, org B (featureCapital off)
## Target quarter and expected sums (org A, printed live by the script)
Target **۱۴۰۵ فصل ۱** (2026-03-20T20:30Z .. 2026-06-21T20:29:59.999Z); following quarter for
chain rows is ۱۴۰۵ فصل ۲ (ends 2026-09-22) — both already past on this station.
- `purchasesValue` (Σ netAmount+allocatedExpense, confirmed): **1,050,000**
- production conversion (Σ ExpenseAllocation, confirmed orders): **200,000**
- Σ `ProductionOrder.totalCost` (must be strictly greater, ق۱): **1,250,000**
- `periodExpenses` (PERIOD_COST): **300,000**
- revenue (confirmed invoices − confirmed returns): **375,000**
One `DRAFT` `PurchaseInvoice` (`VRFY-PI-2`, 30kg) dated ≤ quarter end stays unconfirmed for card
13 row 3. No `AccountingPeriod`/`InventoryValuationSnapshot` exist — card 13 creates those.
