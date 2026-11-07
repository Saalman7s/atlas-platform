# Card 21 — verify results

DB state at start: matched fixture exactly (no reset needed) — 4 InventoryDiscrepancy rows (A: 2 OPEN PRODUCTION_SHORTAGE + 1 RESOLVED STOCK_COUNT; C: 1 OPEN STOCK_COUNT), 3 AccountingPeriod rows (A: OPEN ف۳; C: CLOSED ف۳ + OPEN ف۴ not started), 18 StockMove rows.

## Row ۱ — org A ADMIN, /inventory/discrepancies

PASS (mostly) — one sub-claim REFUTED.

- Logged in as admin@phase19.verify.local, landed on /pos, navigated to /inventory/discrepancies.
- Page lists 2 open rows: "پودر پروتئین آزمایشی ... ۱۴۰۵/۰۸/۰۴ · کسری تولید ... باز ... کسری ۳۰ کیلوگرم" and "طعم‌دهندهٔ آزمایشی ... ۱۴۰۵/۰۸/۰۴ · کسری تولید ... باز ... کسری ۴۰ کیلوگرم". Jalali dates CONFIRMED (۱۴۰۵/۰۸/۰۴). Persian source label CONFIRMED («کسری تولید»); did not see «اختلاف شمارش» row on this org-A open list (org A's open rows are both PRODUCTION_SHORTAGE per fixture — card's "اختلاف شمارش" label exists as a filter button so the UI supports it, just not exercised by org A's open set). Status badge shows «باز» (localized OPEN) — CONFIRMED as the OPEN badge.
- Sidebar: opened the nav drawer, found «دفتر مغایرت» listed under the «کالا» group, link to /inventory/discrepancies, with NO «به‌زودی»-style badge (unlike «حقوق و دستمزد» and the two integrations items, which do show «در فاز ۲۴»). CONFIRMED.
- Clicked «ثبت نتیجه» on the first open row, opened the «نوع نتیجه» dropdown: all 5 options rendered — ضایعات، اشتباه فاکتور خرید، اشانتیون تأمین‌کننده، خرید ثبت‌نشده، فرمول نادقیق. **None of the 5 appeared disabled** (no greyed-out styling, no aria-disabled, confirmed visually via screenshot) and **no «در انتظار تصمیم» text exists anywhere in the rendered page** (browser_find: 0 matches). A repo-wide grep of apps/bazaar/ for the literal string «در انتظار تصمیم» also returns zero matches — the hint does not exist in the code at all.
- **REFUTED**: "The two blocked resolution kinds appear disabled with the «در انتظار تصمیم» hint, not hidden." — Per PACK.md's ownership table, cards 08/09/10/11/12 (all 5 resolution-kind handlers) are marked ✅ done, and 11w wired all of them into the static registry. There is no resolution kind left blocked in this build; the UI offers all 5 kinds, fully enabled. This card-21 row's premise (that 2 kinds would still be blocked) appears to describe stale project state from before cards 08–12 landed — not a bug in the live app, but the row's expected observation does not match what the app actually shows.

## Row ۲ — psql, ledger Σqty vs ProductionInput.shortageQty

CONFIRMED.

- Production order `b062c285-7e41-4b69-a0f3-1e0baa32f02d` (the one referenced by both OPEN org-A discrepancies' "سند تولید منبع" link).
- `ProductionInput` rows with shortageQty>0 for this order: productId=019487a3... shortageQty=40, productId=9ee1af34... shortageQty=30 → Σ shortageQty = **70**.
- `InventoryDiscrepancy` rows (source=PRODUCTION_SHORTAGE) linked via productionInputId to those same inputs: qty=40, qty=30 → Σ qty = **70**.
- Equal: 70 = 70. CONFIRMED.
- `SELECT count(*) FROM "InventoryDiscrepancy" WHERE "productId" IS NULL` across the whole table (all 4 rows, not just this order) → **0**. CONFIRMED no null productId.

## Row ۳ — org A ADMIN, inventory count differing from system qty

CONFIRMED.

- Product: VF19A-00004 «دوغ تولیدی آزمایشی» id=1e14b6b6-2fbf-443d-a782-93d5b454a0e0, system qty 70 (matched fixture). Entered counted figure **75** on /inventory, description «شمارش تست کارت ۲۱ — ردیف ۳», submitted via «ثبت اصلاح (۱ کالا)». UI table updated the row to show 75 immediately.
- psql: `Product.stockQty` = **75** — matches the counted figure exactly. CONFIRMED.
- New `StockMove` row `471a2082-9356-400e-9d14-ef37d082219f`: type=ADJUSTMENT, qty=5 (inbound, +5 = 75-70), **unitCost=10429 (not null)**. This is the OQ-2 value — **OQ-2 = الف) میانگین همان کالا** (same-product moving average at the moment of the move), per PACK.md's answer log; 10429 is that moving-average figure. CONFIRMED not null.
- New `InventoryDiscrepancy` row `0bffdaec-d5f1-4358-961d-3a1fc63e707d`: source=STOCK_COUNT, productId=1e14b6b6..., **qty=-5 (signed)**, status=OPEN. CONFIRMED one row, signed qty.

Left behind: this count created one new OPEN discrepancy on org A (now 3 OPEN total: the 2 pre-existing PRODUCTION_SHORTAGE rows + this new STOCK_COUNT row) and one new StockMove. This is deliberate per-card live-write behavior — flagged for card 22, which inherits this state (see final DB state below).


**Correction on Row ۱** (per coordinator): the sub-claim about "two blocked resolution kinds disabled with «در انتظار تصمیم» hint" reflects **outdated card text**, not a product bug — all five resolution kinds are meant to be live as of this build (cards 08–12 all shipped ✅ per PACK.md). Re-classifying that finding as "card text outdated," not REFUTED/failure. The rest of row ۱ (Jalali dates, Persian source labels, OPEN badge, sidebar entry with no «به‌زودی» badge) remains CONFIRMED.

## Row ۴ — count against org C (CLOSED period containing now)

CONFIRMED.

- (Session note: a stray navigation to `localhost:4100/login` interrupted the browser mid-row — unrelated app in the shared browser context; this session never intentionally touched :4100/:4105/:4106. Re-navigated back to :4107 and re-logged in as admin-c to recover.)
- `StockMove` count before: **19**.
- Logged in as `admin-c@phase19.verify.local` (org C, confirmed via header "نمونهٔ ایزولهٔ دوم — فیکسچر فاز ۱۹ (C)"), went to /inventory, product VF19C-00001 (چسب نواری آزمایشی, id=6fbbceda-...), system qty 25 (matched fixture). Entered counted figure **20** (differs from 25), description filled, submitted.
- Request: `POST /api/inventory/count` → **409 Conflict**. Response body: `{"success":false,"error":"دورهٔ ۱۴۰۵ فصل ۳ بسته شده است؛ این اصلاح باید در دورهٔ باز ثبت شود"}` — Persian message naming the exact CLOSED period (۱۴۰۵ فصل ۳ = org C's CLOSED period from the fixture). CONFIRMED 409 + named-period message.
- `StockMove` count after: **19** — identical to before. CONFIRMED no write occurred.
- `Product.stockQty` also unchanged at 25 (sanity double-check beyond the card's own ask).
- This is the ق۱۲ hole closed, live — matches card 03's fix (✅ c323b4e9 per PACK.md).

## Row ۵ — org A ADMIN, close preflight with OPEN discrepancies (BZR-M26 run)

CONFIRMED.

- Pre-state: org A had 2 OPEN (10be9f0c productId=019487a3, 2207f78c productId=9ee1af34), both PRODUCTION_SHORTAGE — the row-۳ STOCK_COUNT row (0bffdaec) had already been resolved WASTAGE by the interrupted run.
- Login: admin@phase19.verify.local (provider id `password`, field `identifier`).
- GET /api/periods/39f9bc89-3575-41ce-b523-54013f92677e/preflight → 200, ready:false, OPEN_INVENTORY_DISCREPANCY blocker: "۲ مغایرت انبار باز برای کالای «طعم‌دهندهٔ آزمایشی...»، «پودر پروتئین آزمایشی...» ثبت شده...". Both products named.
- POST .../close {} → 422, same findings, refused.
- POST .../close {"acknowledgedWarnings":["OPEN_INVENTORY_DISCREPANCY"]} → still 422 — ack does not bypass a blocker.
- Resolved 2207f78c as WASTAGE → 200, new StockMove + ExpenseDoc.
- Preflight again → "۱ مغایرت انبار باز برای کالای «طعم‌دهندهٔ آزمایشی...»" — count ۲→۱, the resolved product's name gone.

## Final DB state (end of card 21)

- InventoryDiscrepancy: org A 1 OPEN (10be9f0c, PRODUCTION_SHORTAGE, product stockQty −40) + 3 RESOLVED (all WASTAGE); org C 1 OPEN (unchanged).
- AccountingPeriod: org A 1 OPEN; org C 1 CLOSED + 1 OPEN-not-started (unchanged).
- StockMove: 21 total (19 at card-21 start → +1 row ۳ → +1 row ۵).

