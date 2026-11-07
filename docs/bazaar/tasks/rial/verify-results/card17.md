# Card 17 — live verification of rial switch (BZR-M27)

Setup:
- DB: bazaar_rial_verify (localhost:15432). App: :4108, BAZAAR_DATABASE_URL overridden on command line, .env.local untouched.
- Pre-migration org (scope seeded by card 02 = INVOICE_AND_PRINT): "آتیلیس" id fad9535c-fd02-4025-b231-2eab77f8a232, login admin@bazaar.aatilis.ir / <seed password>
- Fresh post-migration org created via SQL INSERT (defaults only, no migration UPDATE touched it): "سازمان تازه (verify)" id dd60d47c-23e0-4c81-bcff-37b32ffc784d, login admin-fresh@verify.local / <seed password> (reused bcrypt hash)
- Both orgs currently: displayTomanInsteadOfRial=false, tomanDisplayScope=INVOICE_AND_PRINT (schema column default)


## Row ۱ — data really is rial, ledger untouched — PASS

Method: `bazaar_rial_verify_premig` throwaway DB (dropped at end), built by replaying the 46 pre-rial migrations in order (`20260...` through `20261027000000_sales_return_item_supplier_optional`), then migration `20261101000000_rial_widen_money_columns` (schema widen only, no data change), then a hand-inserted known Invoice + full JournalEntry/JournalLine chain, then `db:rial-report:bazaar`, then migration `20261101000100_rial_convert_amounts`, then re-read.

- `db:rial-report:bazaar` (via `ALLOW_DB=bazaar_rial_verify_premig`) ran clean against the post-widen/pre-convert state: "هیچ ستونی بعد از ×۱۰ از سقف safe-integer رد نمی‌شود" — 91 money columns reported (script asserts 91/91, matches `TOTAL_COLUMNS`).
- Invoice.total: **950000 → 9500000** (exactly ×10).
- JournalLine.debit / credit: **950000 / 0 → 950000 / 0** (byte-identical, untouched).
- Organization.displayTomanInsteadOfRial: false → true; tomanDisplayScope stayed `INVOICE_AND_PRINT` (migration sets display on but does not change scope) — matches the report's own "before→after" prediction table exactly.

Paste of the four numbers: **950000 → 9500000** (Invoice.total), **950000/0 → 950000/0** (JournalLine debit/credit).

Note for the manager: constructing a true pre-migration DB required replaying migrations with `psql -1` per-file (default autocommit broke a checksum guard in `20261021000001_phase21_depreciation_approval` that relies on same-transaction `set_config`/`current_setting`); two early migrations with `ALTER TYPE ... ADD VALUE` used in the same file needed plain (non -1) apply. Not a card defect — an artifact of manual replay, not of the real `prisma migrate deploy` path.


## Row ۲ — fresh org says ریال everywhere (in progress)

Org: "سازمان تازه (verify)" (dd60d47c...), logged in as admin-fresh@verify.local.

🔴 Blocker found+fixed en route: dev server launched without `NEXTAUTH_SECRET` on the command line → NextAuth re-derives a random secret per request (`.env.local` has no `NEXTAUTH_SECRET` at all) → every API route after login threw `JWEDecryptionFailed` / 401 "دسترسی غیرمجاز", reproduced identically with the pre-existing seed.ts admin account too (not specific to my test data). Fixed for this verify run only by restarting :4108 with `NEXTAUTH_SECRET=rial-verify-card17-secret-...` on the command line (no file edited). **This is a real gap for whoever runs this app at :4108/etc. without a NEXTAUTH_SECRET in env — worth a card**, separate from the rial pack; not fixing it beyond restarting my own throwaway server.

- /pos: `۰ ریال` (empty cart; label correct)
- /products: `۱٬۲۳۴٬۰۰۰ ریال` (seeded product, inserted via SQL since UI product-create was out of scope for turns)


### Row ۲ continued

- /invoices: `۱٬۲۳۴٬۰۰۰ ریال`
- /reports: `۰ ریال` (فروش کل بازه — date-range default excluded the seeded invoice; label is correctly ریال regardless)
- /periods (list has no amount column; detail `/periods/row2-period`): `۰ ریال` (سود خالص دوره — live-computed table, ignores the AccountingPeriod.revenue column I seeded directly; all 8 rows of the profit table show ریال)
- /assets: `۳۰۰٬۰۰۰٬۰۰۰ ریال`
- /settings: top section ("واحد نمایش مبلغ", "گرد کردن مبلغ نقدی") correctly ریال (e.g. `۵۰۰ ریال` / `۱٬۰۰۰ ریال` / `۵٬۰۰۰ ریال` buttons) — **but** the "قاعدهٔ قیمت فروش" section has three field labels hard-coded **«تومان»**: «آستانه (تومان)» = 100000، «پلهٔ گرد کردن زیر آستانه (تومان)» = 5000، «پلهٔ گرد کردن روی آستانه (تومان)» = 10000.

## Row ۲ — RESULT: FAIL (partial)

6 of 7 pages show ریال only, with no «تومان» anywhere. **`/settings` fails the row's own pass condition** — it hard-codes «تومان» in three pricing-threshold field labels (`pricingThreshold`/`pricingStepBelow`/`pricingStepAtOrAbove`), independent of the display-unit toggle (toggle is off/false for this fresh org, as expected per OQ-8's `@default(false)`, yet these three labels still say تومان). Per `PACK.md` §Inventory A these three columns' *display* card is **04 · 15** — that is the card to fix this against, not card 17. Values themselves (100000/5000/10000) were not cross-checked for ×10 correctness since that's those cards' job, not row 2's.


## Row ۳ — settings «کل نرم‌افزار» scope — PASS

