# Verify environment for cards 02–18d (card 19, 1405/08/05; revised card 19b, 1405/08/05)

Copies `../phase-21/VERIFY_ENV.md` section for section, adapted for phase 19's own DB,
fixture and port. DB `bazaar_phase19_verify` on `localhost:15432` (container name
**`atlas-postgres-dev`** — found live with `docker ps`, per the BZR-M25 addendum; do not
assume the name, confirm it on this station before running the commands below).
`bazaar_db`, `bazaar_phase17_verify` (:4105, phase-17) and `bazaar_phase21_verify` (:4106,
phase-21) are untouched by this fixture — the script's own DB-name guard refuses to run
against any of them (verified below).

🔴 **Card 19b revision (1405/08/05):** the first version of this fixture put the CLOSED
period on org A. That blocked *every* live write on org A — card 21 row ۳'s stock count
and all of card 22's resolutions would have hit 409/`CHOICE_REQUIRED`, with no way out
short of reopening (org A's own next period hadn't started either). The period layout
below moves the CLOSED/OPEN-not-started pair to **org C** and gives org A a plain **OPEN**
period instead — see "Periods" further down for the full reasoning.

## Recreate DB + migrate

```bash
docker exec atlas-postgres-dev psql -U atlas -d postgres -c "CREATE DATABASE bazaar_phase19_verify OWNER atlas;"
cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase19_verify" \
  npx prisma migrate deploy --config prisma.config.bazaar.ts
```

