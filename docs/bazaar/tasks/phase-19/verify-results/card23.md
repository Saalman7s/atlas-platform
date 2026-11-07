# Verify run — card 22b row ۴ + card 23, bazaar_phase19_verify (:4107)

## Job 1 — card 22b row ۴ (OPEN_PERIOD_IN_PAST, org B)

Baseline (psql): discrepancy `814fb608-9080-48e3-bf24-512d2e7f5048` status=OPEN qty=5 source=STOCK_COUNT;
StockMove count=18; AccountingPeriod count=6.

Logged in as `admin-b@phase19.verify.local` (password-provider, identifier field), then:

```
POST /api/inventory/discrepancies/814fb608-9080-48e3-bf24-512d2e7f5048/resolve
{"kind":"WASTAGE","note":"22b row 4 verification","payload":{},"periodChoice":"CURRENT_PERIOD"}
```

Response: `HTTP 409`
```
{"success":false,"error":"دورهٔ ۱۴۰۵ فصل ۳ بسته است و جدیدترین دورهٔ باز (دورهٔ ۱۴۰۵ فصل ۲) پیش از الان به پایان رسیده؛ برای ادامه، دورهٔ ۱۴۰۵ فصل ۳ را بازگشایی کنید","periodChoice":{"action":"OPEN_PERIOD_IN_PAST","naturalPeriod":{"id":"75d77e6c-e67f-4453-b420-2280b358317c","jalaliYear":1405,"quarter":3},"targetPeriod":{"id":"e0a6fcb6-5b83-4167-bee2-16f6884d4ff0","jalaliYear":1405,"quarter":2}}}
```

Matches VERIFY_ENV.md's own recorded card-19d measurement exactly (same error text, same action/period ids).

Post-check (psql): discrepancy still OPEN qty=5 source=STOCK_COUNT; StockMove count=18 (unchanged);
AccountingPeriod count=6 (unchanged). Row not resolved — per instructions, did not resolve it.

**Verdict: CONFIRMED.**

## Job 2 — Card 23 (OQ-1 = ج, perpetual/sequential moving average, card 04b `c34fb17e`)

Read PACK.md ق۵ before row ۱. ق۵ confirms OQ-1=ج and gives the hand-worked example for
the fixture's two-lot product; VERIFY_ENV's printed figure block (card 19d) gives this
fixture's own reference numbers: `VF19A-00001` qty=47, moving average `unitCost=11,333`
value=`532,651` (vs the old last-costed-inbound method `unitCost=14,000` value=`658,000`,
delta `−125,349`).

DB state confirmed matching VERIFY_ENV's printed figure block exactly before starting
(discrepancies, periods — psql, shown above for Job 1's baseline check, same DB).

### Row ۱ — two-lot product valuation — CONFIRMED

`GET /api/inventory/valuation?asOf=2026-10-27` as `admin@phase19.verify.local` (org A).
Line for `3822ddc2-...` (`VF19A-00001`): `qty=47, unitCost=11333, value=532651`.

Candidates: moving average (OQ-1 ج) = `11,333`/`532,651`; last-costed-inbound (old method)
= `14,000`/`658,000`. **The moving-average figure appeared** — matches fixture's printed
reference exactly, `value = 47 × 11,333 = 532,651` exactly. CONFIRMED.

### Row ۲ — uncosted + negative counters — NOT PROVEN (uncosted half); CONFIRMED (negative half)

Same payload: `uncostedProductCount=0`, `negativeQtyProductCount=2` (after row ۳'s freebie
resolve lifted the third negative product to qty=0 — see row ۳; **before** that resolve
it was `3`: `05b8a3b5-...` qty=−7, `7bdb4876-...` qty=−40, `ad719a8e-...` qty=−30, all
`value=0`). Negative half: **CONFIRMED** — non-zero, each line `value=0` despite a
non-null `unitCost`.

Uncosted half: **NOT PROVEN** — `uncostedProductCount=0` throughout this session, and
`psql` on org A's `StockMove` table (13 rows total) shows **no row with `unitCost IS NULL`
at all** — every inbound move (`PURCHASE`/`PRODUCTION_IN`) on every org-A product carries
a concrete `unitCost`; only outbound (`SALE`/`PRODUCTION_OUT`) rows have `unitCost=null`,
which `movingAverageCostAt` never reads (outbound moves only touch `runningQty`). Grepped
`packages/core/database/prisma/bazaar/scripts/phase19-verify-fixture.ts` for
`unitCost: null` — zero matches. **This fixture never seeds a qty>0/unitCost=null
product on org A** (card 19/19b/19c/19d's `must:` checklists don't list one either), so
this half of row ۲ cannot be observed on the current fixture without adding data by hand,
which is out of scope. Reporting as a fixture gap, not fixing it.

### Row ۳ — card 22 row ۳'s freebie product, recreated live — CONFIRMED

Card 22's resolutions don't survive the DB being recreated by 19d (after 22f/22g), so
recreated the SUPPLIER_FREEBIE resolution through the app exactly as
`verify-results/card22-rerun.md` row ۳ did, using this fresh DB's own ids (fixture's
VERIFY_ENV guide table): discrepancy `020fbdc4-4b20-49b1-8f9f-3f25ca6b1757`
(PRODUCTION_SHORTAGE, `VF19A-00003`/productY, qty=40), invoice
`b3f4a9aa-a34c-445b-ac2a-958b4c86f9eb`.

