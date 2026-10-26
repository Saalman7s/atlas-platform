# Verify environment for cards 02–18d (card 19, 1405/08/05, this station)

Copies `../phase-21/VERIFY_ENV.md` section for section, adapted for phase 19's own DB,
fixture and port. DB `bazaar_phase19_verify` on `localhost:15432` (container name
**`atlas-postgres-dev`** — found live with `docker ps`, per the BZR-M25 addendum; do not
assume the name, confirm it on this station before running the commands below).
`bazaar_db`, `bazaar_phase17_verify` (:4105, phase-17) and `bazaar_phase21_verify` (:4106,
phase-21) are untouched by this fixture — the script's own DB-name guard refuses to run
against any of them (verified below).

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
  must never leak into this one): `admin-c@phase19.verify.local`

## Printed figure block (verbatim, from the run above — pasted per card 19's `pass:` line)

```
═══════════════════════ خلاصهٔ فیکسچر فاز ۱۹ — برای چسباندن در VERIFY_ENV.md ═══════════════════════
organization A: آوین آزمایشی — فیکسچر فاز ۱۹ (A، پرونده کامل)  id=ddb87f46-257d-40c1-9a3b-506027b890fd  slug=phase19-verify-a
organization B (کنترل): نمونهٔ بی‌دخالت — فیکسچر فاز ۱۹ (B، کنترل)  id=26d39d38-a1dc-47ba-b15c-c275a238ff7d  slug=phase19-verify-b
organization C (ایزوله): نمونهٔ ایزولهٔ دوم — فیکسچر فاز ۱۹ (C)  id=e7b88035-a876-4d43-86bb-05e8b54a9101  slug=phase19-verify-c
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
  VF19A-00001  شیر خام آزمایشی (فیکسچر ف۱۹، دو محموله)  id=5b5f74cc-ec54-4db1-a26e-9f7580a5952d  stockQty=47
  VF19A-00002  پودر پروتئین آزمایشی (فیکسچر ف۱۹، ورودی تولید ۱)  id=7aad88c7-0ac6-4f6c-901d-54b326481273  stockQty=-30
  VF19A-00003  طعم‌دهندهٔ آزمایشی (فیکسچر ف۱۹، ورودی تولید ۲، فاکتورش حمل دارد)  id=82e0efbf-f817-497a-90d2-08142766e8a5  stockQty=-40
  VF19A-00004  دوغ تولیدی آزمایشی (فیکسچر ف۱۹، خروجی تولید)  id=3d545030-8c1f-474c-9938-5d7faf7589a9  stockQty=70
  VF19A-00005  پنیر آزمایشی (فیکسچر ف۱۹، موجودی منفی)  id=2ed0f786-55da-473c-9262-7643fef7d6b8  stockQty=-7
  VF19A-00006  کشک آزمایشی (فیکسچر ف۱۹، کسری شمارش)  id=27f5f6e2-2d1f-4c43-a3fb-72e49d84d611  stockQty=10

supplier balance (سازمان A، تأمین‌کنندهٔ مشترک همهٔ فاکتورها):
  supplierId=b932e26a-3cd4-4c82-8cd9-4027ba509cb8  Σtotal=950,000  Σpaid=920,000  مانده=30,000

inventory discrepancies (سازمان A):
  id=6eadc146-5202-4719-a938-488f8f686791  source=PRODUCTION_SHORTAGE  product=VF19A-00003  qty=40  status=OPEN
  id=d4ddaf58-97b6-4c01-a952-658af6fe4881  source=PRODUCTION_SHORTAGE  product=VF19A-00002  qty=30  status=OPEN
  id=8d964ef5-9e35-489d-b787-12d9e3532b13  source=STOCK_COUNT  product=VF19A-00006  qty=5  status=RESOLVED  resolvedAs=WASTAGE  expenseDocId=e04f2348-c567-4c37-a942-707b03078e19
  جمع: 3 ردیف، 2 باز (OPEN) — card 14's blocker باید روی این سازمان فعال باشد

راهنمای کارت‌های ۲۱–۲۳ — کدام مغایرت برای کدام نوع نتیجه:
  PURCHASE_INVOICE_ERROR (correctedUnitPrice): discrepancy از productX ← purchaseInvoiceId=6b6fd870-022c-4fe6-bede-e45f68d168b7 purchaseInvoiceItemId=bdca4530-8478-40a4-83c4-a7bc7f10904a
  SUPPLIER_FREEBIE (OQ-7=ج، حمل سرشکن مجدد): discrepancy از productY ← purchaseInvoiceId=79697427-f154-477d-a1e4-461714bc685c (فاکتور حمل دارد و ماندهٔ باز هم همین است)

freebie sale line (OQ-5=ب، کارت‌های ۱۷/۱۸b/۱۸d):
  تعداد قلم اشانتیون=1  Σqty اشانتیون=3

periods (سازمان A):
  CLOSED حاوی «الان»: id=147d571a-e56f-4117-b8ed-998821aaa402  ۱۴۰۵ ف۳  [2026-09-22T20:30:00.000Z .. 2026-12-21T20:29:59.999Z]
  OPEN هنوز شروع‌نشده (فصل بعد): id=643f2563-b0f9-4275-8069-36df708fa2d0  ۱۴۰۵ ف۴  [2026-12-21T20:30:00.000Z .. 2027-03-20T20:29:59.999Z]
═══════════════════════════════════════════════════════════════════════════════════
```

