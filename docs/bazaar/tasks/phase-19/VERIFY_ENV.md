# Verify environment for cards 02–18d (card 19, 1405/08/05; revised card 19b, 1405/08/05; card 19c, 1405/08/05)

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

Measured this run twice in a row (re-run 1405/08/05, card 19c, on a dropped-and-recreated
`bazaar_phase19_verify` — see "Recreate DB + migrate" above): **byte-identical printed
figure block both times** (`diff` of the two runs' figure block, from the `═══` banner to
its closing `═══` line — empty; the one line outside that block, the org-C idempotency
`✅ ...ساخته شد` log, only prints on the first run by design, same as every other `✅` log
in this script). Pointed at `bazaar_phase21_verify` instead: refuses immediately with a
non-zero exit code (`1`) and never opens a transaction:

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
drifting as sessions come and go.

## Logins — password `Phase19Verify#1405`

- A `phase19-verify-a` (the full case — every `must:` item in card 19 lives here):
  `admin@phase19.verify.local` (role `ADMIN` — "manager": can toggle freebie lines, resolve
  discrepancies, approve PURCHASE_INVOICE_ERROR corrections), `operator@phase19.verify.local`
  (role `OPERATOR` — "operator": cannot toggle freebie, cannot resolve discrepancies — پ۷ الف),
  **`super-admin@phase19.verify.local`** (role `SUPER_ADMIN`, card 19c — the only
  `SUPER_ADMIN` in this DB; switches its active org via `POST /api/organizations/active`,
  it is not limited to org A by membership — see the `OPEN_PERIOD_IN_PAST` recipe below,
  which needs it on org C)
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
organization A: آوین آزمایشی — فیکسچر فاز ۱۹ (A، پرونده کامل)  id=36c92d13-cfbe-4800-aebf-33c001380311  slug=phase19-verify-a
organization B (کنترل): نمونهٔ بی‌دخالت — فیکسچر فاز ۱۹ (B، کنترل)  id=48ab4d5b-5dea-4693-beed-f8afcd6bb403  slug=phase19-verify-b
organization C (ایزوله): نمونهٔ ایزولهٔ دوم — فیکسچر فاز ۱۹ (C)  id=70e68cb1-5020-47b6-a10e-76aa226a4322  slug=phase19-verify-c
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

products (سازمان A):
  VF19A-00001  شیر خام آزمایشی (فیکسچر ف۱۹، دو محموله)  id=ee44a62c-97d8-4c0f-a42b-030517590587  stockQty=47  price=30,000
  VF19A-00002  پودر پروتئین آزمایشی (فیکسچر ف۱۹، ورودی تولید ۱)  id=7977bb47-c774-4ff7-9a09-275540e751c1  stockQty=-30  price=45,000
  VF19A-00003  طعم‌دهندهٔ آزمایشی (فیکسچر ف۱۹، ورودی تولید ۲، فاکتورش حمل دارد)  id=cd2dc8eb-b926-4569-ae49-59f638e016f9  stockQty=-40  price=60,000
  VF19A-00004  دوغ تولیدی آزمایشی (فیکسچر ف۱۹، خروجی تولید)  id=e51daa06-0d5d-41eb-98eb-562e345e1951  stockQty=70  price=20,000
  VF19A-00005  پنیر آزمایشی (فیکسچر ف۱۹، موجودی منفی)  id=a309344c-f165-411c-b6cd-a8ad2e5bb0c5  stockQty=-7  price=50,000
  VF19A-00006  کشک آزمایشی (فیکسچر ف۱۹، کسری شمارش)  id=dd5c946a-44ff-44ad-b45b-176e5fa56eea  stockQty=10  price=35,000

supplier balance (سازمان A، تأمین‌کنندهٔ مشترک همهٔ فاکتورها):
  supplierId=9f28bf89-0af6-485b-bdcc-6a87302b363f  Σtotal=950,000  Σpaid=920,000  مانده=30,000

inventory discrepancies (سازمان A):
  id=132d429c-829b-47c4-9e4f-09833b1585d5  source=PRODUCTION_SHORTAGE  product=VF19A-00002  qty=30  status=OPEN
  id=4d47040c-03d0-4f59-8ade-54dce925cbbd  source=PRODUCTION_SHORTAGE  product=VF19A-00003  qty=40  status=OPEN
  id=671329c3-a35c-45b9-86d5-5786354da067  source=STOCK_COUNT  product=VF19A-00006  qty=5  status=RESOLVED  resolvedAs=WASTAGE  expenseDocId=a5175196-3a89-474b-9f25-873da586ee3d
  جمع: 3 ردیف، 2 باز (OPEN) — کارت ۲۱ ردیف ۵ باید روی دورهٔ OPEN همین سازمان preflight بستن را بزند و OPEN_INVENTORY_DISCREPANCY (کارت ۱۴) را ببیند

inventory discrepancies (سازمان C):
  id=62fa19de-eac9-4715-a73c-141dab1ae352  source=STOCK_COUNT  product=8b165705-64f2-49af-b55f-ce07b44fc382  qty=5  status=OPEN
  جمع: 1 ردیف، 1 باز (OPEN) — برای CHOICE_REQUIRED/REOPEN_REQUIRED/OPEN_PERIOD_NOT_STARTED روی این سازمان

