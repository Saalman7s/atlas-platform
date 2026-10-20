# Verify environment for cards 15–18 (card 14, 1405/07/28, this station)
DB `bazaar_phase21_verify` on `localhost:15432` (atlas/atlas) — `bazaar_db` and
`bazaar_phase17_verify` (:4105, phase-17) untouched.
**Recreate DB + migrate:**
```bash
docker exec atlas-postgres-dev psql -U atlas -d postgres -c "CREATE DATABASE bazaar_phase21_verify OWNER atlas;"
cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase21_verify" \
  npx prisma migrate deploy --config prisma.config.bazaar.ts
```
**Run the fixture** (idempotent; refuses on any other DB name or an unfinished target quarter):
```bash
cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase21_verify" \
  npx tsx --tsconfig ../../../apps/bazaar/tsconfig.json prisma/bazaar/scripts/phase21-verify-fixture.ts
```
**`apps/bazaar/.env.local`** (no prior file in this worktree to back up; gitignored, never committed):
`BAZAAR_DATABASE_URL=...bazaar_phase21_verify`, `NEXTAUTH_SECRET=<random ≥32 chars>`,
`NEXTAUTH_URL=http://localhost:4106`, `AUTH_TRUST_HOST=true`.
**Start on 4106** (`dev` hardcodes `-p 3007`, `PORT=` is ignored) — left running for cards 15–18:
```bash
pnpm --filter @atlas/bazaar exec next dev -p 4106
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4106/login   # → 200
```
## Logins — password `Phase21Verify#1405`
- A `phase21-verify-a` (featureCapital+featureFixedAssets on): `super-admin@phase21.verify.local`,
  `admin@phase21.verify.local`, `operator@phase21.verify.local`
- B `phase21-verify-b` (featureFixedAssets off, 0 assets): `admin-b@phase21.verify.local`
- C `phase21-verify-c` (featureFixedAssets on, 1 asset): `admin-c@phase21.verify.local`
## Target quarter: ۱۴۰۵ ف۲ (تیر–شهریور), `2026-06-21T20:30Z .. 2026-09-22T20:29:59.999Z`
## Expected sums (org A, printed live by the script): `purchasesValue`=**1,050,000** · production conversion=**200,000** · Σ`ProductionOrder.totalCost`
(strictly >)=**1,250,000** · `periodExpenses`=**300,000** · revenue=**375,000** · PERIOD_END
valuation=**982,135** (55kg, via real `valueStockAt`+`resolveCostBasis` — not the hardcoded-0
trap phase-17's ancestor had).
## Coverage (spec §۵-۴): B→`NO_ASSET_REGISTER` · A/C→`PARTIAL` until all 3 months (۴،۵،۶) have a posted `DepreciationRun`
(cards 15–18 create those, this fixture creates none) · A→`COVERED` once all 3 are posted.
## Per-asset monthly depreciation, org A (via real `monthlyDepreciation()`)
| asset | method/params | ۴ (تیر) | ۵ (مرداد) | ۶ (شهریور) |
|---|---|---|---|---|
| `FA21A-001` یخچال | STRAIGHT_LINE cost=36,000,000 life=3y | 1,000,000 | 1,000,000 | 1,000,000 |
| `FA21A-002` وانت | DECLINING_BALANCE cost=20,000,000 salvage=2,000,000 rate=20% | 333,333 | 333,333 | 333,333 |
| `FA21A-003` بسته‌بندی | STRAIGHT_LINE cost=15,000,000 life=2y prior=3,000,000 start=۱۴۰۵/۵ | 0 | 625,000 | 625,000 |
Hand-check: 36M÷36mo=1,000,000; 20M×20%÷12=333,333 (same all year, rate on book value at start
of jalali year); (15M−0)÷24=625,000, zero before its ۵ start (prior only lowers book value, not
the start month). Org A 3-month total if `COVERED`: **5,249,999** (= 1,333,333 + 1,958,333 + 1,958,333; was misprinted 5,916,999 — the table and card 16's live runs agree, BZR-M20). `FA21C-001` ترازو (org C,
STRAIGHT_LINE cost=10,000,000 life=5y start=۱۴۰۵/۱): 166,667/mo, due all 3 months — posting only
one reaches `PARTIAL`.