(The two period dates above will keep advancing a quarter every three months as the
station's real clock moves on — they are computed from `jalaliQuarterOf(new Date())` each
run, by design: card 19 asked for "a CLOSED period whose window contains now", not a fixed
calendar date. If this is re-run much later than 1405/08, re-paste this block.)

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
on any **open** period that reads this product's valuation live (ق۵ pack) — the two
`AccountingPeriod` rows this fixture creates (below) carry no stored P&L snapshot (see
next section for why), so there is nothing frozen here for پ۱۳ to disagree with; the
comparison is the live `/inventory` valuation and the valuation preview only.

## Periods — CLOSED containing now, OPEN not yet started (BZR-M25 addendum)

Org A has exactly two `AccountingPeriod` rows, both written **directly via Prisma**, not
through the live `closePeriod()`/`POST /api/periods` flow:

- the jalali quarter containing "now" at fixture-run time → `status: CLOSED`
- the **next** jalali quarter → `status: OPEN`, `startDate` in the future (has not started)

**Why not the real `closePeriod()`:** org A deliberately ends with 2 `OPEN`
`InventoryDiscrepancy` rows (see below). `preflightBlocksClose` (card 14) would correctly
refuse to close a period with those still open — `OPEN_DISCREPANCY` is an unackable
`blocker` (پ۸ الف). The fixture builds *all* of org A's documents (purchases, the short
production order, the stock count, the one WASTAGE resolution) first, while no period row
exists yet for this quarter — every `assertPeriodOpen` call during that window passes
because there is nothing to check against. Only afterward are the two period rows written
directly. This models a financial manager who closed ف۳ on day one (ق۱۲ pack: nothing
stops that), *before* any of this fixture's own shortages/counts existed — which is exactly
the scenario ق۱۲ describes, not a bypass of a guard that should have fired.

**Consequence for card 21/22:** because this close did not go through `closePeriod()`, the
period's own P&L snapshot columns (`openingInventoryValue`, `cogs`, `revenue`, …) are all
`0` — do not read them as real numbers. What *is* real and testable: `status: CLOSED` on
the period containing now (so `POST /api/inventory/discrepancies/:id/resolve` hits
`choice-required`/`reopen-required`/`CURRENT_PERIOD` branches, card 13/13b/13c), and
`status: OPEN` with a future `startDate` on the next quarter (so a `periodChoice:
CURRENT_PERIOD` resolve attempt hits `OPEN_PERIOD_NOT_STARTED`, 409 — the 13b addendum
case).

**How to reach `OPEN_PERIOD_IN_PAST` (the 13c addendum's symmetric case — older period
reopened while the natural next one stays CLOSED):** this fixture does **not** seed it —
org A has no third, older period row to reopen yet, and seeding one would need to pick an
arbitrary "how old" that the card did not settle. To produce it live on this same DB:

```bash
# 1. Create one more period, OLDER than the CLOSED one above (e.g. last quarter):
curl -s -X POST http://localhost:4107/api/periods -H 'Content-Type: application/json' \
  -b '<admin session cookie>' -d '{"jalaliYear": 1405, "quarter": 2}'
# 2. Close it immediately (no discrepancies reference its window, so this one *can*
#    go through the real close route):
curl -s -X POST http://localhost:4107/api/periods/<that period id>/close -b '<admin cookie>'
# 3. Reopen it (SUPER_ADMIN only, per phase-17 step 5) — checkReopenPreconditions only
#    *warns* on LATER_PERIOD_CLOSED (the ف۳ row above staying CLOSED), it does not block:
curl -s -X POST http://localhost:4107/api/periods/<that period id>/reopen -b '<super-admin cookie>' \
  -d '{"acknowledgeWarnings": ["LATER_PERIOD_CLOSED"]}'
```

