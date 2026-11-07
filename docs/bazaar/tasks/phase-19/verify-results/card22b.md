
## Setup
- Logged in via curl: org-C admin and org-A admin sessions, confirmed via GET /api/auth/session.
- Start state (psql org C): InventoryDiscrepancy 194c7920 (STOCK_COUNT, OPEN). AccountingPeriod org C: 000c305c CLOSED (1405 Q3), cfaf35b2 OPEN not started (1405 Q4). StockMove total = 33. Matches card 22 final state.

## Row 1 - resolve with no periodChoice - CONFIRMED
POST resolve kind=UNRECORDED_PURCHASE, no periodChoice -> HTTP 422, action=CHOICE_REQUIRED, naturalPeriod names 1405 Q3.
period-choice-dialog.tsx: two Buttons both variant=mono (equal weight, no primary), no radio/preselect - source comment explicitly states neither option is preselected. Pass condition met.

## Row 2 - periodChoice=CURRENT_PERIOD - CONFIRMED
Before: StockMove=33, discrepancy 194c7920 OPEN.
POST resolve same row, periodChoice=CURRENT_PERIOD -> HTTP 409, action=OPEN_PERIOD_NOT_STARTED. Persian message: "دورهٔ ۱۴۰۵ فصل ۳ بسته است و دورهٔ ۱۴۰۵ فصل ۴ (جدیدترین دورهٔ باز) هنوز شروع نشده؛ ... برای ادامه، دورهٔ ۱۴۰۵ فصل ۳ را بازگشایی کنید" - names both periods (Q3 closed, Q4 not started).
After: StockMove=33 (unchanged), discrepancy 194c7920 still OPEN (unchanged). CONFIRMED.

## Row 3 - periodChoice=REOPEN - CONFIRMED
Before: AccountingPeriod org C = [cfaf35b2 OPEN (Q4), 000c305c CLOSED (Q3)].
POST resolve same row, periodChoice=REOPEN -> HTTP 409, action=REOPEN_REQUIRED. Message: "دورهٔ ۱۴۰۵ فصل ۳ بسته شده است؛ این نتیجه باید در دورهٔ باز ثبت شود — برای ادامه با همین انتخاب، آن دوره را بازگشایی کنید".
Link to /periods confirmed in source (resolution-sheet.tsx line ~767, renders Link href="/periods" when action===REOPEN_REQUIRED).
After: AccountingPeriod org C statuses unchanged ([cfaf35b2 OPEN, 000c305c CLOSED]), StockMove=33 unchanged. No AccountingPeriod row changed. CONFIRMED.

## Row 4 - OPEN_PERIOD_IN_PAST - unobserved: no SUPER_ADMIN
Checked: SELECT * FROM User WHERE role='SUPER_ADMIN' across entire bazaar_phase19_verify DB -> 0 rows. No SUPER_ADMIN exists anywhere in this fixture, not just org C. The VERIFY_ENV.md recipe's step 3 (reopen) requires a SUPER_ADMIN session; none is reachable without adding one by hand, which the card forbids. Per card instruction: "unobserved: no SUPER_ADMIN" - moving on. Not attempted further; no DB rows touched for this row.

