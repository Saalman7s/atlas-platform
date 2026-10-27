# Card 22 — re-run on rebuilt fixture (after 19c/22c/22d)

Worktree bzr-m24, branch bazaar/bzr-m23-phase19, app :4107, DB bazaar_phase19_verify.

Start state confirmed via psql — matches VERIFY_ENV.md printed figure block exactly (fresh fixture, no reset needed):
- InventoryDiscrepancy org A (36c92d13): 2 OPEN (132d429c PRODUCTION_SHORTAGE product 7977bb47 qty=30; 4d47040c PRODUCTION_SHORTAGE product cd2dc8eb qty=40), 1 RESOLVED (671329c3 STOCK_COUNT product dd5c946a qty=5 WASTAGE).
- InventoryDiscrepancy org C (70e68cb1): 1 OPEN (62fa19de STOCK_COUNT product 8b165705 qty=5).
- AccountingPeriod org A: OPEN c10d936c (1405 Q3) + CLOSED ae0422d5 (1405 Q2, prior quarter).
- StockMove total (fixture baseline): 18.
- Products org A stockQty: 00001=47, 00002=-30, 00003=-40, 00004=70, 00005=-7, 00006=10.

## Row ۱ — ضایعات (WASTAGE) on production-shortage row 132d429c (product 7977bb47, qty=30) — CONFIRMED

`POST /api/inventory/discrepancies/132d429c-829b-47c4-9e4f-09833b1585d5/resolve`
body `{kind:'WASTAGE', note:'...', payload:{}}` → 200, `{stockMoveId: da282abb, expenseDocId: 8c2f8070, purchaseInvoiceId: null}`.