After step 3, `latestOpenPeriod` (resolution-period.ts) is that older, now-reopened ف۲ —
its `endDate` is before "now" → `decideResolutionPeriod` returns `open-period-in-past` the
next time someone resolves a discrepancy with `periodChoice: CURRENT_PERIOD`. Org C was
considered as a seed site for this instead (per the addendum's "or seed it in org C") but
documenting the live recipe above was chosen — org C has zero discrepancies and zero
periods today, so seeding this case there would need the same three-step dance anyway,
with no card-02/06-produced discrepancy to resolve against once it's reachable.

## Discrepancies left for cards 21–23 to resolve live

Two **OPEN**, one already **RESOLVED** (so card 08b's guard is observable immediately,
without card 21/22 needing to create it first):

| discrepancy | source | product | qty | status | use it for |
|---|---|---|---|---|---|
| `6eadc146-5202-4719-a938-488f8f686791` | `PRODUCTION_SHORTAGE` | `VF19A-00003` (productY) | 40 | `OPEN` | `SUPPLIER_FREEBIE` — `purchaseInvoiceId=79697427-f154-477d-a1e4-461714bc685c` (`VF19A-PI-4`, has freight allocated **and** is the supplier's open-balance invoice — appending the freebie line here re-splits real freight, card 10/10c) |
| `d4ddaf58-97b6-4c01-a952-658af6fe4881` | `PRODUCTION_SHORTAGE` | `VF19A-00002` (productX) | 30 | `OPEN` | `PURCHASE_INVOICE_ERROR` — `purchaseInvoiceId=6b6fd870-022c-4fe6-bede-e45f68d168b7`, `purchaseInvoiceItemId=bdca4530-8478-40a4-83c4-a7bc7f10904a` (`VF19A-PI-3`), `correctedUnitPrice` |
| `8d964ef5-9e35-489d-b787-12d9e3532b13` | `STOCK_COUNT` | `VF19A-00006` (productCount) | 5 | `RESOLVED` (`WASTAGE`) | its `expenseDocId=e04f2348-c567-4c37-a942-707b03078e19` — `PATCH`/`DELETE /api/expenses/e04f2348-...` must both return 409 (card 08b) |

Both still-`OPEN` rows satisfy card 14's "at least one discrepancy OPEN at the end" with
margin, and together give card 21/22 both remaining untested resolution kinds
(`UNRECORDED_PURCHASE`/`RECIPE_INACCURATE` are not pre-wired to a specific row — either
open row can be used for those too, since neither resolution kind depends on the
discrepancy's own product matching a specific invoice).

## Other fixed state (card 19's `must:` checklist, one line each)

- **Negative `stockQty`**: `VF19A-00005` (پنیر, -7) — bought 5, sold 12 (sales are never
  blocked by stock, فاز ۰). `VF19A-00002`/`00003` are also negative as a side effect of the
  production order consuming more than was in stock — bonus coverage, not the primary case.
- **Confirmed purchase invoice with an allocated expense, whose `landedUnitCost` moves when
  a freebie line is appended**: `VF19A-PI-4` (`79697427-...`) — freight `10,000` on a
  `qty=5 @ 6,000` line; today `landedUnitCost = (30,000+10,000)/5 = 8,000`.
- **Supplier with an open balance**: the one shared supplier (`b932e26a-...`) — `VF19A-PI-4`
  is unpaid, leaving `30,000` open (confirmed via the printed figure block above).
- **Freebie sale line** (OQ-5 = ب): `VF19A-INV-2`, one normal line (10 @ 25,000) + one
  freebie line (3 @ 25,000, `isFreebie: true`, `unitPrice`/`lineTotal` both 0) — printed
  figures above: 1 freebie line, Σqty 3.

## Stopping `:4107`

Left running per card 19's instructions (cards 21–23 use it). To stop later:
`kill 4027813` (the `next dev` process itself; re-check with `pgrep -af 'next dev -p 4107'`
if this session has since ended and the PID has changed).