Org: fresh org (dd60...). `/settings` → toggle «نمایش تومان به‌جای ریال» on → scope «کل نرم‌افزار» → ذخیرهٔ تنظیمات → toast «تنظیمات فروشگاه ذخیره شد».

- `psql`: `select "displayTomanInsteadOfRial", "tomanDisplayScope" from "Organization" where id='dd60d47c-...'` → `t | WHOLE_APP`.
- Stored value: `select price from "Product" where id='row2-product';` → **`1234000`** (unchanged ریال).
- On-screen `/products`: **`۱۲۳٬۴۰۰ تومان`** — exactly 1234000 ÷ 10, with the تومان label.


## Row ۴ — existing-install seeded state «فقط فاکتور و پرینت» — PASS — 🔴 NQ-1 evidence

Org: "آتیلیس" (fad9535c..., pre-migration org, scope seeded by card 02 = `INVOICE_AND_PRINT`). Turned on «نمایش تومان به‌جای ریال» via `/settings`, left scope radio on «فقط در فاکتور و پرینت» (already selected/default), saved — `psql` confirms `displayTomanInsteadOfRial=t, tomanDisplayScope=INVOICE_AND_PRINT`.
Seed: one product (`row4-product`, price 2345000 ریال) + one `ProductBarcode` (label sheet flatMaps `product.barcodes`, so a product needs ≥1 barcode row to render at all — not a pack bug, just this page's data shape) + one confirmed invoice (`row4-invoice`, total 2345000 ریال).

**Paste of all three amounts, side by side, verbatim:**
- `/invoices/row4-invoice/receipt` (فیش فروش): **`۲۳۴٬۵۰۰ تومان`**
- `/barcode-assign/print?ids=row4-product` (برگهٔ چاپ لیبل): **`۲۳۴٬۵۰۰ تومان`**
- `/products` (فهرست کالا): **`۲٬۳۴۵٬۰۰۰ ریال`**

Receipt and label sheet both show تومان (234500 = 2345000 ÷ 10, consistent with each other); product list shows ریال, untouched (2345000). This is exactly the pack's intended split — the `'PRINT'` surface (`useMoney('PRINT')`) is wired, and the scope was seeded correctly by card 02. This is the row ۰۴ wanted for NQ-1.


## Row ۵ — input round-trip, whole toman — PASS

Org: fresh org (dd60...), `/expenses`, with toman display on («کل نرم‌افزار» from row ۳).
- Typed **`50000`** (toman) in «مبلغ» on a new expense («تست ردیف ۵»). Saved.
- `psql`: `select title, amount from "ExpenseDoc"` → **`500000`** (= 50000 × 10, exact).
- Re-open: no separate edit form exists for an `ExpenseDoc` (list-only, delete-only UI) — used the list row itself as the round-trip read: it displayed **`۵۰٬۰۰۰ تومان`**, i.e. the typed figure, immediately after save.
- Then turned the toggle **off** (رial display) via `/settings` and confirmed the *first* row's on-screen label flipped to **`۵۰۰٬۰۰۰ ریال`** with no value change underneath (card 03b round-trip across the toggle itself, a bonus check).
- With toggle off, created a second expense («تست ردیف ۵ب») typing **`500000`** directly (رial, no conversion expected). `psql` → stored **`500000`**, unchanged — confirms the off-state does not apply any ×10.


## BZR-M30 (1405/08/13) — row ۶ + row ۲ recheck: NOT RUN, `:4108` down

- 1405/08/12 10:42 card 20's `prisma migrate deploy` also applied `20261101000100_rial_convert_amounts` to `bazaar_rial_verify`. Its data was already rial, so every money value above is now ×10 (e.g. row ۴ invoice 2345000 → 23450000). Both orgs were flipped to `displayTomanInsteadOfRial=true`.
- ۰۴'s decision: the data stays (test data). Display goes back off. The verifier ran `UPDATE "Organization" SET "displayTomanInsteadOfRial"=false` on both orgs. After: both `f` / `INVOICE_AND_PRINT`.
- The fresh org (`dd60d47c…`) has an existing `ExpenseDoc` «تست ردیف ۶» (`767ea10c…`) with amount 123450. It is a multiple of 10, so it is not a valid row ۶ fixture. Left untouched.
- Rows ۶ and ۲ (recheck) were not proven: nothing is listening on `:4108`. The server was not restarted.

## BZR-M30 (1405/08/13, later) — `:4108` restarted with ۰۴'s OK, rows ۶ and ۲ run

`:4108` is now systemd user unit `bazaar-rial-4108` (same worktree and DB, `NEXTAUTH_SECRET` passed on the command line and not stored in the repo).

- **Row ۶: PASS.** On the fresh org with display off, typed 12345 into a new expense «تست ردیف ۶ رایال» through the UI; psql shows `12345`. Display on with scope `WHOLE_APP`: the row reads «۱٬۲۳۴٫۵ تومان», exact, no rounding. `/expenses` uses the `SCREEN` surface, so `INVOICE_AND_PRINT` does not convert it. Typing «۱۲۳۴٫۵» with `fill()` into a new expense stored `12345`, not `123450`.
  - Note, not a confirmed bug: a keystroke-by-keystroke test (`pressSequentially`) into a field that still held «0» produced `102345`. It did not reproduce with `fill()`. Worth trying by hand in a browser.
- **Row ۲ recheck: PASS** after card 20 (`08d95712`). Under rial: «آستانه (ریال)» shows 1000000 (matches DB). Under toman: «آستانه (تومان)» shows 100000, hint «معادل ۱٬۰۰۰٬۰۰۰ ریال».
- Cleanup: display is back to `false` on the fresh org. Its `tomanDisplayScope` was left at `WHOLE_APP` (it was `INVOICE_AND_PRINT` before). This has no effect while display is off.