## Row 5 - PATCH/DELETE wastage ExpenseDoc (org-A admin) - CONFIRMED
ExpenseDoc used: 9c161c08-2acd-48a9-9f00-6398e3a19c16 (amount=320000, from card22 row1's WASTAGE resolution of discrepancy 10be9f0c).
PATCH /api/expenses/9c161c08... {amount:1} -> HTTP 409 {"error":"این سند از دفتر مغایرت انبار ساخته شده — برای حذف آن از همان دفتر اقدام کنید"}.
DELETE /api/expenses/9c161c08... -> HTTP 409, same error message.
psql after: ExpenseDoc amount still 320000 (unchanged). CONFIRMED both 409, doc untouched.

## Row 6 (in progress) - POS freebie as manager
Fixture gap found: all 6 org-A products have Product.price = NULL (psql: SELECT price FROM Product WHERE organizationId=org-A -> all NULL). /api/pos/product-price computes unitPrice = product.price ?? 0, so every line in this org prices at 0 toman regardless of freebie toggle. This makes "totals unchanged by the line" trivially true (0 stays 0) but limits what can be shown visually re: price.
Logged in as admin@phase19.verify.local via browser (manager = ADMIN role per VERIFY_ENV.md). Added "دوغ تولیدی آزمایشی" (VF19A-00004, id=1e14b6b6) to cart, qty=1. Toggled اشانتیون - cart line shows badge "اشانتیون", summary panel shows "اشانتیون ۱ قلم" next to جمع فاکتور. Clicked ثبت فاکتور - invoice created+CONFIRMED immediately (id=9336e421-260e-4070-b8bc-6571e66c34e4, number="1", total=0). Payment dialog opened showing "اشانتیون — ۱ قلم" and "سهم مشتری (مبلغ دریافتی) = 0 تومان" (matches card wording exactly). Clicking نقدی failed client-side with toast "مبلغ پرداخت باید مثبت باشد" (payment amount must be positive) since payable=0 - this is a secondary payment-recording step, invoice itself was already CONFIRMED before this dialog (confirmed via psql below).
psql: InvoiceItem for this invoice: productId=1e14b6b6, qty=1, unitPrice=0, lineTotal=0, isFreebie=true. CONFIRMED (isFreebie=true, lineTotal=0, totals unchanged - trivially since price was 0 to start).
Still need: receipt view + /invoices list badge check.

## Row 6 - final - CONFIRMED
Receipt page (/invoices/9336e421.../receipt): line "دوغ تولیدی آزمایشی" shows "اشانتیون" marker tag next to it, qty=1, price "—". Matches card.
/invoices list: row #1 and row VF19A-INV-2 (fixture's pre-existing freebie line) both show a small badge "1" next to the item-count text in the اقلام column - the freebie-count badge. Row #1 total column shows "0 تومان" (unchanged by the freebie line, trivially since price was 0).
All sub-checks CONFIRMED: line at qty=1/price 0 (price was already 0 due to fixture gap noted above); اشانتیون — ۱ قلم shown in جمع فاکتور and payment dialog (screenshotted via snapshot, not image); totals unchanged; receipt shows marker; list shows freebie-count badge; InvoiceItem.isFreebie=true, lineTotal=0 (psql).

## Row 7 - operator resumes manager's freebie pre-invoice - CONFIRMED
Created draft via direct POST /api/invoices/autosave (org-A admin cookie, mimics the real 1-minute autosave) instead of waiting in-browser: tabId=card22b-row7-tab, item productId=130286db (کشک آزمایشی) qty=1 isFreebie=true. Response: invoice id=7706d2b1-18ee-4ded-828e-b12684aa362a, status=DRAFT, number=AUTO-card22b-row7-tab, item isFreebie=true, lineTotal=0.
Logged in browser as operator@phase19.verify.local (OPERATOR role). /invoices list showed the draft row with "اصلاح/ادامه خرید" link -> /pos?resume=7706d2b1.... Clicked it.
Resume page: alert banner "این فاکتور قلم اشانتیون دارد؛ ثبت آن فقط با مدیر است" (Persian warning, exactly matches). Cart line shows "اشانتیون" badge, read-only (no toggle button present for operator, only حذف). Summary shows "اشانتیون ۱ قلم". Both ثبت پیش‌فاکتور and ثبت فاکتور buttons disabled.
browser_console_messages(level=error): 0 errors - no 403 round-trip.
psql: InvoiceItem bea9e081 still isFreebie=true after operator's resume/view. CONFIRMED all sub-checks.

## Row 8 - manager untoggles freebie line - NOT PROVEN (fixture gap, flagged not forced)
Logged back in as admin@phase19.verify.local, navigated /pos?resume=7706d2b1-18ee-4ded-828e-b12684aa362a. Clicked "برداشتن اشانتیون" toggle.
GET /api/pos/product-price?productId=130286db (curl, admin cookie) returned unitPrice=0, discountPercent=0. Line in cart after untoggle shows "1 x 0 toman" - matches the API value exactly (no stale/wrong number); brief re-render observed (button ref remounted), but the recorded price IS 0 - contradicts card's pass condition "never 0".
Root cause (fixture gap, not a code bug): all 6 org-A products have Product.price = NULL in this fixture (confirmed earlier under Row 6); /api/pos/product-price computes unitPrice = product.price ?? 0 and no active campaign overrides it, so untoggling any freebie line in this org always yields exactly 0 - the card's "never 0" expectation is untestable with this fixture's products. Reporting the literal observed number (0) as instructed.
Product.price for 130286db = NULL (confirmed). No Campaign table populated for org A.

## Row 9 - /reports today org A - CONFIRMED
Navigated /reports as org-A admin ("امروز" filter active by default). KPI "اشانتیون (تعداد)" = 4. "فروش کل بازه" (totalSales) = 430,000 toman.
psql by-hand: CONFIRMED invoices for org A today: #1 (isFreebie qty=1, lineTotal=0), VF19A-INV-1 (non-freebie qty=12, lineTotal=180000), VF19A-INV-2 (non-freebie qty=10, lineTotal=250000 + freebie qty=3, lineTotal=0).
SUM(freebie qty) = 1+3 = 4 - matches KPI exactly (fixture's 3 + this card's 1).
SUM(non-freebie lineTotal) = 180000+250000 = 430,000 - matches "فروش کل بازه" exactly; totalSales excludes freebie lines (all freebie lineTotal=0 so this also equals grand total, but confirmed by construction that freebie lines contribute 0).
Per-product table also shows separate "اشانتیون" column (e.g. شیر خام: qty=13, freebie=3; دوغ: qty=1, freebie=1) - consistent breakdown.

## Row 10 - UNRECORDED_PURCHASE on org C OPEN discrepancy, invoiceDate inside CLOSED period - observation (gate answered first, as the card anticipated)
Before: PurchaseInvoice count (org C) = 1. StockMove total (all orgs) = 34 (was 33 before row 6's live sale on org A confirmed and created 1 StockMove - unrelated to org C, expected).
POST resolve, kind=UNRECORDED_PURCHASE, payload={supplierId:64c8e65d, amount:1000, invoiceDate:"2026-10-15"} (falls inside org C's CLOSED period 1405 Q3 = 2026-09-22..2026-12-21), no periodChoice field.
Result: HTTP 422, action=CHOICE_REQUIRED, naturalPeriod names 1405 Q3. Message: "in mogayerat dar yek dowreye baste sabt mishavad; bayad beyn CURRENT_PERIOD ya REOPEN entekhab konid" (Persian, same wording as row 1).
This is the closed-period CHOICE_REQUIRED gate answering first (same gate as row 1), not the invoiceDate-specific UnrecordedPurchaseClosedPeriodError the card's expected line describes - the gate in resolve/route.ts checks whether "now" falls in a closed period before any kind-specific handler runs, regardless of invoiceDate or kind. Per card's own instruction, reporting exactly this: 422 / CHOICE_REQUIRED, not the UnrecordedPurchaseClosedPeriodError the card anticipated as the main expected outcome.
After: PurchaseInvoice count (org C) = 1 (unchanged, 0 new). StockMove total = 34 (unchanged, 0 new). InventoryDiscrepancy 194c7920 still status=OPEN (left unresolved as instructed).