راهنمای کارت‌های ۲۱–۲۳ — کدام مغایرت برای کدام نوع نتیجه:
  PURCHASE_INVOICE_ERROR (correctedUnitPrice): discrepancy از productX ← purchaseInvoiceId=6db59b24-07df-4224-b08d-42b401514d00 purchaseInvoiceItemId=cb3b3bef-3a9a-4883-a669-793def8d0d91
  SUPPLIER_FREEBIE (OQ-7=ج، حمل سرشکن مجدد): discrepancy از productY ← purchaseInvoiceId=f187a941-8d29-4a08-8698-3391b22a6884 (فاکتور حمل دارد و ماندهٔ باز هم همین است)

freebie sale line (OQ-5=ب، کارت‌های ۱۷/۱۸b/۱۸d):
  تعداد قلم اشانتیون=1  Σqty اشانتیون=3

periods (سازمان A) — کارت 19b: فصل جاری OPEN · کارت 19c: فصل پیش از آن CLOSED:
  OPEN (فصل جاری): id=c10d936c-7831-4b08-9b58-c67585ce0b58  ۱۴۰۵ ف۳  status=OPEN  [2026-09-22T20:30:00.000Z .. 2026-12-21T20:29:59.999Z]
  CLOSED (فصل پیش از جاری): id=ae0422d5-9983-4a67-99a8-34fee27d621b  ۱۴۰۵ ف۲  status=CLOSED  [2026-06-21T20:30:00.000Z .. 2026-09-22T20:29:59.999Z] — کارت ۲۲ ردیف ۴: UNRECORDED_PURCHASE با invoiceDate داخل این بازه باید ۴۲۲ بدهد

periods (سازمان C) — کارت 19b: دورهٔ بسته منتقل‌شده به اینجا:
  CLOSED حاوی «الان»: id=e4430144-8951-40c8-b047-4daf4e578079  ۱۴۰۵ ف۳  [2026-09-22T20:30:00.000Z .. 2026-12-21T20:29:59.999Z]
  OPEN هنوز شروع‌نشده (فصل بعد): id=c937fe24-9fc5-4587-b95d-da23d642d8ed  ۱۴۰۵ ف۴  [2026-12-21T20:30:00.000Z .. 2027-03-20T20:29:59.999Z]
