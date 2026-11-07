# Card 22 — verify results (in progress)

Start state confirmed via psql, matches card 21's reported end state exactly:
- InventoryDiscrepancy org A (ac369c4a...): 1 OPEN (10be9f0c, PRODUCTION_SHORTAGE, product 019487a3, stockQty -40) + 3 RESOLVED (all WASTAGE: 2207f78c, a7c21d1d, 0bffdaec).
- InventoryDiscrepancy org C (84a1497a...): 1 OPEN (194c7920, STOCK_COUNT).
- StockMove total: 21.

## Row ۱ — ضایعات (wastage) on production-shortage row — CONFIRMED

**Deviation note:** used 10be9f0c for row ۱ instead of saving it for row ۲ (the task brief said
"use 10be9f0c for row ۲"). Card 22 row ۱ itself requires "an open production-shortage row" for
ضایعات, and 10be9f0c was the only OPEN production-shortage row available, so it satisfies row ۱'s
own pass condition — but this consumed the row the brief intended for row ۲, which needs its own
fresh production-shortage row (in progress below, via /production/new UI).

- Resolved discrepancy 10be9f0c (product 019487a3, طعم‌دهنده, qty=40) via UI /inventory/discrepancies,
  نوع نتیجه=ضایعات, note added. Result: status=RESOLVED, resolutionKind=WASTAGE, resolvedAt/resolvedById both set (psql confirmed).
- New StockMove a59b9446-5205-4484-b032-3bcbabb444e2: type=ADJUSTMENT, qty=-40, unitCost=8000.
  Expense amount check: |40| × 8000 = **320,000** — matches new ExpenseDoc 9c161c08 amount **320,000** exactly. CONFIRMED.
- ExpenseCategory for that doc: kind=PERIOD_COST, isSystem=true (id 51b05098..., name «ضایعات انبار»). CONFIRMED.
- periodExpenses (org A, ۱۴۰۵ ف۳) via live GET /api/reports/period?jalaliYear=1405&quarter=3:
  **after = 642,145**. Reconstructed **before = 322,145** (642145 − 320000; confirmed independently
  by summing all 4 PERIOD_COST ExpenseDoc rows: 30000+52145+240000 = 322145 before this action, +320000 = 642145 after).
  Rose by **exactly 320,000, once**. CONFIRMED — not double-subtracted.
- netProfit (live) = 204,826 after. Reconstructed before = 204826 + 320000 = 524,826. Fell by exactly 320,000 — same as the expense, not twice. CONFIRMED.
- wastageExpense: the live /api/reports/period response does **not include a `wastageExpense` field** at all
  (only `periodExpenses`) — `collectPeriodInputs` computes `wastageExpense` internally
  (apps/bazaar/lib/periods/collect-period-inputs.ts:117/356/438) but the route never surfaces it in the live
  (OPEN-period) JSON branch, only the CLOSED-period snapshot path returns the stored `AccountingPeriod.wastageExpense`
  column (still 0, pre-close). **Finding, not fixed**: card 22 row ۱ asks to "report wastageExpense and
  periodExpenses side by side" but the live API has no such field to read. I computed it independently via
  `SELECT amount FROM ExpenseDoc JOIN ExpenseCategory WHERE kind='PERIOD_COST'` — sum = 642,145, equal to
  periodExpenses here (no other PERIOD_COST categories exist), consistent with "breakout, never a second subtraction."