`POST /api/inventory/discrepancies/020fbdc4-.../resolve`
`{"kind":"SUPPLIER_FREEBIE","payload":{"purchaseInvoiceId":"b3f4a9aa-..."}}` as
`admin@phase19.verify.local` → 200, `stockMoveId=a638e68c-db70-46d4-abfd-ce7d74a25080`.

- `Product` `7bdb4876-...` `stockQty`: `-40 → 0` (psql). New `StockMove` `a638e68c`:
  `type=ADJUSTMENT qty=40 unitCost=222 inventoryDiscrepancyId=020fbdc4-...`.
- `PurchaseInvoiceItem` on `b3f4a9aa-...`: original line `959b8369` `landedUnitCost`
  `8000 → 6222`; new freebie line `ccf75f00` `isFreebie=true qty=40 netAmount=0
  landedUnitCost=222` (OQ-7 ج re-split by qty, same as `card22-rerun.md` row ۳ —
  freight 10,000 / 45 total units ≈222/unit). `PurchaseInvoice.total` unchanged `30,000`.
  Supplier balance sum unchanged `950,000`.
- **Quantity**: 40. **Average before** the freebie (only prior inbound, `PURCHASE
  qty=5@8000`, then fully consumed by `PRODUCTION_OUT qty=-45`): `8000` (qty=-40 at that
  point, so `value=0` but `unitCost` was still `8000` per the last-standing average).
  **Average after**: walking `movingAverageCostAt`'s three moves by hand (confirmed
  against the code's own reset rule, `valuation.ts` lines ~90-110): `PURCHASE +5@8000` →
  `avg=8000, runningQty=5`; `PRODUCTION_OUT -45` → `runningQty=-40` (avg untouched,
  outflow only); `ADJUSTMENT +40@222` → `runningQty<=0` so **avg resets to the new
  purchase's own cost**, `avg=222`, `runningQty=0`. So average goes `8000 → 222` — pulled
  down hard by the freebie/reset, and **not valued at zero** (the §۰-۳ bomb: the old
  method would have valued this lot's lifetime history at the literal freebie price;
  here the reset lands on `222`, the landed cost after OQ-7's freight re-split, never
  `0`, confirming it is not a zero-cost trap). Product no longer appears in `/inventory`
  lines (qty now `0`, excluded by design), so this was read from the raw `StockMove` row
  plus the algorithm, not the API directly — reported as such, not as an API field.

CONFIRMED (both the "not zero" claim and the qty/before/after numbers).

### Row ۴ — org A open period P&L — CONFIRMED

