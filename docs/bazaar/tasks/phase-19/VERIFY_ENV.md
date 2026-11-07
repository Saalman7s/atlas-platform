# Verify environment for cards 02–18d (card 19, 1405/08/05; revised card 19b, 1405/08/05; card 19c, 1405/08/05; card 19d, 1405/08/05; card 19e, 1405/08/06)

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

🔴 **Card 19c revision (1405/08/05), closing three gaps card 22/22b measured:** org A now
also gets a **CLOSED period for the quarter before its current OPEN one** — distinct from
org C's CLOSED-containing-now period, and not overlapping it — so card 22 row ۴'s
`UNRECORDED_PURCHASE` + closed-period-422 half can run on org A too, not only on org C
(where the `CHOICE_REQUIRED` gate on the OPEN discrepancy answers first and the closed-period
branch is never reached, 22b row ۱۰). A new `super-admin@phase19.verify.local` (`SUPER_ADMIN`,
org A) exists so VERIFY_ENV's `OPEN_PERIOD_IN_PAST` recipe below is actually runnable (22b
row ۴ was "unobserved" for lack of any `SUPER_ADMIN` in this DB). Every org-A product's
`price` is now a distinct non-zero figure (was `NULL` on all six — 22b rows ۶/۸ were
trivially true/unprovable because of it). See "Periods" and "Logins" below for the details.

🔴 **Card 19d revision (1405/08/05), closing `verify-results/card22b-rerun.md` row ۴:**
org C can never reach `OPEN_PERIOD_IN_PAST` live — its own `OPEN`, not-yet-started فصل۴
(card 19b) always wins `latestOpenPeriod`'s `startDate`-max rule
(`resolution-period.ts:94-99`) over any older period a `SUPER_ADMIN` reopens, no matter
how old. Org B — previously the "quiet control that no card writes to" (PACK.md
ownership table) — is the only org with no later `OPEN` period to compete, so card 19d
gives it two `AccountingPeriod` rows instead (CLOSED current, OPEN-as-if-reopened prior,
**no later period**) plus one `OPEN` discrepancy of its own, and the "How to reach
`OPEN_PERIOD_IN_PAST`" recipe below now runs on org B. See "Periods" and the recipe
section further down.

🔴 **Card 19e revision (1405/08/06), closing `../verify-results/card23.md` row ۲'s
"uncosted half NOT PROVEN":** every org-A product until now had at least one costed
inbound, so `uncostedProductCount` was always `0` on this fixture — ق۱۰ (`unitCost: null`
≠ `0`) was provable only in `valuation.test.ts`, never live. Org A gets a seventh
product, `VF19A-00007`, whose only `StockMove` ever is one `RETURN` with `qty=12` and
`unitCost: null` — no purchase, no count, nothing else. See the figure block's new "ق۱۰"
section and "Other fixed state" below.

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

Measured this run twice in a row (re-run 1405/08/05, card 19d, on a dropped-and-recreated
`bazaar_phase19_verify` — see "Recreate DB + migrate" above): **byte-identical printed
figure block both times** (`diff` of the two runs' figure block, from the `═══` banner to
its closing `═══` line — empty; the lines outside that block, the org-C and org-B
idempotency `✅ ...ساخته شد` logs, only print on the first run by design, same as every
other `✅` log in this script). Pointed at `bazaar_phase21_verify` instead: refuses
immediately with a non-zero exit code (`1`) and never opens a transaction:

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

`:4107` is left **running** for cards 20–23. It was already up when card 19c started and
was never stopped or restarted by this card (per its own instructions — card 19c only
drops/recreates `bazaar_phase19_verify` and the Postgres connections to it, never the app
process). Its PID has moved on from the number card 19/19b recorded (`4027813` — that
process is gone, most likely restarted by a session between 19b and 19c): **measured
1405/08/05, card 19c, the actual `next dev` process PID is `4081846`** (its parent
`pnpm exec` is `4081828`, backgrounded shell wrapper `4081827`; `pgrep -af 'next dev -p
4107'` finds all three). Log at `/tmp/bazaar-4107.log` on this station. Re-check with
`pgrep -af 'next dev -p 4107'` before trusting any PID written down here — it will keep
drifting as sessions come and go. **Card 19d (1405/08/05) confirmed the same PID
(`4081846`) still running after its own drop/recreate of `bazaar_phase19_verify`** — per
its own instructions, only the DB and connections to it were touched.