Measured this run: ends with `All migrations have been successfully applied.`, including
`20261024000000_phase19_inventory_discrepancy` (card 01's migration).

## Run the fixture (idempotent; refuses on any other DB name)

```bash
cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase19_verify" \
  npx tsx --tsconfig ../../../apps/bazaar/tsconfig.json prisma/bazaar/scripts/phase19-verify-fixture.ts
```

Measured this run twice in a row: **byte-identical printed figure block both times**
(`diff` of the two runs' stdout — empty). Pointed at `bazaar_phase21_verify` instead:
refuses immediately with a non-zero exit code (`1`) and never opens a transaction:

```
🔴 رد شد: BAZAAR_DATABASE_URL به دیتابیس «bazaar_phase21_verify» اشاره می‌کند، نه «bazaar_phase19_verify».
   این اسکریپت فقط روی دیتابیس تستی phase19-verify اجازهٔ نوشتن دارد — bazaar_db، bazaar_phase17_verify و bazaar_phase21_verify دست‌نخورده می‌مانند.
```

## `apps/bazaar/.env.local`

No `.env.local` exists in this worktree (`.claude/worktrees/bzr-m24/apps/bazaar/` — fresh
worktree, nothing to back up, nothing committed). **Do not create one** — it would be read
by any other `next dev` started from this same worktree later. Pass the four variables on
the command line instead (`@next/env` only fills keys not already in `process.env`, so an
inline override always wins and a later `.env.local` would not conflict with this launch):

```bash
BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase19_verify" \
  NEXTAUTH_URL="http://localhost:4107" \
  NEXTAUTH_SECRET="dev-secret-change-in-prod-32chars!!" \
  AUTH_TRUST_HOST=true \
  pnpm --filter @atlas/bazaar exec next dev -p 4107
```

(`NEXTAUTH_SECRET` value copied from the repo-root `.env.development.example` — ≥32 chars,
dev-only, already the convention this monorepo documents; not a real secret.)

## Status check (card 19's `pass:` line)

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4107/login   # → 200
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4105/login   # :4105, unmodified
```

Measured 1405/08/05, this station: **`:4107` → `200`**. **`:4105` → connection refused**
(`ss -ltn` shows nothing listening on `:4105` or `:4106` right now) — this is the station's
own state, not something this card touched: this session never started, stopped, or
reconfigured any process on `:4105`/`:4106`, and `ss -ltn` was checked both before and
after the `:4107` launch above with no change to those two ports. Whoever next needs
`:4105` serving phase-17 data will need to start it themselves from worktree `bzr-m19` —
that worktree and its dev server are explicitly out of scope for this card.

`:4107` is left **running** for cards 20–23 — the actual `next dev` process PID is
**`4027813`** (its parent `pnpm exec` is `4027801`, backgrounded shell wrapper `4027800`;
`pgrep -af 'next dev -p 4107'` finds all three). Log at `/tmp/bazaar-4107.log` on this
station.

## Logins — password `Phase19Verify#1405`

- A `phase19-verify-a` (the full case — every `must:` item in card 19 lives here):
  `admin@phase19.verify.local` (role `ADMIN` — "manager": can toggle freebie lines, resolve
  discrepancies, approve PURCHASE_INVOICE_ERROR corrections), `operator@phase19.verify.local`
  (role `OPERATOR` — "operator": cannot toggle freebie, cannot resolve discrepancies — پ۷ الف)
- B `phase19-verify-b` ("a quiet control that no card writes to" — PACK.md ownership table):
  one confirmed purchase + one confirmed sale, **zero** discrepancies, ever —
  `admin-b@phase19.verify.local`
- C `phase19-verify-c` (second org, for isolation checks — org A's discrepancy list/counter
  must never leak into this one; **also carries the CLOSED/OPEN-not-started period pair
  and its own OPEN discrepancy as of card 19b**, see "Periods" below):
  `admin-c@phase19.verify.local`

## Printed figure block (verbatim, from the run above — pasted per card 19's `pass:` line)

```
═══════════════════════ خلاصهٔ فیکسچر فاز ۱۹ — برای چسباندن در VERIFY_ENV.md ═══════════════════════
organization A: آوین آزمایشی — فیکسچر فاز ۱۹ (A، پرونده کامل)  id=ac369c4a-7995-4259-9bc9-9fa0e8d06bda  slug=phase19-verify-a
organization B (کنترل): نمونهٔ بی‌دخالت — فیکسچر فاز ۱۹ (B، کنترل)  id=a23a8a2f-316c-4738-a3d1-c45f111dcd84  slug=phase19-verify-b
organization C (ایزوله): نمونهٔ ایزولهٔ دوم — فیکسچر فاز ۱۹ (C)  id=84a1497a-ae06-41c2-a219-868446accc98  slug=phase19-verify-c
users (رمز مشترک Phase19Verify#1405):
  admin@phase19.verify.local  role=ADMIN (مدیر)  org=A
  operator@phase19.verify.local  role=OPERATOR (اپراتور)  org=A
  admin-b@phase19.verify.local  role=ADMIN  org=B
  admin-c@phase19.verify.local  role=ADMIN  org=C

پ۱۳/OQ-1 — محصول دو-محموله‌ای «شیر خام آزمایشی» (VF19A-00001):
  qty فعلی = 47
  میانگین متحرک دائمی (OQ-1 ج، امروز) unitCost=11333  value=532,651
  آخرین بهای ورودی × کل موجودی (روش امروز پیش از پ۱۳) unitCost=14000  value=658,000

products (سازمان A):
  VF19A-00001  شیر خام آزمایشی (فیکسچر ف۱۹، دو محموله)  id=280b64ed-f23d-4114-896b-7238ca23f803  stockQty=47
  VF19A-00002  پودر پروتئین آزمایشی (فیکسچر ف۱۹، ورودی تولید ۱)  id=9ee1af34-397a-4272-a444-7a4d28265729  stockQty=-30
  VF19A-00003  طعم‌دهندهٔ آزمایشی (فیکسچر ف۱۹، ورودی تولید ۲، فاکتورش حمل دارد)  id=019487a3-684e-4913-b666-5fdf03be55ea  stockQty=-40
  VF19A-00004  دوغ تولیدی آزمایشی (فیکسچر ف۱۹، خروجی تولید)  id=1e14b6b6-2fbf-443d-a782-93d5b454a0e0  stockQty=70
  VF19A-00005  پنیر آزمایشی (فیکسچر ف۱۹، موجودی منفی)  id=b48543e3-9b07-45b7-b9e8-bab65c7088c8  stockQty=-7
  VF19A-00006  کشک آزمایشی (فیکسچر ف۱۹، کسری شمارش)  id=130286db-820e-406a-889a-68108d5e4cf2  stockQty=10

supplier balance (سازمان A، تأمین‌کنندهٔ مشترک همهٔ فاکتورها):
  supplierId=64c8e65d-916e-4e9b-b7c2-c8e938b60bad  Σtotal=950,000  Σpaid=920,000  مانده=30,000

inventory discrepancies (سازمان A):
  id=10be9f0c-1928-4bc2-944c-64e023489eed  source=PRODUCTION_SHORTAGE  product=VF19A-00003  qty=40  status=OPEN
  id=2207f78c-c655-444a-a302-a501d711519d  source=PRODUCTION_SHORTAGE  product=VF19A-00002  qty=30  status=OPEN
  id=a7c21d1d-5d5e-4cca-a0f6-6da1db751f89  source=STOCK_COUNT  product=VF19A-00006  qty=5  status=RESOLVED  resolvedAs=WASTAGE  expenseDocId=4d5fe559-410a-4617-abbf-0be26d85aa3a
  جمع: 3 ردیف، 2 باز (OPEN) — کارت ۲۱ ردیف ۵ باید روی دورهٔ OPEN همین سازمان preflight بستن را بزند و OPEN_INVENTORY_DISCREPANCY (کارت ۱۴) را ببیند

inventory discrepancies (سازمان C):
  id=194c7920-14aa-4d28-b7c3-b1fa234994d6  source=STOCK_COUNT  product=6fbbceda-6773-4f4d-a7cc-fa1a68877b90  qty=5  status=OPEN
  جمع: 1 ردیف، 1 باز (OPEN) — برای CHOICE_REQUIRED/REOPEN_REQUIRED/OPEN_PERIOD_NOT_STARTED روی این سازمان

راهنمای کارت‌های ۲۱–۲۳ — کدام مغایرت برای کدام نوع نتیجه:
  PURCHASE_INVOICE_ERROR (correctedUnitPrice): discrepancy از productX ← purchaseInvoiceId=f9d2fb0a-97e8-417e-a7e1-ffe169831562 purchaseInvoiceItemId=0799a339-89db-49cc-b7a7-ee8dd74077d5
  SUPPLIER_FREEBIE (OQ-7=ج، حمل سرشکن مجدد): discrepancy از productY ← purchaseInvoiceId=15f4794b-d0aa-4ffa-9924-0aafd17e0d61 (فاکتور حمل دارد و ماندهٔ باز هم همین است)

freebie sale line (OQ-5=ب، کارت‌های ۱۷/۱۸b/۱۸d):
  تعداد قلم اشانتیون=1  Σqty اشانتیون=3

periods (سازمان A) — کارت 19b: فقط دورهٔ جاری، OPEN، بدون هیچ دورهٔ CLOSED:
  OPEN (فصل جاری): id=39f9bc89-3575-41ce-b523-54013f92677e  ۱۴۰۵ ف۳  status=OPEN  [2026-09-22T20:30:00.000Z .. 2026-12-21T20:29:59.999Z]

periods (سازمان C) — کارت 19b: دورهٔ بسته منتقل‌شده به اینجا:
  CLOSED حاوی «الان»: id=000c305c-0c05-4546-8161-036b6fc761b1  ۱۴۰۵ ف۳  [2026-09-22T20:30:00.000Z .. 2026-12-21T20:29:59.999Z]
  OPEN هنوز شروع‌نشده (فصل بعد): id=cfaf35b2-87dc-4943-af46-9235ca1ccfd9  ۱۴۰۵ ف۴  [2026-12-21T20:30:00.000Z .. 2027-03-20T20:29:59.999Z]
═══════════════════════════════════════════════════════════════════════════════════
```

`6fbbceda-6773-4f4d-a7cc-fa1a68877b90` (org C's discrepancy product) is `VF19C-00001`
(چسب نواری آزمایشی) — the script prints the raw `productId` for org C's single row
rather than resolving it to a SKU (unlike org A's table, which joins against a product
map); noted here since that join wasn't worth adding for one row.

(The three period rows above — org A's `OPEN` one and org C's `CLOSED`+`OPEN` pair — will
keep advancing a quarter every three months as the station's real clock moves on; they are
computed from `jalaliQuarterOf(new Date())` each run, by design: the card asked for a
CLOSED period whose window contains "now", not a fixed calendar date. If this is re-run
much later than 1405/08, re-paste this block.)

## What the پ۱۳/OQ-1 numbers above prove (ق۵ pack)

`bazaar_phase21_verify` and the live `bazaar_db` both measured **zero** products with two
differently-costed inbound lots (PACK.md ق۵) — meaning the پ۱۳ change was unprovable on
any pre-existing database. `VF19A-00001` above is built specifically to close that gap:
40 units @10,000 then 20 units @14,000, never consumed by anything (no production input,
no stock count) so the comparison is clean. On *this* fixture, پ۱۳ moves:

- **today's live number**, before پ۱۳: `unitCost=14,000` (last costed inbound) ×
  `qty=47` → **658,000**
- **after پ۱۳ (OQ-1 = ج, moving average)**: `unitCost=11,333` × `qty=47` → **532,651**
- delta: **−125,349** on this one product's valuation line — exactly the kind of number
  card 23 needs to compare against a number the script itself produced, not a hand
  computation.

This also moves `closingInventoryValue`/`cogs`/`grossProfit`/`operatingProfit`/`netProfit`
on org A's own `AccountingPeriod` row — which is **OPEN** (see next section), so it carries
no frozen snapshot either; the comparison card 23 needs is the live `/inventory` valuation
and the valuation preview, same as before card 19b moved the CLOSED period off org A.

## Periods — card 19b: OPEN on org A, CLOSED-containing-now + OPEN-not-yet-started on org C

**Card 19 (first version) put a CLOSED period on org A.** That blocked every live write on
org A: card 21 row ۳'s stock count and all of card 22's resolutions would hit 409 or
`CHOICE_REQUIRED` immediately, and because org A's *next* period also hadn't started,
`periodChoice: CURRENT_PERIOD` would hit `OPEN_PERIOD_NOT_STARTED` too — the only way
through was reopening, which defeats the point of leaving org A as the "do the rest of the
live resolution work here" org. **Card 19b (1405/08/05) moves the CLOSED/OPEN-not-started
pair to org C** and gives org A a single plain **OPEN** period instead:

- **org A**: one `AccountingPeriod` row, the jalali quarter containing "now" at fixture-run
  time, `status: OPEN`. No CLOSED period anywhere in org A. Card 21 row ۵ (preflight-close
  must see `OPEN_INVENTORY_DISCREPANCY`) runs its close attempt against *this* row — org
  A's 2 `OPEN` discrepancies (below) are exactly what `preflightBlocksClose` (card 14)
  reads.
- **org C**: two `AccountingPeriod` rows, same pair card 19's first version built —
  current quarter `CLOSED`, next quarter `OPEN` with a future `startDate` (not started) —
  **plus one `OPEN` `STOCK_COUNT` discrepancy of its own** (built the same way as org A's,
  before either period row exists, so `assertPeriodOpen` has nothing to check against yet).

Both period sets are written **directly via Prisma**, not through the live
`closePeriod()`/`POST /api/periods` flow — same reason as before: `preflightBlocksClose`
would correctly refuse to close a period with an `OPEN` discrepancy still inside its window
(`OPEN_DISCREPANCY` is an unackable `blocker`, پ۸ الف), and each org's discrepancy is built
*before* its period rows exist, modeling a financial manager who closed ف۳ on day one
(ق۱۲ pack: nothing stops that) before any of this fixture's own shortages/counts existed.

**Consequence for card 21/22:** neither org's period row went through `closePeriod()`, so
the P&L snapshot columns (`openingInventoryValue`, `cogs`, `revenue`, …) are `0` on both —
don't read them as real numbers; the figures card 23 needs come from the live valuation
printed above. What *is* real and testable, now split by org:

- **org A** (`OPEN` period): a live stock count (card 21 row ۳) and all of card 22's
  resolutions succeed normally — no `assertPeriodOpen` rejection. A close attempt on this
  period (card 21 row ۵) must return the `OPEN_INVENTORY_DISCREPANCY` blocker.
- **org C** (`CLOSED` containing now + `OPEN` not started): `POST
  /api/inventory/discrepancies/:id/resolve` on its one `OPEN` discrepancy hits
  `choice-required` with no `periodChoice`, `reopen-required` with
  `periodChoice: REOPEN`, and `OPEN_PERIOD_NOT_STARTED` (409) with
  `periodChoice: CURRENT_PERIOD` — all three, card 13/13b, on the **same** org, live.

**How to reach `OPEN_PERIOD_IN_PAST` (the 13c addendum's symmetric case — older period
reopened while the natural next one stays CLOSED):** still not seeded by this fixture —
doing it on org C (now the natural home for it) would need a third, older period row and
picking an arbitrary "how old" the card did not settle. To produce it live, on org C:

```bash
# 1. Create one more period, OLDER than org C's CLOSED one above (e.g. last quarter):
curl -s -X POST http://localhost:4107/api/periods -H 'Content-Type: application/json' \
  -b '<org-C admin session cookie>' -d '{"jalaliYear": 1405, "quarter": 2}'
# 2. Close it immediately (no discrepancies reference its window, so this one *can*
#    go through the real close route):
curl -s -X POST http://localhost:4107/api/periods/<that period id>/close -b '<org-C admin cookie>'
# 3. Reopen it (SUPER_ADMIN only, per phase-17 step 5) — checkReopenPreconditions only
#    *warns* on LATER_PERIOD_CLOSED (org C's ف۳ row above staying CLOSED), it does not block:
curl -s -X POST http://localhost:4107/api/periods/<that period id>/reopen -b '<org-C super-admin cookie>' \
  -d '{"acknowledgeWarnings": ["LATER_PERIOD_CLOSED"]}'
```

After step 3, `latestOpenPeriod` (resolution-period.ts) is that older, now-reopened ف۲ on
org C — its `endDate` is before "now" → `decideResolutionPeriod` returns
`open-period-in-past` the next time someone resolves org C's discrepancy with
`periodChoice: CURRENT_PERIOD`. Note org C only has an `ADMIN`, no `SUPER_ADMIN` — step 3
needs a `SUPER_ADMIN` session from elsewhere, or this fixture needs a `SUPER_ADMIN` added
to org C first (not done here — the card didn't ask for one, and step 3 above is already a
documented manual recipe, not something cards 21–23 need pre-built).

## Discrepancies left for cards 21–23 to resolve live

Org A: two **OPEN**, one already **RESOLVED** (so card 08b's guard is observable
immediately, without card 21/22 needing to create it first). Org C: one **OPEN** (card
19b), on the org that carries the CLOSED period.

| org | discrepancy | source | product | qty | status | use it for |
|---|---|---|---|---|---|---|
| A | `10be9f0c-1928-4bc2-944c-64e023489eed` | `PRODUCTION_SHORTAGE` | `VF19A-00003` (productY) | 40 | `OPEN` | `SUPPLIER_FREEBIE` — `purchaseInvoiceId=15f4794b-d0aa-4ffa-9924-0aafd17e0d61` (`VF19A-PI-4`, has freight allocated **and** is the supplier's open-balance invoice — appending the freebie line here re-splits real freight, card 10/10c). Org A's period is `OPEN`, so this resolves normally, no `periodChoice` needed |
| A | `2207f78c-c655-444a-a302-a501d711519d` | `PRODUCTION_SHORTAGE` | `VF19A-00002` (productX) | 30 | `OPEN` | `PURCHASE_INVOICE_ERROR` — `purchaseInvoiceId=f9d2fb0a-97e8-417e-a7e1-ffe169831562`, `purchaseInvoiceItemId=0799a339-89db-49cc-b7a7-ee8dd74077d5` (`VF19A-PI-3`), `correctedUnitPrice`. Also card 21 row ۵'s target: attempt `POST /api/periods/<org-A-period-id>/close` and expect the `OPEN_INVENTORY_DISCREPANCY` blocker while this row (and the one above) stay `OPEN` |
| A | `a7c21d1d-5d5e-4cca-a0f6-6da1db751f89` | `STOCK_COUNT` | `VF19A-00006` (productCount) | 5 | `RESOLVED` (`WASTAGE`) | its `expenseDocId=4d5fe559-410a-4617-abbf-0be26d85aa3a` — `PATCH`/`DELETE /api/expenses/4d5fe559-...` must both return 409 (card 08b) |
| C | `194c7920-14aa-4d28-b7c3-b1fa234994d6` | `STOCK_COUNT` | `VF19C-00001` | 5 | `OPEN` | the `choice-required`/`reopen-required`/`OPEN_PERIOD_NOT_STARTED` three-way on `POST /api/inventory/discrepancies/194c7920-.../resolve` (card 13/13b) — org C's period is `CLOSED` |

The two `OPEN` rows in org A satisfy card 14's "at least one discrepancy OPEN at the end"
with margin, and together give card 21/22 both remaining untested resolution kinds
(`UNRECORDED_PURCHASE`/`RECIPE_INACCURATE` are not pre-wired to a specific row — either
open row in org A can be used for those too, since neither resolution kind depends on the
discrepancy's own product matching a specific invoice).

## Other fixed state (card 19's `must:` checklist, one line each)

- **Negative `stockQty`**: `VF19A-00005` (پنیر, -7) — bought 5, sold 12 (sales are never
  blocked by stock, فاز ۰). `VF19A-00002`/`00003` are also negative as a side effect of the
  production order consuming more than was in stock — bonus coverage, not the primary case.
- **Confirmed purchase invoice with an allocated expense, whose `landedUnitCost` moves when
  a freebie line is appended**: `VF19A-PI-4` (`15f4794b-...`) — freight `10,000` on a
  `qty=5 @ 6,000` line; today `landedUnitCost = (30,000+10,000)/5 = 8,000`.
- **Supplier with an open balance**: the one shared supplier (`64c8e65d-...`) — `VF19A-PI-4`
  is unpaid, leaving `30,000` open (confirmed via the printed figure block above).
- **Freebie sale line** (OQ-5 = ب): `VF19A-INV-2`, one normal line (10 @ 25,000) + one
  freebie line (3 @ 25,000, `isFreebie: true`, `unitPrice`/`lineTotal` both 0) — printed
  figures above: 1 freebie line, Σqty 3.
- **CLOSED period containing now + OPEN period not started** (card 19b): both on org C,
  not org A — see "Periods" above for why.
- **At least one discrepancy OPEN at the end**: org A has 2 (productX/productY shortages);
  org C has 1 of its own (card 19b), on the org that actually needs to observe the
  period-choice responses live.

## Stopping `:4107`

Left running per card 19's instructions (cards 21–23 use it). To stop later:
`kill 4027813` (the `next dev` process itself; re-check with `pgrep -af 'next dev -p 4107'`
if this session has since ended and the PID has changed).