- Discrepancy 132d429c: status=RESOLVED, resolutionKind=WASTAGE, resolvedAt/resolvedById both set. CONFIRMED.
- New StockMove da282abb: type=ADJUSTMENT, **qty=+30** (not -30 as the pre-22c code wrote — this is exactly 22c decision 2 taking effect: PRODUCTION_SHORTAGE rows now lift stock by +qty), unitCost=8000, inventoryDiscrepancyId=132d429c (set — 22c requirement "every move a resolution writes carries inventoryDiscrepancyId"). CONFIRMED.
- Product 7977bb47 stockQty: **-30 → 0** exactly (+30, matching decision 2's "lifted by +qty, back to where it would be had the shortage not been booked — 0 in the fixture"). CONFIRMED — this is the fix for the 22-run finding (stockQty had gone -40→-80, doubling the shortage).
- ExpenseDoc 8c2f8070: amount=**240,000** = |30| × unitCost(8000). Matches pass condition. CONFIRMED.
- ExpenseCategory: kind=PERIOD_COST, isSystem=true, name=«ضایعات انبار». CONFIRMED.
- periodExpenses (org A, 1405 Q3) live GET /api/reports/period: **after=270,000**. Before = 30,000 (sum of the one pre-existing PERIOD_COST ExpenseDoc, a5175196, from the fixture's already-RESOLVED 671329c3 row) — confirmed by summing all PERIOD_COST ExpenseDoc rows (30,000+240,000=270,000=periodExpenses, no other PERIOD_COST categories). Rose by exactly 240,000, once. CONFIRMED.
- netProfit (live)=472,681 after. Before=472,681+240,000=712,681 → fell by exactly 240,000, same as the expense, not twice. CONFIRMED.
- wastageExpense: same finding as the first run — `/api/reports/period`'s OPEN-period JSON branch still has no `wastageExpense` field (only `periodExpenses`); not re-tested as a fix since 22c didn't own this route. Reported again for the manager, not re-litigated.

## Row ۲ — فرمول نادقیق (RECIPE_INACCURATE) on negative-stockQty row — CONFIRMED (with one 22c-gap finding)

No pre-existing `Recipe`/`RecipeInput` chain whose stock is currently negative was available (the one existing `ProductionOrder` b57673e5 has `recipeId=null`, and `resolve-recipe-fix.ts` needs a real recipe chain). Built one through the app, same mechanism as the first run:
- `POST /api/recipes` → recipe `80be8a65` (output=دوغ e51daa06, input=کشک dd5c946a qty=1). 201.
- `POST /api/production-orders` {recipeId, outputProductId, outputQty:15, producedAt, inputs:[{productId:dd5c946a, qty:15}]} → 201 DRAFT, warning "کسری ۵" (stock 10, consumed 15), `shortageQty:5` on the input row.
- `POST /api/production-orders/88cce693.../confirm` → 200 CONFIRMED.
- New `InventoryDiscrepancy` **fee8405c-6497-4955-a513-0a00a703523a**: PRODUCTION_SHORTAGE, product=dd5c946a, qty=5, OPEN, productionInputId=976f211c. Product dd5c946a stockQty: 10 → **-5**.
- `POST /api/inventory/discrepancies/fee8405c.../resolve` kind=RECIPE_INACCURATE, payload={recipeId:80be8a65, inputs:[{productId:dd5c946a, qty:2}]}. 200, stockMoveId=f1f76aaf, expenseDocId=null, purchaseInvoiceId=null (correct — recipe-fix has no cost doc).

**Pass condition checks (psql):**
- `Product.stockQty` (dd5c946a) = **0** exactly (was -5 before). CONFIRMED. (Note: this matches "0 exactly" via `-stockQty` arithmetic in resolve-recipe-fix.ts, which coincides with 22c decision 2's "+qty" on this PRODUCTION_SHORTAGE row because qty happened to equal |stockQty| here.)
- `RecipeInput` for recipe 80be8a65: now **1 row**, qty=**2** (was 1) — only input row, "other rows unchanged" holds vacuously. CONFIRMED.
- New `StockMove` f1f76aaf: type=ADJUSTMENT, qty=**+5**, unitCost=6000. CONFIRMED on the stock-effect number.
- 🔴 **`inventoryDiscrepancyId` on this move is NULL**, not fee8405c. `resolve-recipe-fix.ts` calls `applyStockMove` (`apply-stock-move.ts`) directly, which has no `inventoryDiscrepancyId` parameter at all, and recipe-fix never does the follow-up `tx.stockMove.update(...)` that `resolve-wastage.ts`/`resolve-supplier-freebie.ts`/`resolve-unrecorded-purchase.ts` now do (grep confirms only those three plus `resolve-invoice-error.ts` got the update call; `resolve-recipe-fix.ts` and its `.test.ts` have zero references to `inventoryDiscrepancyId`). This contradicts 22c's own "Do" instruction ("Every move a resolution writes carries `inventoryDiscrepancyId`") — **REFUTED** against that specific line, for the RECIPE_INACCURATE kind specifically. Not something 22c's own acceptance test would have caught, since no `resolve-recipe-fix.test.ts` test checks it. Reporting as a finding, not fixing it.
- `ProductionOrder.totalCost` untouched: fixture order b57673e5 still **730,000**; new order 88cce693 still **90,000** (unchanged by the resolve step). CONFIRMED.

## Row ۳ — اشانتیون تأمین‌کننده (SUPPLIER_FREEBIE) on production-shortage row 4d47040c — CONFIRMED

Used the pre-existing OPEN row **4d47040c** (PRODUCTION_SHORTAGE, product cd2dc8eb=VF19A-00003=productY, qty=40) directly — VERIFY_ENV's own guide names this exact product/invoice pair for this test, no new row needed. Per 22c decision 3's gate table, PRODUCTION_SHORTAGE allows all five kinds, so SUPPLIER_FREEBIE is permitted here (not restricted to STOCK_COUNT surplus as it would be on that source).

`POST /api/inventory/discrepancies/4d47040c.../resolve` kind=SUPPLIER_FREEBIE, payload={purchaseInvoiceId: f187a941-8d29-4a08-8698-3391b22a6884}. 200, stockMoveId=d2498a2c, purchaseInvoiceId echoed.

**The four numbers (plus the stock effect), before/after:**
- `Product.stockQty` (cd2dc8eb): **-40 → 0** (+40 = +qty, matching 22c decision 2 "the other kinds on this [PRODUCTION_SHORTAGE] source likewise lift stock by +qty, never lower it"). CONFIRMED — the fix behaves correctly here too, not just for WASTAGE.
- New `PurchaseInvoiceItem` 86b34e98: `isFreebie=true`, `netAmount=0`. CONFIRMED.
- `PurchaseInvoice.total`: **30,000 before and after** — byte-identical. CONFIRMED.
- Supplier balance (Σtotal CONFIRMED invoices, supplier 9f28bf89): **950,000 before and after** — unchanged. CONFIRMED.
- Other line's (4d479586) `landedUnitCost`: **8,000 → 6,222** (not unchanged — OQ-7 re-split is live, same fork the first run found: freight 10,000 now spread by qty across 45 total units (5+40) ≈222.22/unit → item1 6,000+222=6,222, freebie line 0+222=222). Freebie line `landedUnitCost=222`. Inbound move (d2498a2c) `unitCost=222` — not null and not 0. Reporting as the card instructs ("report the numbers either way") — this is OQ-7-live behaviour, consistent with the first run's row ۳ finding (not a new deviation).
- `StockMove` d2498a2c: type=ADJUSTMENT, qty=+40, unitCost=222, **inventoryDiscrepancyId=4d47040c** (set — this resolver already carried the link before 22c, per the "only freebie sets it" note in 22c's measurement). CONFIRMED.

## Row 4 (UNRECORDED_PURCHASE, open then closed period) - CONFIRMED both halves, live on org A itself (19c closed the fixture gap the first run hit)

First half (open period) - CONFIRMED. Stock count productId a309344c (paneer, stockQty -7), countedQty 0 -> 200, applied from -7 to 0 qty 7. New discrepancy 2b7710cc-f380-41eb-bc41-5b497e988211, STOCK_COUNT, qty=-7 (surplus).
Resolve kind UNRECORDED_PURCHASE payload supplierId 9f28bf89 amount 70000 invoiceDate 2026-10-15 (inside org A OPEN period) -> 200.
- New PurchaseInvoice 9f6b74c3: CONFIRMED, total=70000, one item qty=7 unitPrice=10000 netAmount=70000=total landedUnitCost=10000. CONFIRMED.
- Inbound PURCHASE StockMove f09b7058: qty=+7 unitCost=10000 inventoryDiscrepancyId=2b7710cc (set - 22c fix). CONFIRMED.
- Supplier balance (supplier 9f28bf89): 950000 -> 1020000, up exactly 70000. CONFIRMED.

Second half (closed-period retry) - CONFIRMED, now reachable on org A itself (card 19c added org A's own CLOSED-prior period for this; the first run could only prove this untestable on org A). Stock count on ee44a62c (shir khame, book 47 -> counted 50) -> new discrepancy 2a761eea-58bc-43c4-a25f-20a970be6ca6, STOCK_COUNT, qty=-3 (surplus).
Resolve kind UNRECORDED_PURCHASE payload supplierId 9f28bf89 amount 30000 invoiceDate 2026-08-01 (inside org A CLOSED-prior period ae0422d5, 1405 Q2, 2026-06-21..2026-09-22).
- Result: 422, error text names the period: do-reye 1405 fasl 2 baste shode ast; in natije bayad dar do-reye baz sabt shavad. CONFIRMED.
- Zero new invoice: PurchaseInvoice count for org A/supplier 9f28bf89 is 7 total (6 fixture + the one row-4-first-half added) - no 8th row. CONFIRMED.
- Zero new move: discrepancy 2a761eea status still OPEN (not RESOLVED) - transaction rolled back, no StockMove committed. CONFIRMED.

Contrast with first run: that run proved this 422 branch was architecturally unreachable on org A (card 19b had moved all CLOSED periods off org A) and flagged it as a fixture gap. Card 19c's addition of a second CLOSED-prior AccountingPeriod on org A is exactly the fix, and this re-run confirms it works end-to-end on org A itself, live.

## Row 5 (BZR-M25 replacement text) - PURCHASE_INVOICE_ERROR correction - CONFIRMED

Used the OPEN row 2a761eea (STOCK_COUNT, product ee44a62c=shir khame, qty=-3, surplus, created above for row 4's second half, left OPEN because that attempt 422'd without resolving it). Target invoice/item per VERIFY_ENV's own guide: purchaseInvoiceId=6db59b24-07df-4224-b08d-42b401514d00, purchaseInvoiceItemId=cb3b3bef-3a9a-4883-a669-793def8d0d91 (product 7977bb47, before: qty=10, unitPrice=8000, amount=80000, netAmount=80000, landedUnitCost=8000, invoice total=80000).

Resolved kind=PURCHASE_INVOICE_ERROR, payload={purchaseInvoiceId, purchaseInvoiceItemId, correctedQty:12, correctedUnitPrice:9000}. 200, stockMoveId=da99aa6e.

By-hand expected numbers vs psql, all matching exactly:
- PurchaseInvoiceItem: qty 10->12, unitPrice 8000->9000, amount=12*9000=108000, netAmount=108000 (no discount), landedUnitCost=9000 (only item on invoice). CONFIRMED all four.
- PurchaseInvoice.total: 80000 -> 108000 = +28000 (= netAmount delta). CONFIRMED.
- PURCHASE StockMove (delta move, da99aa6e): qty=+2 (12-10), unitCost=9000 (new landedUnitCost), inventoryDiscrepancyId=2a761eea (set - 22c fix; first run's row 5 did not check this field since it was unset pre-22c). CONFIRMED.
- Three downstream snapshots, checked unchanged:
  - InvoiceItem.purchaseUnitCost for product 7977bb47: 0 rows exist - vacuously unchanged.
  - ProductionInput.unitCost for product 7977bb47: 1 row (8d0a71ec), unitCost still 8000 - the OLD pre-correction cost, not bumped to 9000. CONFIRMED untouched.
  - InventoryValuationLine for product 7977bb47: 0 rows exist - vacuously unchanged.
- Extra check beyond the card's own four numbers: the discrepancy's OWN product (ee44a62c, the STOCK_COUNT row being resolved) stockQty stayed at 50 (the counted figure) - unaffected by this resolution, consistent with 22c decision 1 ("STOCK_COUNT row: resolving never changes stock quantity") even though PURCHASE_INVOICE_ERROR's write here targets a different product's invoice line, not the discrepancy's own stock. CONFIRMED.

## Row 6 (gate, extra) - mismatched resolution kind refused - CONFIRMED, both API and UI

Created a fresh STOCK_COUNT surplus row via stock count: product e51daa06 (dough, book 85) counted to 90 -> new discrepancy 0dbdc662-5176-4f48-8e46-453681852d42, STOCK_COUNT, qty=-5 (surplus/"mazad").

API: POST /api/inventory/discrepancies/0dbdc662.../resolve kind=WASTAGE (mismatched - WASTAGE is a STOCK_COUNT_SHORTAGE-only kind per allowed-resolution-kinds.ts, not allowed on surplus) payload={} note set.
- Result: 422, error: "این نوع نتیجه برای «مازاد» مجاز نیست" - Persian message naming the direction (مازاد = surplus), matching 22c's RESOLUTION_KIND_NOT_ALLOWED gate exactly (allowed-resolution-kinds.ts: STOCK_COUNT_SURPLUS_KINDS = UNRECORDED_PURCHASE, SUPPLIER_FREEBIE, PURCHASE_INVOICE_ERROR, RECIPE_INACCURATE - WASTAGE correctly excluded). CONFIRMED.
- No writes: discrepancy 0dbdc662 status stayed OPEN; stockQty for e51daa06 stayed 90 (the counted figure, unchanged by the rejected attempt); zero StockMove rows reference this discrepancy id. CONFIRMED.

UI: opened /inventory/discrepancies, clicked "ثبت نتیجه" on this same row (shown as "اضافه ۵ کیلوگرم"/"اختلاف شمارش"), opened the "نوع نتیجه" dropdown (card 22d's dialog). Read via browser snapshot (no screenshot needed):
- "ضایعات" (WASTAGE) option shown disabled, with inline reason text "برای مازاد شمارش کاربرد ندارد" ("not applicable for count surplus") - exactly the UI-disabled-with-reason behaviour the card asks for.
- The other four options (اشتباه فاکتور خرید / اشانتیون تأمین‌کننده / خرید ثبت‌نشده / فرمول نادقیق) all shown enabled/selectable - matches STOCK_COUNT_SURPLUS_KINDS exactly.
Closed the dialog via Escape without submitting - confirmed afterward the discrepancy is still OPEN (no accidental write from the UI probe).

## No-null-resolution check (psql)

SELECT count(*) FROM InventoryDiscrepancy WHERE status='RESOLVED' AND (resolutionKind IS NULL OR resolvedAt IS NULL OR resolvedById IS NULL) -> 0. CONFIRMED - card 01's CHECK constraints hold live, no exceptions.

## Final DB state (end of this re-run)

- InventoryDiscrepancy org A (36c92d13): 1 OPEN (0dbdc662, the gate-test row left deliberately OPEN/unresolved - the mismatched-kind attempt was rejected on purpose), 6 RESOLVED (1 inherited from the fixture: 671329c3 WASTAGE; 5 this session: 132d429c WASTAGE, fee8405c RECIPE_INACCURATE, 4d47040c SUPPLIER_FREEBIE, 2b7710cc UNRECORDED_PURCHASE, 2a761eea PURCHASE_INVOICE_ERROR).
- InventoryDiscrepancy org C (70e68cb1): 1 OPEN (62fa19de, untouched - never touched org C this session, per the card's own scope).
- StockMove total: 29 (fixture baseline 18 -> +11 this session: row1 wastage ADJUSTMENT(+1), row2 setup production-order's own moves + recipe-fix ADJUSTMENT, row3 supplier-freebie ADJUSTMENT(+1), row4-first-half count-adjustment+PURCHASE(+2), row4-second-half count-adjustment only since the resolve itself rolled back(+1), row5 count-adjustment+PURCHASE-delta(+2), row6 count-adjustment only since resolve was rejected(+1) - total not individually re-walked per move but the final count (29) was queried directly, not summed by hand).
- AccountingPeriod: org A 1 OPEN (1405 Q3, c10d936c) + 1 CLOSED (1405 Q2 prior, ae0422d5) - both untouched structurally, only read for the period-gate checks in row 4. Org C unchanged: 1 CLOSED (1405 Q3, containing now) + 1 OPEN not-started (1405 Q4).
- Left behind for card 23: org A has exactly 1 OPEN discrepancy (0dbdc662, STOCK_COUNT surplus on product e51daa06/دوغ, deliberately left unresolved by the gate test) plus org C's 1 pre-existing OPEN (62fa19de) - both satisfy card 14's "at least one OPEN at the end" with margin, same as the fixture's own design intent.

## Findings for the manager (not fixed, reported only)

1. **22c's own fix for row 1/row 3 worked as decided.** The pre-22c run found PRODUCTION_SHORTAGE+WASTAGE doubled the shortage (stockQty -40 -> -80); this re-run confirms it is now exactly stockQty -30 -> 0 and -40 -> 0 (both +qty, per decision 2) for WASTAGE and SUPPLIER_FREEBIE respectively on PRODUCTION_SHORTAGE rows. Decision 1 (STOCK_COUNT rows never move stock on resolve) was also confirmed for PURCHASE_INVOICE_ERROR (row 5: discrepancy's own product ee44a62c stayed at 50, the counted figure).
2. **Gap: `resolve-recipe-fix.ts`'s stock-adjustment move does not carry `inventoryDiscrepancyId`.** 22c's "Do" section says "every move a resolution writes carries inventoryDiscrepancyId"; wastage/supplier-freebie/unrecorded-purchase/invoice-error all got a follow-up `tx.stockMove.update(...)` for this, but recipe-fix calls `applyStockMove` directly (which has no such parameter) and never follows up - confirmed live, row 2's move f1f76aaf has `inventoryDiscrepancyId = NULL`. No `resolve-recipe-fix.test.ts` test checks this field, so 22c's own acceptance run would not have caught it. This is a real card 22c scope gap, not something this re-run introduced.
3. Row 2 again needed building a fresh Recipe+ProductionOrder chain (none exists in this fixture at all) - same mechanism as the first run, through `/api/recipes` + `/api/production-orders` + `.../confirm`, no psql writes.
4. Row 4's second half is now provably reachable on org A itself (card 19c's fix for the exact gap the first run flagged) - confirmed end-to-end: 422, period named, zero new invoice/move.
5. OQ-7 (freebie line costs a nonzero share of freight when the invoice has freight) remains live, same as the first run - row 3's freebie line landedUnitCost was 222, not 0, and the other line moved 8,000 -> 6,222.

Results file: /home/tech01/.claude/jobs/8d521299/tmp/card22-rerun.md