## Logins — password `Phase19Verify#1405`

- A `phase19-verify-a` (the full case — every `must:` item in card 19 lives here):
  `admin@phase19.verify.local` (role `ADMIN` — "manager": can toggle freebie lines, resolve
  discrepancies, approve PURCHASE_INVOICE_ERROR corrections), `operator@phase19.verify.local`
  (role `OPERATOR` — "operator": cannot toggle freebie, cannot resolve discrepancies — پ۷ الف),
  **`super-admin@phase19.verify.local`** (role `SUPER_ADMIN`, card 19c — the only
  `SUPER_ADMIN` in this DB; switches its active org via `POST /api/organizations/active`,
  it is not limited to org A by membership — used live for org C's `reopen-required`
  three-way below, and as the `reopenedById` card 19d's fixture writes directly onto
  org B's prior period, see "Periods")
- B `phase19-verify-b` — **no longer** "a quiet control that no card writes to" (PACK.md
  ownership table's description before card 19d): still one confirmed purchase + one
  confirmed sale and zero discrepancies ever **resolved**, but card 19d (1405/08/05) adds
  one `OPEN` `STOCK_COUNT` discrepancy and its two `AccountingPeriod` rows (CLOSED current
  + OPEN-as-if-reopened prior, no later period) — see "Periods" below and the
  `OPEN_PERIOD_IN_PAST` recipe, which now runs here. No other card's business documents
  (purchase/sale invoices) ever land on org B — `admin-b@phase19.verify.local`
- C `phase19-verify-c` (second org, for isolation checks — org A's discrepancy list/counter
  must never leak into this one; **also carries the CLOSED/OPEN-not-started period pair
  and its own OPEN discrepancy as of card 19b**, see "Periods" below):
  `admin-c@phase19.verify.local`

## Printed figure block (verbatim, from the run above — pasted per card 19's `pass:` line)

```
═══════════════════════ خلاصهٔ فیکسچر فاز ۱۹ — برای چسباندن در VERIFY_ENV.md ═══════════════════════
organization A: آوین آزمایشی — فیکسچر فاز ۱۹ (A، پرونده کامل)  id=0c8cb922-0a14-4c9f-85c6-dbfe41c74a8a  slug=phase19-verify-a
organization B (کنترل): نمونهٔ بی‌دخالت — فیکسچر فاز ۱۹ (B، کنترل)  id=c475bf43-bee9-41b9-ac63-50153e231a23  slug=phase19-verify-b
organization C (ایزوله): نمونهٔ ایزولهٔ دوم — فیکسچر فاز ۱۹ (C)  id=5e921dbf-9d9c-44d4-bbc0-6a743fd9c5a1  slug=phase19-verify-c
users (رمز مشترک Phase19Verify#1405):
  admin@phase19.verify.local  role=ADMIN (مدیر)  org=A
  operator@phase19.verify.local  role=OPERATOR (اپراتور)  org=A
  super-admin@phase19.verify.local  role=SUPER_ADMIN  org=A (می‌تواند با /api/organizations/active سوییچ کند — کارت 19c)
  admin-b@phase19.verify.local  role=ADMIN  org=B
  admin-c@phase19.verify.local  role=ADMIN  org=C

پ۱۳/OQ-1 — محصول دو-محموله‌ای «شیر خام آزمایشی» (VF19A-00001):
  qty فعلی = 47
  میانگین متحرک دائمی (OQ-1 ج، امروز) unitCost=11333  value=532,651
  آخرین بهای ورودی × کل موجودی (روش امروز پیش از پ۱۳) unitCost=14000  value=658,000

ق۱۰ — کارت 19e: ورودی بی‌بها، «کالای بی‌بها — فیکسچر ۱۹e» (VF19A-00007، card23.md ردیف ۲):
  qty=12  unitCost=null  value=0
  uncostedProductCount (سازمان A، کل) = 1

products (سازمان A):
  VF19A-00001  شیر خام آزمایشی (فیکسچر ف۱۹، دو محموله)  id=e220b0e2-0f40-4d7d-aa0c-ccad60d6e677  stockQty=47  price=30,000
  VF19A-00002  پودر پروتئین آزمایشی (فیکسچر ف۱۹، ورودی تولید ۱)  id=53c3805b-ab9d-4ee3-b605-89ff0c9afbe0  stockQty=-30  price=45,000
  VF19A-00003  طعم‌دهندهٔ آزمایشی (فیکسچر ف۱۹، ورودی تولید ۲، فاکتورش حمل دارد)  id=1e766034-f0b0-4f1a-8fd4-21a1041a57b8  stockQty=-40  price=60,000
  VF19A-00004  دوغ تولیدی آزمایشی (فیکسچر ف۱۹، خروجی تولید)  id=2e5785c5-66c7-4015-8aa1-fa7aa20524ad  stockQty=70  price=20,000
  VF19A-00005  پنیر آزمایشی (فیکسچر ف۱۹، موجودی منفی)  id=e068dde6-ce8c-48d8-a57d-b4c7cf25f7b9  stockQty=-7  price=50,000
  VF19A-00006  کشک آزمایشی (فیکسچر ف۱۹، کسری شمارش)  id=21db6b87-5156-430d-be43-577d5ff293dc  stockQty=15  price=35,000
  VF19A-00007  کالای بی‌بها — فیکسچر ۱۹e  id=5ab7f1ef-adbb-41fb-9dad-eb349aa70029  stockQty=12  price=55,000

supplier balance (سازمان A، تأمین‌کنندهٔ مشترک همهٔ فاکتورها):
  supplierId=22817203-21f2-41ec-9791-10b53740b2e1  Σtotal=950,000  Σpaid=920,000  مانده=30,000

inventory discrepancies (سازمان A):
  id=f84b11c6-24bb-4427-b0b9-d1892ed27f6c  source=PRODUCTION_SHORTAGE  product=VF19A-00003  qty=40  status=OPEN
  id=12a2ba53-f469-4a0b-9169-0fa1e3cde954  source=PRODUCTION_SHORTAGE  product=VF19A-00002  qty=30  status=OPEN
  id=4f64494e-e934-4793-b627-dac9bbc9ed9b  source=STOCK_COUNT  product=VF19A-00006  qty=5  status=RESOLVED  resolvedAs=WASTAGE  expenseDocId=e6020120-7514-49c8-852e-7dadd9cb4bbb
  جمع: 3 ردیف، 2 باز (OPEN) — کارت ۲۱ ردیف ۵ باید روی دورهٔ OPEN همین سازمان preflight بستن را بزند و OPEN_INVENTORY_DISCREPANCY (کارت ۱۴) را ببیند

inventory discrepancies (سازمان C):
  id=c2c1a476-6f2e-4ad2-b191-156e60209a69  source=STOCK_COUNT  product=bf619151-597e-4404-9058-7f9b8206b368  qty=5  status=OPEN
  جمع: 1 ردیف، 1 باز (OPEN) — برای CHOICE_REQUIRED/REOPEN_REQUIRED/OPEN_PERIOD_NOT_STARTED روی این سازمان

inventory discrepancies (سازمان B):
  id=183b8ffb-5481-4abd-9232-b5fc9609da64  source=STOCK_COUNT  product=30b75d99-418a-473d-9b9e-4c24afe231d1  qty=5  status=OPEN
  جمع: 1 ردیف، 1 باز (OPEN) — کارت 19d: دستورالعمل OPEN_PERIOD_IN_PAST زندهٔ VERIFY_ENV.md روی همین ردیف

راهنمای کارت‌های ۲۱–۲۳ — کدام مغایرت برای کدام نوع نتیجه:
  PURCHASE_INVOICE_ERROR (correctedUnitPrice): discrepancy از productX ← purchaseInvoiceId=065d465c-a895-4f86-a408-ee50fbc869b9 purchaseInvoiceItemId=48c1c45b-0172-4c0f-9b9e-79df13f67a45
  SUPPLIER_FREEBIE (OQ-7=ج، حمل سرشکن مجدد): discrepancy از productY ← purchaseInvoiceId=40dd6aa3-844a-416c-a871-d021b232f47c (فاکتور حمل دارد و ماندهٔ باز هم همین است)

freebie sale line (OQ-5=ب، کارت‌های ۱۷/۱۸b/۱۸d):
  تعداد قلم اشانتیون=1  Σqty اشانتیون=3

periods (سازمان A) — کارت 19b: فصل جاری OPEN · کارت 19c: فصل پیش از آن CLOSED:
  OPEN (فصل جاری): id=f2ed0799-3dfe-494c-ba3a-aa03d206a3ef  ۱۴۰۵ ف۳  status=OPEN  [2026-09-22T20:30:00.000Z .. 2026-12-21T20:29:59.999Z]
  CLOSED (فصل پیش از جاری): id=ffc2944f-74fb-4871-8434-f99cff1a0087  ۱۴۰۵ ف۲  status=CLOSED  [2026-06-21T20:30:00.000Z .. 2026-09-22T20:29:59.999Z] — کارت ۲۲ ردیف ۴: UNRECORDED_PURCHASE با invoiceDate داخل این بازه باید ۴۲۲ بدهد

periods (سازمان C) — کارت 19b: دورهٔ بسته منتقل‌شده به اینجا:
  CLOSED حاوی «الان»: id=09356e56-91a9-4e04-b066-6ceb52da9270  ۱۴۰۵ ف۳  [2026-09-22T20:30:00.000Z .. 2026-12-21T20:29:59.999Z]
  OPEN هنوز شروع‌نشده (فصل بعد): id=f87b44de-9aa4-4b8d-8a14-c827873a213b  ۱۴۰۵ ف۴  [2026-12-21T20:30:00.000Z .. 2027-03-20T20:29:59.999Z]

periods (سازمان B) — کارت 19d: فصل جاری CLOSED · فصل پیش از آن OPEN (به‌ظاهر بازگشایی‌شده) · بدون فصل بعد:
  CLOSED (فصل جاری): id=c84fcee0-ef02-49a8-9d8f-fa295945c904  ۱۴۰۵ ف۳  status=CLOSED  [2026-09-22T20:30:00.000Z .. 2026-12-21T20:29:59.999Z]
  OPEN (فصل پیش از جاری، بازگشایی‌شده): id=ae49cdbf-f3ec-4c87-a6ec-39d7a06e7ee3  ۱۴۰۵ ف۲  status=OPEN  [2026-06-21T20:30:00.000Z .. 2026-09-22T20:29:59.999Z] — latestOpenPeriod (resolution-period.ts) چون فصل بعدی برای B نیست؛ endDate آن پیش از «الان» ⟹ open-period-in-past روی «دورهٔ جاری»
═══════════════════════════════════════════════════════════════════════════════════
```

`bf619151-597e-4404-9058-7f9b8206b368` (org C's discrepancy product) and
`30b75d99-418a-473d-9b9e-4c24afe231d1` (org B's) are `VF19C-00001`/`VF19B-00001` — the
script prints the raw `productId` for these single-product orgs' one row rather than
resolving it to a SKU (unlike org A's table, which joins against a product map); noted
here since that join wasn't worth adding for one row each.

🔴 **Card 19e (1405/08/06) — `../verify-results/card23.md` row ۲'s "uncosted half NOT
PROVEN":** every org-A product until now had at least one costed inbound (a `PURCHASE`
or a positive `ADJUSTMENT` with a resolvable `unitCost`), so `uncostedProductCount` was
`0` on this fixture for the whole phase — ق۱۰ (`unitCost: null` ≠ `0`) was only provable
in `valuation.test.ts`, never live. **`VF19A-00007` (`کالای بی‌بها — فیکسچر ۱۹e`,
`id=5ab7f1ef-adbb-41fb-9dad-eb349aa70029`) is the product row ۲ needs**: its only
`StockMove` ever is one `RETURN`, `qty=12`, `unitCost=null`, written inside org A's own
`$transaction`/`assertPeriodOpen` guard (same pattern as the `ADJUSTMENT` writes in
sections ۵/۶) — no purchase, no count, nothing else touches it. Live, logged in as
`admin@phase19.verify.local` and calling `GET /api/inventory/valuation?asOf=<today>`
(measured 1405/08/06, this station): the response's `lines` carries
`{"productId":"5ab7f1ef-...","qty":12,"unitCost":null,"value":0}` and
`"uncostedProductCount":1` at the top level — byte-for-byte what the figure block above
prints. The fixture's own `printSummary` now asserts this too (non-zero exit if the line
is missing, costed, or non-zero-valued, or if org A's `uncostedProductCount` is `0`) —
the same self-check pattern as the `price`/`openCount` guards elsewhere in this script,
so a future regression here fails the fixture run itself, not just a manual read of the
block.

(The six period rows above — org A's `OPEN`+`CLOSED` pair, org C's `CLOSED`+`OPEN` pair,
and org B's `CLOSED`+`OPEN`-reopened pair (card 19d) — will keep advancing a quarter
every three months as the station's real clock moves on; they are computed from
`jalaliQuarterOf(new Date())` each run, by design: the card asked for org C's CLOSED
period to have a window containing "now", card 19c's CLOSED period on org A to be the
quarter immediately before that, and card 19d's CLOSED period on org B to also contain
"now" with its reopened pair one quarter earlier still — none of them is a fixed calendar
date. If this is re-run much later than 1405/08, re-paste this block.)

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

## Periods — card 19b: OPEN+CLOSED-prior on org A, CLOSED-containing-now + OPEN-not-yet-started on org C, card 19d: CLOSED-current + OPEN-reopened-prior on org B

**Card 19 (first version) put a CLOSED period on org A, covering the quarter containing
"now".** That blocked every live write on org A: card 21 row ۳'s stock count and all of
card 22's resolutions would hit 409 or `CHOICE_REQUIRED` immediately, and because org A's
*next* period also hadn't started, `periodChoice: CURRENT_PERIOD` would hit
`OPEN_PERIOD_NOT_STARTED` too — the only way through was reopening, which defeats the point
of leaving org A as the "do the rest of the live resolution work here" org. **Card 19b
(1405/08/05) moves that CLOSED/OPEN-not-started pair to org C** and gives org A a single
plain **OPEN** period for its current quarter instead. **Card 19c (1405/08/05) then adds a
second `AccountingPeriod` row to org A** — CLOSED, but for the quarter *before* the current
one, so it never touches the live-write path 19b fixed:

- **org A**: two `AccountingPeriod` rows. The jalali quarter containing "now",
  `status: OPEN` (19b) — card 21 row ۵ (preflight-close must see
  `OPEN_INVENTORY_DISCREPANCY`) runs its close attempt against *this* row, and org A's
  2 `OPEN` discrepancies (below) are exactly what `preflightBlocksClose` (card 14) reads.
  Plus the jalali quarter immediately before it, `status: CLOSED` (19c) — no discrepancy or
  stock move falls inside this window (everything the fixture writes happens at real "now",
  in the quarter after it), so it changes nothing about the OPEN quarter's live-write
  behaviour; its only purpose is giving card 22 row ۴ a CLOSED window on org A to date an
  `UNRECORDED_PURCHASE`'s `invoiceDate` into, for the `422` branch.
- **org C**: two `AccountingPeriod` rows, same pair card 19's first version built —
  current quarter `CLOSED`, next quarter `OPEN` with a future `startDate` (not started) —
  **plus one `OPEN` `STOCK_COUNT` discrepancy of its own** (built the same way as org A's,
  before either period row exists, so `assertPeriodOpen` has nothing to check against yet).
- **org B** (card 19d): two `AccountingPeriod` rows — the jalali quarter containing "now",
  `status: CLOSED`, plus the quarter immediately before it, `status: OPEN` but with
  `closedAt`/`closedById` set **and** `reopenedAt`/`reopenedById`/`reopenCount: 1`/
  `entriesReissueRequired: true` — i.e. written to look exactly like `reopenPeriod()`
  (`reopen-period.ts` step 7) really ran on it, without a live request. `reopenedById` is
  `super-admin@phase19.verify.local`'s id (org A's user, cross-org by design — the same
  role-not-org gate `POST /api/organizations/active` uses live). **No third, later
  period** — unlike org C, org B has nothing with a later `startDate` to beat it in
  `latestOpenPeriod`. Plus **one `OPEN` `STOCK_COUNT` discrepancy of its own**, built
  before either period row exists, same as A/C.

All five CLOSED/OPEN-not-started/OPEN-reopened rows are written **directly via Prisma**,
not through the live `closePeriod()`/`reopenPeriod()`/`POST /api/periods` flow — same
reason as before: `preflightBlocksClose` would correctly refuse to close a period with an
`OPEN` discrepancy still inside its window (`OPEN_DISCREPANCY` is an unackable `blocker`,
پ۸ الف), and each org's discrepancy is built *before* its period rows exist, modeling a
financial manager who closed ف۳ on day one (ق۱۲ pack: nothing stops that) before any of
this fixture's own shortages/counts existed. Org A's CLOSED-prior period (19c) doesn't
even need that reasoning — nothing the fixture writes falls inside its window at all —
but it is written the same way for consistency and because `closePeriod()` would need an
`ADMIN`/`SUPER_ADMIN` session and a live request, not a fixture-time Prisma call. Org B's
pair (19d) carries two `InventoryValuationSnapshot` rows too (`writeValuationSnapshot`,
the same function the live `POST /api/inventory/valuation` route calls, not a hand
computation) — `OPENING_SEED` at the reopened-prior period's `startDate` (org B's very
first period ever) and `PERIOD_END` at the closed-current period's `endDate` — but
**no** `PERIOD_END` for the reopened-prior period's own `endDate`: a real `reopenPeriod()`
deletes exactly that snapshot (`reopen-period.ts:432-438`), so never writing it reaches
the same end state.

**Consequence for card 21/22:** none of these period rows went through `closePeriod()`, so
the P&L snapshot columns (`openingInventoryValue`, `cogs`, `revenue`, …) are `0` on all
three orgs — don't read them as real numbers; the figures card 23 needs come from the live
valuation printed above. What *is* real and testable, now split by org:

- **org A** (`OPEN` period): a live stock count (card 21 row ۳) and all of card 22's
  resolutions succeed normally — no `assertPeriodOpen` rejection. A close attempt on this
  period (card 21 row ۵) must return the `OPEN_INVENTORY_DISCREPANCY` blocker.
- **org C** (`CLOSED` containing now + `OPEN` not started): `POST
  /api/inventory/discrepancies/:id/resolve` on its one `OPEN` discrepancy hits
  `choice-required` with no `periodChoice`, `reopen-required` with
  `periodChoice: REOPEN`, and `OPEN_PERIOD_NOT_STARTED` (409) with
  `periodChoice: CURRENT_PERIOD` — all three, card 13/13b, on the **same** org, live.
- **org B** (`CLOSED` containing now + `OPEN` reopened-prior, no later period): `POST
  /api/inventory/discrepancies/:id/resolve` on its one `OPEN` discrepancy with
  `periodChoice: CURRENT_PERIOD` hits `OPEN_PERIOD_IN_PAST` (409) — see the recipe
  immediately below.

**How to reach `OPEN_PERIOD_IN_PAST` (the 13c addendum's symmetric case — older period
reopened while the natural next one stays CLOSED), card 19d:**

🔴 **Why org C can never do this, no matter how it's seeded live:** `latestOpenPeriod`
(`resolution-period.ts:94-99`) picks the `OPEN` period with the single latest `startDate`.
Org C's own فصل۴ (card 19b, `OPEN`, not-yet-started) already has a later `startDate` than
any older period a `SUPER_ADMIN` could ever reopen on org C — so reopening an older period
there can only ever produce `OPEN_PERIOD_NOT_STARTED` again (فصل۴ still wins), never
`OPEN_PERIOD_IN_PAST`. Measured live, `verify-results/card22b-rerun.md` row ۴ (1405/08/05):
following the pre-19d version of this recipe literally on org C returned
`OPEN_PERIOD_NOT_STARTED`, not `OPEN_PERIOD_IN_PAST` — and left org C with an extra closed
period the old recipe had no "undo" step for. Org B has no later period to compete, so
card 19d seeds the whole layout directly in the fixture (see "Periods" above) instead of
building it live — no `/api/periods` POST/close/reopen calls needed at all.

The recipe is now just the resolve call itself, as `admin-b@phase19.verify.local`
(password `Phase19Verify#1405`) against org B's one `OPEN` discrepancy (id printed in the
figure block above, "inventory discrepancies (سازمان B)"):

```bash
curl -s -X POST http://localhost:4107/api/inventory/discrepancies/<org-B discrepancy id>/resolve \
  -H 'Content-Type: application/json' -b '<org-B admin session cookie>' \
  -d '{"kind": "WASTAGE", "note": "...", "payload": {}, "periodChoice": "CURRENT_PERIOD"}'
```

Expect `HTTP 409`, body `periodChoice.action = "OPEN_PERIOD_IN_PAST"`,
`naturalPeriod` = org B's CLOSED current quarter, `targetPeriod` = its OPEN
reopened-prior quarter. Zero writes — the 409 response path never calls
`resolveDiscrepancy` (verified via `psql`: the discrepancy stays `status=OPEN`). Measured
on this station, card 19d (1405/08/05):

```
HTTP 409
{"success":false,"error":"دورهٔ ۱۴۰۵ فصل ۳ بسته است و جدیدترین دورهٔ باز (دورهٔ ۱۴۰۵ فصل ۲) پیش از الان به پایان رسیده؛ برای ادامه، دورهٔ ۱۴۰۵ فصل ۳ را بازگشایی کنید","periodChoice":{"action":"OPEN_PERIOD_IN_PAST","naturalPeriod":{"id":"75d77e6c-...","jalaliYear":1405,"quarter":3},"targetPeriod":{"id":"e0a6fcb6-...","jalaliYear":1405,"quarter":2}}}
```

## Discrepancies left for cards 21–23 to resolve live

Org A: two **OPEN**, one already **RESOLVED** (so card 08b's guard is observable
immediately, without card 21/22 needing to create it first). Org C: one **OPEN** (card
19b), on the org that carries the CLOSED period. Org B: one **OPEN** (card 19d), on the
org that carries the `OPEN_PERIOD_IN_PAST` recipe — not pre-wired to cards 21/22's
resolution kinds, it exists only to make that one period-choice outcome observable.

🔴 **IDs below are from the DB this card recreated (1405/08/06, card 19e) — they will not
match card 19/19b/19c/19d/22/22b's report text**, which read a now-dropped-and-recreated
`bazaar_phase19_verify`. `DROP DATABASE`/`CREATE DATABASE`/fixture always produces fresh
`uuid()` rows; re-paste this table after any future drop/recreate the same way this card
did.

| org | discrepancy | source | product | qty | status | use it for |
|---|---|---|---|---|---|---|
| A | `12a2ba53-f469-4a0b-9169-0fa1e3cde954` | `PRODUCTION_SHORTAGE` | `VF19A-00002` (productX) | 30 | `OPEN` | `PURCHASE_INVOICE_ERROR` — `purchaseInvoiceId=065d465c-a895-4f86-a408-ee50fbc869b9`, `purchaseInvoiceItemId=48c1c45b-0172-4c0f-9b9e-79df13f67a45` (`VF19A-PI-3`), `correctedUnitPrice`. Also card 21 row ۵'s target: attempt `POST /api/periods/<org-A-OPEN-period-id>/close` and expect the `OPEN_INVENTORY_DISCREPANCY` blocker while this row (and the one below) stay `OPEN`. **Also card 22 row ۴ (19c)**: an `UNRECORDED_PURCHASE` resolution on this row with an `invoiceDate` inside org A's new CLOSED-prior period must 422, live on org A itself now (not only on org C) |
| A | `f84b11c6-24bb-4427-b0b9-d1892ed27f6c` | `PRODUCTION_SHORTAGE` | `VF19A-00003` (productY) | 40 | `OPEN` | `SUPPLIER_FREEBIE` — `purchaseInvoiceId=40dd6aa3-844a-416c-a871-d021b232f47c` (`VF19A-PI-4`, has freight allocated **and** is the supplier's open-balance invoice — appending the freebie line here re-splits real freight, card 10/10c). Org A's current period is `OPEN`, so this resolves normally, no `periodChoice` needed |
| A | `4f64494e-e934-4793-b627-dac9bbc9ed9b` | `STOCK_COUNT` | `VF19A-00006` (productCount) | 5 | `RESOLVED` (`WASTAGE`) | its `expenseDocId=e6020120-7514-49c8-852e-7dadd9cb4bbb` — `PATCH`/`DELETE /api/expenses/e6020120-...` must both return 409 (card 08b) |
| C | `c2c1a476-6f2e-4ad2-b191-156e60209a69` | `STOCK_COUNT` | `VF19C-00001` | 5 | `OPEN` | the `choice-required`/`reopen-required`/`OPEN_PERIOD_NOT_STARTED` three-way on `POST /api/inventory/discrepancies/c2c1a476-.../resolve` (card 13/13b) — org C's period is `CLOSED` |
| B | `183b8ffb-5481-4abd-9232-b5fc9609da64` | `STOCK_COUNT` | `VF19B-00001` | 5 | `OPEN` | the `OPEN_PERIOD_IN_PAST` recipe (card 19d) — `POST /api/inventory/discrepancies/183b8ffb-.../resolve` with `periodChoice: CURRENT_PERIOD`, as `admin-b@phase19.verify.local` — see "Periods" above |

The two `OPEN` rows in org A satisfy card 14's "at least one discrepancy OPEN at the end"
with margin, and together give card 21/22 both remaining untested resolution kinds
(`UNRECORDED_PURCHASE`/`RECIPE_INACCURATE` are not pre-wired to a specific row — either
open row in org A can be used for those too, since neither resolution kind depends on the
discrepancy's own product matching a specific invoice). An `UNRECORDED_PURCHASE` dated
inside org A's **new** CLOSED-prior period (19c) is the one combination that specifically
needs org A, not org C — see the row ۱ note above.

## Other fixed state (card 19's `must:` checklist, one line each)

- **Negative `stockQty`**: `VF19A-00005` (پنیر, -7) — bought 5, sold 12 (sales are never
  blocked by stock, فاز ۰). `VF19A-00002`/`00003` are also negative as a side effect of the
  production order consuming more than was in stock — bonus coverage, not the primary case.
- **Confirmed purchase invoice with an allocated expense, whose `landedUnitCost` moves when
  a freebie line is appended**: `VF19A-PI-4` (`40dd6aa3-...`) — freight `10,000` on a
  `qty=5 @ 6,000` line; today `landedUnitCost = (30,000+10,000)/5 = 8,000`.
- **Supplier with an open balance**: the one shared supplier (`22817203-...`) — `VF19A-PI-4`
  is unpaid, leaving `30,000` open (confirmed via the printed figure block above).
- **Freebie sale line** (OQ-5 = ب): `VF19A-INV-2`, one normal line (10 @ 25,000) + one
  freebie line (3 @ 25,000, `isFreebie: true`, `unitPrice`/`lineTotal` both 0) — printed
  figures above: 1 freebie line, Σqty 3.
- **CLOSED period containing now + OPEN period not started** (card 19b): both on org C,
  not org A — see "Periods" above for why.
- **CLOSED period on org A, for the quarter before its OPEN one** (card 19c): so card 22
  row ۴'s `UNRECORDED_PURCHASE`-into-a-CLOSED-period 422 branch is reachable on org A
  itself — see "Periods" above and the table note above.
- **CLOSED period containing now + OPEN period reopened-prior, no later period** (card
  19d): both on org B, plus one `OPEN` discrepancy of its own — the only layout on this
  fixture where `OPEN_PERIOD_IN_PAST` is actually reachable live; see "Periods" above and
  the recipe there for why org C can't do this no matter how it's seeded.
- **Every org-A product has a distinct, non-zero `price`** (card 19c — all six were `NULL`
  before): `VF19A-00001=30,000`, `00002=45,000`, `00003=60,000`, `00004=20,000`,
  `00005=50,000`, `00006=35,000`, `00007=55,000` (card 19e's new product) — confirmed in
  the printed figure block's `products` section above. Unrelated to any `unitPrice` on a
  purchase/sale document — `Product.price` is the catalog list price
  (`schema.prisma:450`), never read or written by this fixture's invoices.
- **At least one discrepancy OPEN at the end**: org A has 2 (productX/productY shortages);
  org C has 1 of its own (card 19b); org B has 1 of its own (card 19d) — three orgs, each
  needing to observe a different period-choice response live.
- **At least one `SUPER_ADMIN` user exists** (card 19c): `super-admin@phase19.verify.local`
  — used live for org C's `reopen-required` three-way, and as org B's prior period's
  `reopenedById` (card 19d, written directly — see "Periods" above).
- **At least one org-A product whose only `StockMove` is an uncosted inbound** (card 19e
  — `../verify-results/card23.md` row ۲'s gap): `VF19A-00007`, one `RETURN`, `qty=12`,
  `unitCost=null` — `GET /api/inventory/valuation?asOf=<today>` for org A shows it as
  `{"productId":"...","qty":12,"unitCost":null,"value":0}` with the top-level
  `uncostedProductCount=1` — see the figure block's new "ق۱۰" section above.

## Stopping `:4107`

Left running per card 19's instructions (cards 21–23 use it); card 19c did not restart it —
only `bazaar_phase19_verify` was dropped/recreated, and the app reconnects its pool on the
next query. To stop later: `kill 4081846` (the `next dev` process itself, measured
1405/08/05 — **always re-check with `pgrep -af 'next dev -p 4107'` first**, this PID has
already drifted once since card 19/19b recorded `4027813`, and will drift again).