═══════════════════════════════════════════════════════════════════════════════════
```

`8b165705-64f2-49af-b55f-ce07b44fc382` (org C's discrepancy product) is `VF19C-00001`
(چسب نواری آزمایشی) — the script prints the raw `productId` for org C's single row
rather than resolving it to a SKU (unlike org A's table, which joins against a product
map); noted here since that join wasn't worth adding for one row.

(The four period rows above — org A's `OPEN`+`CLOSED` pair and org C's `CLOSED`+`OPEN`
pair — will keep advancing a quarter every three months as the station's real clock moves
on; they are computed from `jalaliQuarterOf(new Date())` each run, by design: the card
asked for org C's CLOSED period to have a window containing "now", and card 19c's CLOSED
period on org A to be the quarter immediately before that — neither is a fixed calendar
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

## Periods — card 19b: OPEN+CLOSED-prior on org A, CLOSED-containing-now + OPEN-not-yet-started on org C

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

All three CLOSED/OPEN-not-started rows are written **directly via Prisma**, not through the
live `closePeriod()`/`POST /api/periods` flow — same reason as before: `preflightBlocksClose`
would correctly refuse to close a period with an `OPEN` discrepancy still inside its window
(`OPEN_DISCREPANCY` is an unackable `blocker`, پ۸ الف), and each org's discrepancy is built
*before* its period rows exist, modeling a financial manager who closed ف۳ on day one
(ق۱۲ pack: nothing stops that) before any of this fixture's own shortages/counts existed.
Org A's CLOSED-prior period (19c) doesn't even need that reasoning — nothing the fixture
writes falls inside its window at all — but it is written the same way for consistency and
because `closePeriod()` would need an `ADMIN`/`SUPER_ADMIN` session and a live request, not
a fixture-time Prisma call.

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
`periodChoice: CURRENT_PERIOD`. Org C itself only has an `ADMIN`, no `SUPER_ADMIN` — step 3
needs a `SUPER_ADMIN` session. **Card 19c (1405/08/05) adds that session**:
`super-admin@phase19.verify.local` (org A at login, but role-gated, not org-gated — it
calls `POST /api/organizations/active` with org C's id first, per
`app/api/organizations/active/route.ts`, then its session cookie carries org C for every
request after, including step 3's `reopen` call). Before 19c this bullet read "or this
fixture needs a `SUPER_ADMIN` added to org C first (not done here)" — 19c is that addition,
closing 22b row ۴'s "unobserved" finding.

## Discrepancies left for cards 21–23 to resolve live

Org A: two **OPEN**, one already **RESOLVED** (so card 08b's guard is observable
immediately, without card 21/22 needing to create it first). Org C: one **OPEN** (card
19b), on the org that carries the CLOSED period.

🔴 **IDs below are from the DB this card recreated (1405/08/05) — they will not match
card 19/19b/22/22b's report text**, which read a now-dropped-and-recreated `bazaar_phase19_verify`.
`DROP DATABASE`/`CREATE DATABASE`/fixture always produces fresh `uuid()` rows; re-paste
this table after any future drop/recreate the same way this card did.

| org | discrepancy | source | product | qty | status | use it for |
|---|---|---|---|---|---|---|
| A | `132d429c-829b-47c4-9e4f-09833b1585d5` | `PRODUCTION_SHORTAGE` | `VF19A-00002` (productX) | 30 | `OPEN` | `PURCHASE_INVOICE_ERROR` — `purchaseInvoiceId=6db59b24-07df-4224-b08d-42b401514d00`, `purchaseInvoiceItemId=cb3b3bef-3a9a-4883-a669-793def8d0d91` (`VF19A-PI-3`), `correctedUnitPrice`. Also card 21 row ۵'s target: attempt `POST /api/periods/<org-A-OPEN-period-id>/close` and expect the `OPEN_INVENTORY_DISCREPANCY` blocker while this row (and the one below) stay `OPEN`. **Also card 22 row ۴ (19c)**: an `UNRECORDED_PURCHASE` resolution on this row with an `invoiceDate` inside org A's new CLOSED-prior period must 422, live on org A itself now (not only on org C) |
| A | `4d47040c-03d0-4f59-8ade-54dce925cbbd` | `PRODUCTION_SHORTAGE` | `VF19A-00003` (productY) | 40 | `OPEN` | `SUPPLIER_FREEBIE` — `purchaseInvoiceId=f187a941-8d29-4a08-8698-3391b22a6884` (`VF19A-PI-4`, has freight allocated **and** is the supplier's open-balance invoice — appending the freebie line here re-splits real freight, card 10/10c). Org A's current period is `OPEN`, so this resolves normally, no `periodChoice` needed |
| A | `671329c3-a35c-45b9-86d5-5786354da067` | `STOCK_COUNT` | `VF19A-00006` (productCount) | 5 | `RESOLVED` (`WASTAGE`) | its `expenseDocId=a5175196-3a89-474b-9f25-873da586ee3d` — `PATCH`/`DELETE /api/expenses/a5175196-...` must both return 409 (card 08b) |
| C | `62fa19de-eac9-4715-a73c-141dab1ae352` | `STOCK_COUNT` | `VF19C-00001` | 5 | `OPEN` | the `choice-required`/`reopen-required`/`OPEN_PERIOD_NOT_STARTED` three-way on `POST /api/inventory/discrepancies/62fa19de-.../resolve` (card 13/13b) — org C's period is `CLOSED` |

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
  a freebie line is appended**: `VF19A-PI-4` (`f187a941-...`) — freight `10,000` on a
  `qty=5 @ 6,000` line; today `landedUnitCost = (30,000+10,000)/5 = 8,000`.
- **Supplier with an open balance**: the one shared supplier (`9f28bf89-...`) — `VF19A-PI-4`
  is unpaid, leaving `30,000` open (confirmed via the printed figure block above).
- **Freebie sale line** (OQ-5 = ب): `VF19A-INV-2`, one normal line (10 @ 25,000) + one
  freebie line (3 @ 25,000, `isFreebie: true`, `unitPrice`/`lineTotal` both 0) — printed
  figures above: 1 freebie line, Σqty 3.
- **CLOSED period containing now + OPEN period not started** (card 19b): both on org C,
  not org A — see "Periods" above for why.
- **CLOSED period on org A, for the quarter before its OPEN one** (card 19c): so card 22
  row ۴'s `UNRECORDED_PURCHASE`-into-a-CLOSED-period 422 branch is reachable on org A
  itself — see "Periods" above and the table note above.
- **Every org-A product has a distinct, non-zero `price`** (card 19c — all six were `NULL`
  before): `VF19A-00001=30,000`, `00002=45,000`, `00003=60,000`, `00004=20,000`,
  `00005=50,000`, `00006=35,000` — confirmed in the printed figure block's `products`
  section above. Unrelated to any `unitPrice` on a purchase/sale document — `Product.price`
  is the catalog list price (`schema.prisma:450`), never read or written by this fixture's
  invoices.
- **At least one discrepancy OPEN at the end**: org A has 2 (productX/productY shortages);
  org C has 1 of its own (card 19b), on the org that actually needs to observe the
  period-choice responses live.
- **At least one `SUPER_ADMIN` user exists** (card 19c): `super-admin@phase19.verify.local`
  — see "Logins" above and the `OPEN_PERIOD_IN_PAST` recipe's closing note.

## Stopping `:4107`

Left running per card 19's instructions (cards 21–23 use it); card 19c did not restart it —
only `bazaar_phase19_verify` was dropped/recreated, and the app reconnects its pool on the
next query. To stop later: `kill 4081846` (the `next dev` process itself, measured
1405/08/05 — **always re-check with `pgrep -af 'next dev -p 4107'` first**, this PID has
already drifted once since card 19/19b recorded `4027813`, and will drift again).