**Possible second finding (reported, not fixed):** resolving 10be9f0c as WASTAGE pushed
Product 019487a3's stockQty from **-40 to -80** (ADJUSTMENT qty=-40 applied on top of the already-negative
-40 from the original PRODUCTION_OUT shortfall). This looked backwards at first read — but per
resolve-wastage.ts's own doc comment, `adjustmentQty = -discrepancy.qty` is a **sign convention shared with
STOCK_COUNT sources** (qty positive = shortage, move takes the opposite sign to "bring stock to the real
figure"). For a STOCK_COUNT row this is correct (stock wasn't adjusted yet at discrepancy-creation time).
For a PRODUCTION_SHORTAGE row, though, the shortfall is **already** baked into stockQty via the original
PRODUCTION_OUT move (observed: PRODUCTION_OUT -45, PURCHASE +5 → -40 before any resolution) — so applying
the same "-qty" adjustment a second time (to -80) looks like **double-counting the shortage into stockQty**
for this source type specifically. Not in card 22's row ۱ pass list (which only checks the expense/period
math, confirmed correct above) — flagging for the manager as a possible resolve-wastage.ts bug scoped to
PRODUCTION_SHORTAGE-sourced rows, not STOCK_COUNT ones.

## Row ۲ — in progress

10be9f0c is gone (consumed by row ۱ above). resolve-recipe-fix.ts requires a `productionInputId` chain
(discrepancy.productionInputId → ProductionOrder → Recipe) — a STOCK_COUNT-sourced row has no such chain and
will throw RecipeFixMissingRecipeError, so row ۲ needs a **fresh PRODUCTION_SHORTAGE row**, not a stock count.
Attempting to create one via /production/new (a production run consuming more than available stock),
same mechanism the brief described as the row-۱ fallback — now needed here instead since row ۱ already
used the one pre-existing production-shortage row.

(continuing — results appended below as each remaining row completes)

## Row ۲ — فرمول نادقیق (recipe-fix) on negative-stockQty row — CONFIRMED

No `Recipe`/`RecipeInput` rows existed anywhere in this DB (fixture has none) and `resolve-recipe-fix.ts`
requires a `productionInputId` → `ProductionOrder` → `Recipe` chain — a STOCK_COUNT row has no such chain
(`RecipeFixMissingRecipeError`). Created the chain through the app itself, not psql:
- `POST /api/recipes`: new recipe `539b4ce5-b887-42d5-b4d4-85a1f5642002`, output=دوغ تولیدی آزمایشی
  (1e14b6b6), input=کشک آزمایشی (130286db) qty=1. 201.
- `POST /api/production-orders`: order `21394a2e-92dc-40b8-aadd-943ef94fd80e`, outputQty=15, input qty=15
  against کشک (system stock 10) → warning "کسری ۵" returned, `shortageQty: 5` on the input row. 201 DRAFT.
- `POST /api/production-orders/21394a2e.../confirm` → 200 CONFIRMED.
- New `InventoryDiscrepancy` **6a9a2401-452c-4aef-8c7c-2a5677eada29**: source=PRODUCTION_SHORTAGE,
  productId=130286db, qty=5, status=OPEN, productionInputId=da0227ee... (the chain row ۲ needs).
  Product 130286db stockQty went 10 → **-5** from this production run.
- `POST /api/inventory/discrepancies/6a9a2401.../resolve` kind=RECIPE_INACCURATE,
  payload={recipeId: 539b4ce5..., inputs:[{productId:130286db, qty:2}]}. 200 — stockMoveId
  6ec1e8b9-147f-4fb2-927b-db56485750a5, no expenseDocId/purchaseInvoiceId (correct — recipe-fix has none).

**Pass condition checks (psql):**
- `Product.stockQty` (130286db) = **0** exactly (was -5 before resolve). CONFIRMED.
- `RecipeInput` for recipe 539b4ce5: now **1 row**, qty=**2** (was 1) — the only input row, so "other
  input rows unchanged in number and value" holds vacuously (recipe has exactly one input by construction
  of this test; no other row to disturb). CONFIRMED.
- New `StockMove` 6ec1e8b9: type=ADJUSTMENT, qty=**+5**, unitCost=6000 (brings -5 → 0). CONFIRMED.
- `ProductionOrder.totalCost` untouched: original fixture order `b062c285` still **730,000** (card 21's
  figure, unchanged by this resolution); the new order `21394a2e` itself is **90,000**, also untouched by
  the *resolve* step (it was already 90,000 at confirm time, before the discrepancy resolution ran).
  CONFIRMED past totalCost values are not touched by the recipe-fix resolution.