`GET /api/reports/period?jalaliYear=1405&quarter=3` (org A's `OPEN` period) as
`admin@phase19.verify.local` → `"computed":"live"`,
`openingInventoryValue=0, closingInventoryValue=1352681, cogs=-342681,
grossProfit=772681, netProfit=742681` (`operatingProfit=742681` too, no
nonOperating/depreciation terms).

Old-method comparison (last-costed-inbound × qty, hand-computed on the same live
inputs): the only product whose value differs between the two methods is
`VF19A-00001` (`14,000×47=658,000` vs `11,333×47=532,651`, delta `−125,349`, same
number PACK.md ق۵/VERIFY_ENV print) — every other org-A product's old-method and
new-method value is identical (single-lot products, or negative/zero-qty products
valued at `0` either way). So:
- `closingInventoryValue`: old `1,478,030` (`1,352,681 + 125,349`) → new `1,352,681`.
  **Down by 125,349.** CONFIRMED.
- `cogs = openingInventoryValue + purchasesValue − closingInventoryValue` (verified
  this formula reproduces the live `-342,681` exactly: `0+1,010,000-1,352,681`):
  old `-468,030` → new `-342,681`. **Up by 125,349** (less negative). CONFIRMED.
- `grossProfit = revenue − cogs` (verified: `430,000-(-342,681)=772,681`): old
  `898,030` → new `772,681`. **Down by 125,349.** CONFIRMED.
- `operatingProfit`/`netProfit = grossProfit − periodExpenses(30,000)`: old `868,030`
  → new `742,681`. **Down by 125,349**, same as grossProfit. CONFIRMED.
- `openingInventoryValue`: **unchanged, 0 both ways** — but by reading
  `collect-period-inputs.ts:200-263`, confirmed this is *not* the `OPENING_SEED` path
  the card names (that path only fires when no preceding `AccountingPeriod` exists at
  all); org A's `OPEN` Q3 has a preceding `CLOSED` Q2 (card 19c), so
  `openingInventoryValue` is `preceding.closingInventoryValue`, read straight off that
  stored row (psql on `bab540fa-...`: `closingInventoryValue=0`) — still a **stored,
  never-recomputed** number, same guarantee the card is really after, just via the
  "preceding period" branch rather than the "first period ever" `OPENING_SEED` branch
  the card's citation names. Noting the discrepancy in mechanism; the claim itself
  ("unchanged") holds. CONFIRMED (with this one nuance flagged).

### Row ۵ — CLOSED period snapshot, untouched — CONFIRMED

Used org C's `CLOSED` period (`e1888388-a987-4c00-bf54-ed7ec21128c0`, 1405 Q3, containing
now) — never written to, live, by this session (job 1/row ۳ touched only org B/org A).

`GET /api/reports/period?jalaliYear=1405&quarter=3` as `admin-c@phase19.verify.local` →
`"computed":"snapshot"`, `closingInventoryValue=0, netProfit=0`.

`psql`: `select "closingInventoryValue","netProfit" from "AccountingPeriod" where
id='e1888388-...'` → `closingInventoryValue=0, netProfit=0`.

**Byte-identical** (`0`/`0` both places) — no drift. This is also exactly the number
VERIFY_ENV.md itself records for all three orgs' never-closed-via-`closePeriod()`
periods ("the P&L snapshot columns are 0 on all three orgs — don't read them as real
numbers"), so "before this phase" and "right now" are the same `0`/`0`. **No closed
period's stored figures moved.** CONFIRMED — this is explicitly NOT a `❌`.

## Final DB state

`InventoryDiscrepancy`: org A `020fbdc4-...` now `RESOLVED` (SUPPLIER_FREEBIE, this
session's row ۳ recreation — the other org-A OPEN row `40ee915c-...` and org C's
`731cf041-...` untouched); org B `814fb608-...` still `OPEN` (job 1, no write).
`StockMove` total: 18 (fixture baseline) + 1 (row ۳'s freebie ADJUSTMENT) = **19**.
`AccountingPeriod`: unchanged, 6 rows, same statuses as the fixture (job 1's resolve
attempt was rejected with 409 before any write; row ۳'s resolve wrote no period row).

**`bazaar_phase17_verify` and `bazaar_phase21_verify` were not connected to, migrated, or
modified during this card** — every `psql`/API call in both jobs targeted
`bazaar_phase19_verify` via port `15432` only (confirmed by `select
current_database()` at the start of job 1); no command in this session referenced either
other DB name. `:4105` does **not** currently answer `200`
(`curl -o /dev/null -w '%{http_code}' http://localhost:4105/login` → `000`, connection
failed) — this matches VERIFY_ENV.md's own note that `:4105` was not running on this
station before this session started (`ss -ltn` showed nothing on `:4105`/`:4106`); this
session never started, stopped, or reconfigured anything on `:4105`/`:4106`, so this is
the station's pre-existing state, not a regression caused by this card.

Results file: /home/tech01/.claude/jobs/8d521299/tmp/card23-results.md