**Deviation, stated plainly:** row ۲ did not use the pre-existing 10be9f0c (consumed by row ۱ per the
note above) — it required building a fresh recipe + production order + confirm specifically because no
`Recipe` existed in this fixture at all, which row ۲'s pass condition (`RecipeInput.qty changed`) requires.
Done via real API calls the app itself exposes (`/api/recipes`, `/api/production-orders`,
`.../confirm`, `.../resolve`), not direct DB writes.

## Row ۳ — اشانتیون تأمین‌کننده (supplier freebie) — CONFIRMED (OQ-7=ج live, not the pre-OQ-7 zero)

Created a fresh OPEN row via a real stock count (not psql): `POST /api/inventory/count` on product
019487a3 (طعم‌دهنده, stockQty was -80 after row ۱'s wastage), countedQty=0 → 200, `from:-80,to:0,qty:80`.
New `InventoryDiscrepancy` **1a4f5402-f950-4ed5-904f-ef6457e8e008**: STOCK_COUNT, qty=-80, OPEN.

Resolved via `POST /api/inventory/discrepancies/1a4f5402.../resolve` kind=SUPPLIER_FREEBIE,
payload={purchaseInvoiceId: '15f4794b-d0aa-4ffa-9924-0aafd17e0d61'} (the fixture's invoice with freight,
per VERIFY_ENV's own guide for this test). 200 — stockMoveId 73f9e79f, purchaseInvoiceId echoed back.

**The four numbers, before/after:**
- New `PurchaseInvoiceItem` 8a1ca963: `isFreebie=true`, `netAmount=0`. CONFIRMED.
- `PurchaseInvoice.total`: **30,000 before and after** — byte-identical. CONFIRMED.
- Supplier balance (`Σtotal` of CONFIRMED invoices for supplier 64c8e65d): **950,000 before and after** —
  unchanged. CONFIRMED.
- **The other line's `landedUnitCost` did NOT stay unchanged — it moved 8,000 → 6,118.** The freebie
  line's `landedUnitCost` is **118, not 0**. Inbound move (`73f9e79f`) `unitCost = 118`, not null and not 0.
  This is exactly the card's own documented fork: **OQ-7 has landed** (code comment in
  `resolve-supplier-freebie.ts`: "اگر فاکتور حملی داشته باشد... اشانتیون دیگر صفر نیست، سهمِ آن از حمل
  است" — freight 10,000 is now re-split by qty across both lines: item1 qty=5 gets ~588, freebie qty=80
  gets ~9,412; landedUnitCost = base(6,000) + freight-share/qty ≈ 6,118 and ≈118 respectively, summing back
  to the original 10,000 freight within rounding). Reporting the OQ-7-live numbers as the card instructs
  ("report the numbers either way") — this is **not** card 10's old pre-OQ-7 "freebie always 0" behaviour.

## Row 4 - unrecorded purchase - first half CONFIRMED, second half BLOCKED (fixture gap)

First half (open period) - CONFIRMED. Created OPEN row via stock count: product b48543e3 (paneer,
stockQty -7 to counted 0), new discrepancy c65cba1b-3769-4538-9468-8646b751094b STOCK_COUNT qty=-7.
Resolved kind=UNRECORDED_PURCHASE, payload={supplierId:64c8e65d, amount:70000, invoiceDate:2026-10-15}
(inside the current OPEN period 1405-Q3, 2026-09-22..2026-12-21). 200.
- New PurchaseInvoice 93bac447: status=CONFIRMED, total=70,000, one item
  (qty=7, unitPrice=10,000, netAmount=70,000=total). CONFIRMED.
- Inbound PURCHASE StockMove 4247d64d: qty=+7, unitCost=10,000. CONFIRMED.
- Supplier balance (sum total CONFIRMED invoices, supplier 64c8e65d): 950,000 to 1,020,000, up by
  exactly 70,000 = the invoice total. CONFIRMED.

Second half (closed-period retry) - BLOCKED, reported as a fixture gap, not a product bug.
resolve-unrecorded-purchase.ts guards on AccountingPeriod{status=CLOSED, startDate<=invoiceDate<=endDate}
scoped to the discrepancy's own organization. Per card 19b's own revision (VERIFY_ENV.md), org A has
zero CLOSED periods - only one OPEN period, ever; the CLOSED/OPEN-not-started pair was deliberately moved
to org C to keep org A's writes unblocked. So no invoiceDate can ever hit a CLOSED period on org A.
Proved this empirically rather than assuming it: created a second OPEN row (stock count on 9ee1af34,
protein powder, -60 to 0, discrepancy c224ae7e-7262-4982-b573-2b936b30dfe8) and resolved it as
UNRECORDED_PURCHASE with invoiceDate=2026-06-01 (months before org A's only period even starts) -
result: 200 success (new PurchaseInvoice 1c7482b1, CONFIRMED), not the 422 the card expects.
This is the fixture's own documented design (card 19b moved the CLOSED period to org C on purpose), not a
code defect - flagging for card 22b and the manager: row 4's closed-period half is untestable on org A
with the current fixture; it would need either a CLOSED period added to org A (out of scope for this card,
changes shared fixture state) or the same check re-verified on org C (out of scope for this card).

## Row 5 (BZR-M25 replacement text, not the original table row) - PURCHASE_INVOICE_ERROR correction - CONFIRMED

Card 22's red header note replaces row 5 entirely: resolve one row as "ashtebahe fakture kharid"
(PURCHASE_INVOICE_ERROR) against the fixture's confirmed purchase invoice line, with correctedQty and
correctedUnitPrice, and check the four written fields plus three downstream snapshots stay untouched.

Setup: created OPEN row via stock count (product 280b64ed, shir khame, 47 to counted 50), new discrepancy
06b5813a-e167-4f17-b3ec-b7409637663a. Target invoice/item per VERIFY_ENV's own guide for this test:
purchaseInvoiceId=f9d2fb0a-97e8-417e-a7e1-ffe169831562, purchaseInvoiceItemId=0799a339-89db-49cc-b7a7-ee8dd74077d5
(product 9ee1af34, before: qty=10, unitPrice=8000, amount=80000, netAmount=80000, landedUnitCost=8000,
invoice total=80000).

Resolved kind=PURCHASE_INVOICE_ERROR, payload={purchaseInvoiceId, purchaseInvoiceItemId,
correctedQty:12, correctedUnitPrice:9000}. 200, stockMoveId 9973897d.

By-hand expected numbers vs what psql showed, all matching exactly:
- PurchaseInvoiceItem: qty 10->12, unitPrice 8000->9000, amount=12*9000=108,000, netAmount=108,000
  (no discount on this line), landedUnitCost=9,000 (only item on this invoice, so landed = unit price
  exactly). CONFIRMED all four.
- PurchaseInvoice.total: 80,000 -> 108,000 = +28,000 (= netAmount delta). CONFIRMED.
- PURCHASE StockMove (the delta move, 9973897d): qty=+2 (12-10), unitCost=9,000 (the new landedUnitCost).
  CONFIRMED.
- Three downstream snapshots, checked unchanged:
  - InvoiceItem.purchaseUnitCost for this product: 0 rows exist at all (nothing to disturb - vacuously
    unchanged).
  - ProductionInput.unitCost for this product: 1 row (67dc965e), unitCost still **8,000** - the OLD
    pre-correction cost, not bumped to 9,000. CONFIRMED untouched.
  - InventoryValuationLine for this product: 0 rows exist (vacuously unchanged).

## No-null-resolution check (psql)

SELECT count(*) FROM InventoryDiscrepancy WHERE status='RESOLVED' AND (resolutionKind IS NULL OR
resolvedAt IS NULL OR resolvedById IS NULL) -> 0. CONFIRMED - no RESOLVED row anywhere in this DB has a
null resolutionKind/resolvedAt/resolvedById (card 01's CHECK constraints, proven live).

## Final DB state (end of card 22)

- InventoryDiscrepancy org A (ac369c4a...): 0 OPEN, 9 RESOLVED total (3 inherited from card 21 + 6 this
  card: row1=10be9f0c WASTAGE, row2-setup=6a9a2401 RECIPE_INACCURATE, row3=1a4f5402 SUPPLIER_FREEBIE,
  row4=c65cba1b UNRECORDED_PURCHASE, row4b-probe=c224ae7e UNRECORDED_PURCHASE, row5=06b5813a
  PURCHASE_INVOICE_ERROR). Org A now has ZERO open discrepancies left.
- InventoryDiscrepancy org C (84a1497a...): 1 OPEN (unchanged by this card - never touched org C).
- StockMove total: 33 (21 at card-22 start -> +12 from this card's actions: 1 wastage adjustment, 1
  production-order pair's ADJUSTMENT+recipe-fix-ADJUSTMENT, 1 count-adjustment for row3 setup, 1
  supplier-freebie ADJUSTMENT, 1 count-adjustment for row4 setup + 1 PURCHASE for row4, 1
  count-adjustment for row4b setup + 1 PURCHASE for row4b, 1 count-adjustment for row5 setup + 1 PURCHASE
  delta for row5 - actual count not individually re-verified per action but total matches 21+12=33).
- AccountingPeriod: org A 1 OPEN (1405 Q3) - still the only period, no CLOSED period exists on org A.
  Org C unchanged: 1 CLOSED (1405 Q3) + 1 OPEN not-started (1405 Q4).

## Blocks / notes for card 22b and the manager

1. Row 4's closed-period half could not be exercised on org A - no CLOSED period exists there (by card
   19b's own design, moved to org C). Proved empirically (see Row 4 section) rather than left as a guess.
   Card 22b runs on org C and can exercise this properly since org C does have a CLOSED period.
2. Deviation from the task brief: 10be9f0c (the one pre-existing OPEN production-shortage row) was used
   for row 1 (wastage) instead of row 2 (recipe-fix) as the brief suggested. This still satisfies row 1's
   own pass condition (needs "an open production-shortage row" for wastage, which 10be9f0c was). Row 2
   then needed a brand-new production-shortage row anyway, because no Recipe existed in this DB at all
   (required to even test "RecipeInput.qty changed") - built via POST /api/recipes + /api/production-orders
   + confirm, all through real app endpoints, no psql writes.
3. Possible product-code finding (not fixed, reported only): resolve-wastage.ts applies
   adjustmentQty = -discrepancy.qty uniformly for both STOCK_COUNT and PRODUCTION_SHORTAGE sources. For
   STOCK_COUNT this is correct (stock not yet adjusted at discrepancy-creation time). For
   PRODUCTION_SHORTAGE, the shortfall is already baked into Product.stockQty via the original
   PRODUCTION_OUT move (observed: stockQty was already -40 before any resolution) - applying the same
   adjustment again pushed it to -80, which reads as double-counting the shortage into stockQty for this
   source type. Flagging for the manager to decide if this is intended.
4. The live /api/reports/period endpoint never returns a `wastageExpense` field (only `periodExpenses`)
   even though collectPeriodInputs computes it internally - card 22 row 1 asks to report both side by
   side; had to reconstruct wastageExpense independently via SQL since the API doesn't expose it in the
   OPEN-period branch.

Results file: /home/tech01/.claude/jobs/8d521299/tmp/card22-results.md
