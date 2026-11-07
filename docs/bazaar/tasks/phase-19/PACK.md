# PACK — bazaar / phase 19 — دفتر مغایرت انبار و اشانتیون تأمین‌کننده

> spec: [`docs/bazaar/features/inventory-discrepancy.md`](../../features/inventory-discrepancy.md). Cite its sections as `spec §<n>`.
> 🔴 **spec §۵ (پاسخ‌های ۰۴، ۱۴۰۵/۰۷/۲۹–۳۰) overrides everything above it in that file.** §۳ is the question list, not the answer list — a card that follows §۳ against §۵ is wrong.
> upstream specs this phase changes the behaviour of: [`purchasing-costing-and-investors.md`](../../features/purchasing-costing-and-investors.md) §۴-۳ and its decision row ۱۰ (پ۱۳ card 04) · [`tasks/phase-21/PACK.md`](../phase-21/PACK.md) decisions ق۱ · ق۳ · ق۵ (read the one your card cites, not all).
> phase status: **only** in [`ROADMAP.md`](../../ROADMAP.md) row ۱۹. **Card** status: only the ownership table below.
> **Copy reference is `apps/bazaar` itself** — net-new domain logic with very close in-app analogues (phase 17 step 5, phase 21). `ledger.sh best` has no row for `inventory-discrepancy`.
> Commit prefix: `feat(bazaar):` unless a card says otherwise. Written by the architect session for `BZR-M23`, 1405/08/01.

## The one thing every card must not get wrong

🔴 **A resolution's financial effect reaches `netProfit` only through terms that already exist.** `computePeriodPL` takes seven inputs (`lib/periods/period-pl.ts:22-46`) and this phase adds **none**. Wastage (پ۱۱) is a `PERIOD_COST` `ExpenseDoc` inside `periodExpenses`; `AccountingPeriod.wastageExpense` is a **display breakout** of `periodExpenses`, never a second subtraction — exactly phase-21 ق۱ for `depreciationExpense`. Anything else double-counts.

🔴 **`lib/periods/period-pl.ts` is owned by no card in this pack and is not edited.**

## Execution environment — read before writing any test command

- **Postgres** on `localhost:15432` (`atlas-postgres-dev`, user/pass `atlas`/`atlas`).
- **Verify DB is `bazaar_phase19_verify`.** It does not exist yet; card [19](./cards/19.md) creates it. Canonical path — fresh DB + `migrate deploy` + the phase-19 fixture:
  ```bash
  docker exec atlas-postgres-dev psql -U atlas -d postgres -c "CREATE DATABASE bazaar_phase19_verify OWNER atlas;"
  cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase19_verify" npx prisma migrate deploy --config prisma.config.bazaar.ts
  ```
  Cloning (`CREATE DATABASE bazaar_phase19_verify TEMPLATE bazaar_phase21_verify OWNER atlas;`) is **allowed only** to inherit phase-21's asset/period state, and only while nothing is connected to the template. Measured 1405/08/01: `bazaar_phase21_verify` is fully migrated through `20261023000000_phase21_none_subject_snapshot`, and **no dev server is connected to it** (`:4106` is not listening). The phase-21 fixture script cannot be reused on another DB — it hard-refuses any name but its own (`phase21-verify-fixture.ts:61,76`), which is why card 19 writes its own.
- **Verify app port is `4107`.** Free, measured with `ss -ltn`; no `41xx` port appears in `docker-compose.dev.yml` (`grep -n "410[0-9]" docker-compose.dev.yml` → nothing).
  🔴 **`:4105` and `:4106` are the product owner's own browser review of phases 17 and 21 ([`BROWSER_REVIEW_17_21.md`](../BROWSER_REVIEW_17_21.md)). Do not stop, restart, reconfigure or point them at another DB.** `:4105` is live right now and runs **from this worktree** against `bazaar_phase17_verify`.
  🟢 **Moved 1405/08/03 (BZR-M24, ۰۴ approved «فاز ۱۹ به پوشهٔ جدا»):** worktree `bzr-m19` is back on `bazaar/bzr-m19-phase21` (its Prisma client regenerated from the phase-21 schema) and keeps serving `:4105`. **Phase 19 now lives in worktree `.claude/worktrees/bzr-m24`** on `bazaar/bzr-m23-phase19`; its own `node_modules` + generated client. The per-directory `next dev` lock no longer blocks `:4107` — start it from `bzr-m24/apps/bazaar`.
  🔴 **Parallel workers share this worktree — no `git checkout`/`restore`/`stash`/`reset` on any path.** 1405/08/03: `expense-lines.ts` (10b) and `resolve-discrepancy.ts` (11w) were silently reverted to HEAD mid-edit while card 14 ran a `git checkout` on its own file. Every dispatch prompt from BZR-M24 on carries this line.
- **Never edit `apps/bazaar/.env.local`.** It is shared with the `:4105` process. Pass the two variables on the command line instead — `@next/env` only assigns keys that are not already in `process.env`, so a launch-time override wins over the file without changing it. This is the pattern `:4105` itself was started with:
  ```bash
  BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_phase19_verify" \
    NEXTAUTH_URL="http://localhost:4107" pnpm --filter @atlas/bazaar exec next dev -p 4107
  curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4107/login   # → 200
  ```
- Builder cards are accepted by `vitest` over pure logic in `apps/bazaar/lib/**` plus `tsc --noEmit`. Live flows are cards 21–23 (`impl-verify`), on the fixture of card 19.
- `cd apps/bazaar && npx vitest run lib/<dir>` · `cd apps/bazaar && npx tsc --noEmit`.
- **Lint is `cd apps/bazaar && npx eslint <files>`** — the flat config is `apps/bazaar/eslint.config.js`. Never `next lint --file`.
- 🔴 **`tsc --noEmit` carries one pre-existing error** — `lib/sponsor/import-roster.ts:21`, missing `@atlas/excel-import` types (phase-17 RETRO finding 5, still open). It is **not yours**. `pass:` conditions say "no new errors beyond that one".
- **Start the `nexus` container before any host `pnpm install`** — the repo `.npmrc` points at it and nothing auto-starts it. `npx vitest`/`npx tsc`/`npx eslint` against the existing `node_modules` do not need it.

## پرسش‌های باز فاز ۱۹ — هیچ‌کدام پیش‌فرض ندارد

🔴 **No option below is marked, recommended or implied.** ۰۴ answered پ۱–پ۱۳; these seven are behaviour choices those answers did not close. A card marked `BLOCKED-ON OQ-n` is **not dispatched** until ۰۴ picks. Everything else in this pack is dispatchable today.

| # | question | options | one-line consequence of that option |
|---|---|---|---|
| **OQ-1** | پ۱۳ «میانگین موزون» — کدام میانگین؟ | الف) **تجمعی تا `asOf`**: `Σ(qty×unitCost) ÷ Σqty` روی همهٔ ورودی‌های باقیمت تا آن لحظه | کم‌ترین تغییر — امضای `valueStockAt` دست‌نخورده، هر چهار فراخوان بی‌تغییر؛ ولی خریدِ سال‌های قبل تا ابد میانگین را می‌کشد |
| | | ب) **دوره‌ای**: میانگین فقط روی ورودی‌های *داخل* دوره + ارزش و مقدار افتتاحیه به‌عنوان اولین ترم | تحت‌اللفظ همان فرمول `purchasing-costing-and-investors.md` §۴-۳؛ `valueStockAt` دو آرگومان تازه می‌گیرد (`windowStart`، ترم افتتاحیه) و **هر چهار** فراخوان عوض می‌شوند |
| | | ج) **متحرک دائمی**: میانگین با هر ورودی در ترتیب `createdAt` به‌روز می‌شود، خروج تغییرش نمی‌دهد | بهای هر حرکت را می‌دهد و راه COGS به‌ازای فروش را باز می‌کند؛ §۴-۳ صریحاً با نام ردش کرده («فاکتور حمل همیشه بعد می‌رسد») |
| **OQ-2** | روی حرکت `ADJUSTMENT` ورودیِ شمارش انبار چه `unitCost` بنشیند؟ | الف) بهای بازسازی‌شدهٔ همان کالا از دفتر (خروجی روش OQ-1) | ارزش واحد کالا با یک شمارش تکان نمی‌خورد، فقط مقدار؛ به OQ-1 وابسته است |
| | | ب) `resolveCostBasis(product)` = `currentUnitCost ?? purchasePrice` | از قبل مبنای تولید و صندوق است (`lib/pricing/pricing-settings.ts:93`)؛ عدد «تقریبی» خودِ کامنت `schema.prisma:450` را وارد ارزش موجودی می‌کند |
| | | ج) صفر | کالای پیداشده بی‌بها می‌آید؛ طبق روش امروز **کل** موجودی آن کالا را صفر ارزش می‌کرد — تحت OQ-1 فقط میانگین را پایین می‌کشد |
| | | د) `null` (رفتار امروز) | کالا به `uncostedProductCount` می‌رود و ارزشش صفر می‌شود (`valuation.ts:111`) — یعنی یک شمارش می‌تواند `closingInventoryValue` را بی‌صدا صفر کند |
| **OQ-3** | پ۴ الف «اصلاح همان فاکتور **و اسناد وابسته به آن**» — «وابسته» کدام‌اند؟ (شواهد در ق۶ زیر) | الف) فقط `PurchaseInvoiceItem.qty/amount/netAmount` + `landedUnitCost` + حرکت `PURCHASE` همان قلم + `PurchaseInvoice.total` | مقدار و مبلغ و ماندهٔ تأمین‌کننده درست می‌شوند؛ اسنپ‌شات‌های پایین‌دست دست‌نخورده و با فاکتور ناهم‌خوان می‌مانند |
| | | ب) الف + `Product.purchasePrice`/`currentUnitCost` + `CapitalMove`های `openCreditForInvoice` | زنجیرهٔ خودِ تأیید کامل معکوس و از نو ساخته می‌شود؛ `featureCapital` و آوردهٔ شریک هم‌خوان می‌مانند |
| | | ج) ب + بازنویسی اسنپ‌شات‌های پایین‌دست (`InvoiceItem.purchaseUnitCost`، `ProductionInput.unitCost`) | «یک حقیقت» کامل؛ ولی این دو عمداً اسنپ‌شات‌اند (`schema.prisma:869`، `:1429`) و بازنویسی‌شان تسویهٔ فاکتورهای گذشته را عوض می‌کند |
| | | د) الف + یک گزارش «اسناد پایین‌دست متأثر» بی‌هیچ نوشتنی | هیچ عدد منتشرشده‌ای تکان نمی‌خورد و تصمیم با مدیر مالی می‌ماند؛ ناهم‌خوانی می‌ماند ولی **دیده** می‌شود |
| **OQ-4** | پ۹ «یا دوره را بازگشایی می‌کند، یا سند در دورهٔ جاری ثبت می‌شود» — اصلاحِ دورهٔ بازگشایی‌شده چه شکلی است؟ | الف) ثبت نتیجه خودش دوره را بازگشایی می‌کند (داخل همان تراکنش)، اثر در همان دورهٔ قدیم، دوره **باز** می‌ماند تا کاربر دوباره ببندد | یک حرکت کاربر؛ ولی بازگشایی اثرهای جانبی سنگینی دارد (`lib/periods/reopen-period.ts`، `PeriodReopenBackup`، `entriesReissueRequired`) که اینجا پنهان می‌شوند |
| | | ب) ثبت نتیجه **رد** می‌شود با پیامی که می‌گوید «اول دوره را از صفحهٔ دوره‌ها بازگشایی کنید» | هیچ مکانیزم تازه‌ای ساخته نمی‌شود، همان ۴۰۹ چهار مسیر دیگر؛ دو مرحلهٔ دستی برای کاربر |
| | | ج) کاربر در لحظهٔ ثبت بین «دورهٔ جاری» و «بازگشایی آن دوره» انتخاب می‌کند، و مسیر «بازگشایی» کاربر را به صفحهٔ دوره می‌فرستد (بی‌بازگشایی خودکار) | انتخاب در لحظه است (تحت‌اللفظ پ۹) و بازگشایی همان مسیر ممیزی‌شدهٔ موجود می‌ماند |
| **OQ-5** | قلم اشانتیونِ **مشتری** (قیمت ۰) روی فاکتور/فیش فروش و در گزارش فروش چطور دیده می‌شود؟ | الف) قلم عادی با `unitPrice = 0`، بی‌هیچ برچسب | کم‌ترین کار؛ در گزارش از یک قلم با تخفیف ۱۰۰٪ قابل تفکیک نیست و «درآمد» را رقیق می‌کند |
| | | ب) قلم با `isFreebie` و برچسب «اشانتیون» روی فاکتور و فیش؛ در گزارش فروش جزو **تعداد** ولی بیرون از **درآمد** | صادق‌ترین نمایش؛ `KpiCards` و `use-report-summary` باید یک ستون تازه بگیرند |
| | | ج) ب + بهای آن قلم به‌عنوان **هزینهٔ دوره** (مثل ضایعات پ۱۱)، نه جزو COGS | اثر مالی اشانتیون از بهای فروش جدا دیده می‌شود؛ یک breakout تازه روی `AccountingPeriod` |
| | | د) اشانتیون مشتری اصلاً قلم فاکتور نشود — یک حرکت `ADJUSTMENT` جدا با علت | فاکتور تمیز می‌ماند؛ مشتری در فیش خودش نمی‌بیند چه گرفته |
| **OQ-6** | دامنهٔ پ۱۳ — کدام اعداد به میانگین موزون می‌روند؟ | الف) فقط `valueStockAt` (ارزش موجودی، `closingInventoryValue`، `cogs`، اسنپ‌شات ارزش‌گذاری) | «سود دوره» درست می‌شود و «سود ناخالص لحظه‌ای» عمداً تقریبی می‌ماند — همان دو عددی که §۴-۳ صریحاً از هم جدا کرده |
| | | ب) الف + `resolveCostBasis`/`Product.currentUnitCost` (مبنای صندوق، بهای ورودی تولید، پیشنهاد قیمت فروش) | یک عدد در کل سیستم؛ ولی `currentUnitCost` یک کش بی‌تاریخ است و میانگین را باید سر هر فروش حساب کرد (هزینهٔ کوئری سر صندوق) |
| | | ج) ب + backfill اسنپ‌شات‌های `InvoiceItem.purchaseUnitCost` گذشته | تاریخ هم هم‌خوان می‌شود؛ تسویهٔ فاکتورهای گذشته و سود گزارش‌شدهٔ گذشته عوض می‌شود |
| **OQ-7** | قلم اشانتیونِ **خرید** (`netAmount = 0`) سهمی از هزینهٔ حمل/گمرکِ همان فاکتور می‌گیرد؟ (سنجیده: امروز **نه** — وزن سرشکن `netAmount` است، `lib/costing/expense-lines.ts:214`، و `splitProportional` به وزن صفر دقیقاً صفر می‌دهد و باقی‌مانده را هم به آن نمی‌دهد، `lib/money/allocate.ts:36-46`) | الف) نه — هزینه فقط روی اقلام باقیمت | هیچ کدی عوض نمی‌شود؛ ولی جنس اشانتیون هم فیزیکاً حمل شده و بهای تمام‌شده‌اش کم‌برآورد می‌ماند |
| | | ب) بله، وزن سرشکن از `netAmount` به **مقدار** عوض می‌شود | بهای تمام‌شده واقعی‌تر؛ وزن سرشکن یک تصمیم تثبیت‌شدهٔ فاز ۱۷ است (تصمیم ۲ سند) و عوض‌کردنش `landedUnitCost` **همهٔ** فاکتورهای آیندهٔ دارای تخفیف قلمی را هم جابه‌جا می‌کند |
| | | ج) بله، ولی فقط برای فاکتورهایی که قلم اشانتیون دارند | اثر محدود؛ دو قاعدهٔ سرشکن هم‌زمان در سیستم، و «چرا این فاکتور فرق دارد» سؤال همیشگی گزارش می‌شود |

> **پاسخ‌های ۰۴، ۱۴۰۵/۰۸/۰۱ (BZR-M23):** **OQ-1 = ج) متحرک دائمی** (میانگین با هر ورودی به ترتیب زمان به‌روز می‌شود؛ ۰۴ آن را با آگاهی از ردِ §۴-۳ سند فاز ۱۷ برگزید) · **OQ-6 = الف) فقط عددهای دوره** (`valueStockAt`: ارزش موجودی، `closingInventoryValue`، `cogs`، اسنپ‌شات؛ `resolveCostBasis`/`currentUnitCost` دست نمی‌خورند) · **OQ-2 = الف) میانگین همان کالا** (خروجی روش OQ-1 در لحظهٔ حرکت) · **OQ-4 = ج) انتخاب در لحظه، بازگشایی دستی** (مسیر «بازگشایی» کاربر را به صفحهٔ دوره می‌فرستد، بی‌بازگشایی خودکار). **دور دوم (همان روز):** **OQ-3 = الف) فاکتور و انبار همان قلم** (`PurchaseInvoiceItem.qty/amount/netAmount` + `landedUnitCost` + حرکت `PURCHASE` همان قلم + `PurchaseInvoice.total`؛ اسنپ‌شات‌های پایین‌دست دست نمی‌خورند) · **OQ-5 = ب) برچسب «اشانتیون»** روی فاکتور و فیش؛ در گزارش فروش جزو تعداد، بیرون از درآمد · **OQ-7 = ج) بله، فقط فاکتور اشانتیون‌دار**: در فاکتوری که قلم اشانتیون دارد هزینهٔ حمل/گمرک به نسبت **مقدار** سرشکن می‌شود؛ بقیهٔ فاکتورها همان وزن `netAmount`. **هیچ OQ بازی نمانده؛ کارت‌های ۱۲، ۱۳، ۱۷، ۱۸ و بند OQ-7 کارت ۱۰ آزادند.**

## Ownership table — the only place card status lives

| card | owned paths (exclusive, file-level) | agent | wave | blocked on | status | commit |
|---|---|---|---|---|---|---|
| [01](./cards/01.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../bazaar/migrations/20261024000000_phase19_inventory_discrepancy/**` · `apps/bazaar/prisma/schema.prisma` | `impl-build` | ۱ | — | ✅ `941303e4` | audited clean BZR-M23; added back-relations on Organization/Product/User (needed for validate); migration not deployed anywhere (card 19 owns deploy) |
| [02](./cards/02.md) | `apps/bazaar/lib/inventory/open-discrepancy.ts` + `.test.ts` · `apps/bazaar/app/api/production-orders/[id]/confirm/route.ts` | `impl-build` | ۲ | — | ✅ `c0432b4c` | logic diff read BZR-M24: OK — create runs in a nested `tx.$transaction` before `applyStockMove`, P2002 → re-read by `productionInputId`, `shortageQty<=0` → no row. Worker wrapped the P2002 create in a nested `tx.$transaction` (SAVEPOINT) — under Prisma 7 + adapter-pg a caught P2002 aborts the outer tx; same latent hole noted in `lib/assets/system-expense-category.ts` |
| [03](./cards/03.md) | `apps/bazaar/app/api/inventory/count/route.ts` | `impl-build` | ۲ | — | ✅ `c323b4e9` | logic diff read BZR-M24: OK — one `now` before the tx, `assertPeriodOpen` first statement, `ClosedPeriodError` → 409. Live check by direct function calls on a scratch DB: `next dev` lock is per-directory, so a second dev server in `apps/bazaar` refuses to start while :4105 runs — card 19/21 must account for this |
| [04](./cards/04.md) | `apps/bazaar/lib/inventory/valuation.ts` + `.test.ts` | `impl-build` | ۲ | ~~OQ-1 · OQ-6~~ answered | ⚠️ `c42bc4bd` | 🔴 **logic diff read BZR-M24: implements OQ-1 الف (cumulative), not ج.** The file comment claims a running moving average where outflows don't move the average equals Σ(qty×cost)÷Σqty over all costed inbounds — false: outflows shrink the qty the old average is weighted by. Counter-example: in 10@100, out 9, in 10@200 → moving 2100÷11 = 191, code gives 3000÷20 = 150. Needs fix card 04b (same signature, so 06 can call it meanwhile). Original note: Moving average over `qty>0 && unitCost!==null` inbounds ≤ asOf, `Math.round`; explicit 0 (freebie) enters the average, null excluded; no call site changed. phase17 butter regression 550,000 → 533,350 |
| [04b](./cards/04b.md) | `apps/bazaar/lib/inventory/valuation.ts` + `.test.ts` (re-owned from 04) | `impl-build` | ۳ | — | ✅ `c34fb17e` | logic read BZR-M24: walk matches the card; exports `movingAverageCostAt(moves, asOf)` (no qty-0 skip), `valueStockAt` uses it. Butter regression 533,350 → 550,000 (stock hit 0 → reset). Fix of 04 → true running moving average; ۰۴ 1405/08/03: stock ≤0 at a costed inbound → avg = that purchase's cost; uncosted inbound joins at the current avg (stays uncosted if none yet) |
| [06b](./cards/06b.md) | `apps/bazaar/lib/inventory/count-discrepancy.ts` + `.test.ts` | `impl-chore` | ۳ | — | ✅ `e6c0ab85` | audited BZR-M24: one-line swap to `movingAverageCostAt` + qty-0 test |
| [05](./cards/05.md) | `apps/bazaar/app/api/inventory/discrepancies/route.ts` · `.../discrepancies/[id]/route.ts` | `impl-feature` | ۳ | — | ✅ `a9da621c` | audited clean BZR-M24 (org from session, admin-only); list adds `productionOrderId` via one batched `findMany` |
| [06](./cards/06.md) | `apps/bazaar/lib/inventory/count-discrepancy.ts` + `.test.ts` · `apps/bazaar/app/api/inventory/count/route.ts` (re-owned from 03) | `impl-build` | ۳ | ~~OQ-2~~ = الف | ✅ `5eb56fcb` | audited clean BZR-M24. Inbound ADJUSTMENT gets `valueStockAt` avg, outbound null; discrepancy `qty = -diff.qty` (positive = missing); `stockMoveId: null` (applyStockMove returns no id — 07 links). 🔴 Gap: a product at net qty 0 gets null cost (valueStockAt skips qty 0) → follow-up 06b swaps the call to 04b's single-product helper |
| [07](./cards/07.md) | `apps/bazaar/lib/inventory/resolve-discrepancy.ts` + `.test.ts` · `apps/bazaar/app/api/inventory/discrepancies/[id]/resolve/route.ts` | `impl-build` | ۳ | — | ✅ `2280d9c2` | audited clean BZR-M24. Defines `ResolutionKindHandler<P> = (tx, ctx: ResolutionContext<P>) => Promise<ResolutionEffectResult>` + one payload type per kind; optimistic `updateMany` on `status: OPEN`; app-level guard that a handler returns ≥1 link (card 01 has no such CHECK). Placeholder registry per kind. Wiring decision BZR-M24: wave-4 cards only **export** their handler and do not touch this file; card **11w** wires 08–11 with static imports (no runtime `register…` calls); card 12 wires its own |
| [08](./cards/08.md) | `apps/bazaar/lib/inventory/resolve-wastage.ts` + `.test.ts` · `apps/bazaar/lib/inventory/wastage-expense-category.ts` · `apps/bazaar/lib/periods/collect-period-inputs.ts` | `impl-build` | ۴ | — | ✅ `de179de3` | BZR-M24: `resolveWastage`; cost = `movingAverageCostAt`, null cost → `WastageUnitCostUnknownError`; `wastageExpense` keyed on category id, inside `periodExpenses` once; category create in SAVEPOINT. Gap → card 08b: wastage ExpenseDoc editable/deletable via `app/api/expenses/[id]/route.ts` — ۰۴ 1405/08/03: **lock it like depreciation** |
| [09](./cards/09.md) | `apps/bazaar/lib/inventory/resolve-recipe-fix.ts` + `.test.ts` | `impl-build` | ۴ | — | ✅ `df5edac5` | BZR-M24: `resolveRecipeFix`; negative stock → ADJUSTMENT to 0 at moving avg (null allowed, as 06); non-negative → recipe replaced, returns `{}` — **07's ≥1-link guard would roll that back → 11w allows an empty effect for RECIPE_INACCURATE** |
| [10](./cards/10.md) | `apps/bazaar/lib/inventory/resolve-supplier-freebie.ts` + `.test.ts` | `impl-build` | ۴ | one bullet on OQ-7; rest dispatchable | ✅ `68593489` | BZR-M24: `resolveSupplierFreebie` on a local payload `+ purchaseInvoiceId` (07's payload can't pick an invoice) → 11w adds the field to 07's type + zod. OQ-7 ج lives in `lib/costing/expense-lines.ts` → card 10b |
| [11](./cards/11.md) | `apps/bazaar/lib/inventory/resolve-unrecorded-purchase.ts` + `.test.ts` | `impl-feature` | ۴ | — | ✅ `5192724a` | BZR-M24: `resolveUnrecordedPurchase`; payload = 07's `{supplierId, amount, invoiceDate}`, `unitPrice = round(amount/qty)`; `Math.abs(qty)` for every source — ۰۴ 1405/08/03: **allowed for all discrepancies** (keep as is); closed-period invoiceDate → `UnrecordedPurchaseClosedPeriodError` needs a 422 branch in the route (11w) |
| [11w](./cards/11w.md) | `apps/bazaar/lib/inventory/resolve-discrepancy.ts` + `.test.ts` · `apps/bazaar/app/api/inventory/discrepancies/[id]/resolve/route.ts` (both re-owned from 07; 13 re-owns the route after) | `impl-build` | ۴½ | 08–11 | ✅ `8fa8ee22` | BZR-M24: static registry (PURCHASE_INVOICE_ERROR still placeholder → 12), empty effect allowed for RECIPE_INACCURATE only, `purchaseInvoiceId` required, `mapResolveError` → 422 for 11 domain classes + new `route.test.ts`; 77/77. Residual: guard-throws-for-other-kinds is untested (no fake-handler hook left) | static-import the four handlers into the registry; allow empty effect for RECIPE_INACCURATE; `purchaseInvoiceId` on SupplierFreebiePayload + zod; map the handlers' domain errors to 422 in the route (generic, not five one-offs) |
| [08b](./cards/08b.md) | `apps/bazaar/app/api/expenses/[id]/route.ts` | `impl-chore` | ۴½ | — | ✅ `ffbae2ce` | BZR-M24: DELETE+PATCH → 409 when an `InventoryDiscrepancy` links the doc. No behavioural test was run (scratch DB only migrated) — card 21/22 must hit both verbs live. Nit: PATCH message also says «حذف» |
| [10b](./cards/10b.md) | `apps/bazaar/lib/costing/expense-lines.ts` + its test | `impl-build` | ۴½ | — | ✅ `069541c3` | BZR-M24: `expenseSplitWeights` (qty if any `isFreebie`, else netAmount) used by both split paths; 77/77. Gap → 10c: `resolveSupplierFreebie` never re-splits |
| [10c](./cards/10c.md) | `apps/bazaar/lib/inventory/resolve-supplier-freebie.ts` + `.test.ts` | `impl-build` | ۴¾ | 11w | ✅ `abdeb731` | BZR-M24: uses `reallocatePurchaseInvoiceExpenseLines`; freebie StockMove unitCost = post-split landedUnitCost (0 without freight); 83/83 |
| [12](./cards/12.md) | `apps/bazaar/lib/inventory/resolve-invoice-error.ts` + `.test.ts` · `apps/bazaar/app/api/purchase-invoices/[id]/correct/route.ts` | `impl-build` | ۵ | ~~OQ-3~~ = الف | ✅ `ea8aa1a5` | audited clean BZR-M25 (card-audit + resolve-discrepancy diff read); route zod + error mapping → 12w. Shared core `correctPurchaseInvoiceLine` (dispatcher + new `/correct` route); `correctedUnitPrice?` is in the card text; closed-period check is on `invoiceDate`; header `subtotal`/`discount` left stale on purpose. 🔴 Its 4 error classes are NOT in the resolve route mapping yet (NotFound→404, NotConfirmed→409, ItemNotFound→404, DiscountExceedsAmount→422) — route them |
| [13](./cards/13.md) | `apps/bazaar/lib/inventory/resolution-period.ts` + `.test.ts` · `apps/bazaar/app/api/inventory/discrepancies/[id]/resolve/route.ts` (re-owned from 07) | `impl-build` | ۵ | ~~OQ-4~~ = ج | ✅ `a5ece917` | audited clean BZR-M25 (pure `decideResolutionPeriod`, target = latest OPEN, effectiveAt clamped into it — the clamp is the open 13b question): `periodChoice: CURRENT_PERIOD|REOPEN`; 422 CHOICE_REQUIRED · 409 REOPEN_REQUIRED · 409 NO_OPEN_PERIOD · 409 CURRENT_PERIOD_NOT_YET_WIRED. No reopen call. Gap → 13b: `resolveDiscrepancy` needs `effectiveAt?: Date` (after 12 lands) — which instant inside the open period is a ۰۴ question |
| [14](./cards/14.md) | `apps/bazaar/lib/periods/collect-period-inputs.ts` (re-owned from 08) · `apps/bazaar/lib/periods/close-period.test.ts` | `impl-build` | ۵ | — | ✅ `c6e53fab` | BZR-M24: one aggregated `blocker` naming ≤5 products, by `createdAt <= endDate`; 85/85 in lib/periods. Broke tsc in the close route exhaustive code set → 14b |
| 14b | `apps/bazaar/app/api/periods/[id]/close/route.ts` | `impl-chore` | ۵ | — | ✅ `91ffb3ae` | tsc back to the one pre-existing error |
| [12w](./cards/12w.md) | `apps/bazaar/app/api/inventory/discrepancies/[id]/resolve/route.ts` (+ its test; re-owned from 13) | `impl-chore` | ۵½ | 12, 13 | ✅ `af3113bf` | audited BZR-M25: `correctedUnitPrice` in zod, 4 classes mapped 404/404/409/422 + tests |
| [13b](./cards/13b.md) | `resolution-period.ts` + test · the resolve route + test (re-owned from 12w) · `resolve-discrepancy.ts` only if needed | `impl-build` | ۵¾ | ~~۰۴~~ = رد | ✅ `81d5d8d1` | ۰۴ 1405/08/03: open period not started yet → refuse «دورهٔ جاری»; never date an effect after now |
| [05b](./cards/05b.md) | `apps/bazaar/app/api/inventory/discrepancies/route.ts` · `.../[id]/route.ts` (re-owned from 05) | `impl-chore` | ۶½ | 15 | ✅ `0ccc8959` | from card 15's report: resolver + `unitCode` missing in selects |
| [13c](./cards/13c.md) | `resolution-period.ts` + test · resolve route · `(protected)/inventory/discrepancies/types.ts` | `impl-chore` | ۶½ | 13b | ✅ `4f9de757` | ۰۴ 1405/08/03: only OPEN period is in the past → «رد شود» |
| [17b](./cards/17b.md) | `apps/bazaar/app/api/invoices/autosave/route.ts` | `impl-build` | ۷½ | 17 | ✅ `45461750` | BZR-M25: `resolveFreebieLine` per line (returns `isFreebie`, spread into create); no role gate on autosave — 403 stays on POST |
| [18b](./cards/18b.md) | `apps/bazaar/app/(protected)/invoices/**` | `impl-feature` | ۷½ | 18 | ✅ `3dd16bb3` | BZR-M25: receipt = screen badge + print «(اشانتیون)», price shows «—» not 0; list freebie-count badge; no separate detail page exists |
| [18c](./cards/18c.md) | `apps/bazaar/app/(protected)/pos/**` · one new price-lookup route | `impl-build` | ۷½ | 18 | ✅ `fba94e3c` | ۰۴ 1405/08/03: operator on freebie pre-invoice → warn + block submit · untoggle resumed line → price from server · totals row + payment-dialog line |
| [18d](./cards/18d.md) | `apps/bazaar/app/api/reports/summary/route.ts` · `apps/bazaar/app/(protected)/reports/**` | `impl-feature` | ۷½ | 17 | ✅ `6688360a` | ۰۴: freebies shown separately in the sales report |
| [15](./cards/15.md) | `apps/bazaar/app/(protected)/inventory/discrepancies/**` · `apps/bazaar/config/menu.ts` | `impl-metronic` | ۶ | — | ✅ `dfd7cc76` · `eacb4971` · `562779da` | BZR-M25: stat checked, tsc/eslint clean; not browser-loaded (card 21 does). Own fetch for resolve (apiFetch drops body → can't read `periodChoice`); choice dialog = two equal buttons; gaps → 05b |
| [16](./cards/16.md) | `apps/bazaar/app/(protected)/dashboard/components/open-discrepancies-card.tsx` · `apps/bazaar/app/(protected)/dashboard/components/dashboard-content.tsx` | `impl-feature` | ۶ | — | ✅ `ec357a75` | BZR-M25: tsc/eslint clean; grid `lg:grid-cols-2`→`3` for the third card; not browser-loaded |
| [17](./cards/17.md) | `apps/bazaar/app/api/invoices/route.ts` · `apps/bazaar/lib/pricing/freebie-line.ts` + `.test.ts` | `impl-build` | ۷ | ~~OQ-5~~ = ب | ✅ `a2de6430` | BZR-M25: `isFreebie?` per cart line, manager-only (403); also edited unowned `app/api/invoices/validation.ts` (needed for the zod field). Revenue exclusion needs no query change — `lineTotal=0` flows into `customerAmount` |
| [18](./cards/18.md) | `apps/bazaar/app/(protected)/pos/**` · `apps/bazaar/components/pos/**` (whichever of the two exists — survey first) | `impl-metronic` | ۷ | ~~OQ-5~~ = ب | ✅ `99ca7999` | BZR-M25: cart `isFreebie`, manager-only toggle, totals via `cartTotalsLines` (no edit to compute-cart-totals), resume restores flag. Follow-ups 17b/18b/18c/18d from its report + ۰۴ answers |
| [19](./cards/19.md) | `packages/core/database/prisma/bazaar/scripts/phase19-verify-fixture.ts` · `docs/bazaar/tasks/phase-19/VERIFY_ENV.md` | `impl-build` | ۸ | — | ✅ `082b3925` · `3620f51f` (+19b) | BZR-M25: migrate OK, two identical runs, refuses phase21 DB (exit 1), :4107 /login 200 (`next dev` PID in VERIFY_ENV). CLOSED period put in **org A** → blocks 21/22 → 19b moves it to org C. Periods written directly (closePeriod would refuse on open discrepancies) |
| 19b | same two files as 19 | `impl-build` (resumed 19) | ۸½ | 19 | ✅ `5d54433e` | org A current quarter OPEN; CLOSED+not-started OPEN pair + one OPEN discrepancy in org C |
| [20](./cards/20.md) | `docs/bazaar/ROADMAP.md` (row ۱۹ only) | `impl-chore` | ۹ | — | ✅ `cfd3c10f` | BZR-M27: audit clean, 1 line changed, anchor count 1 before/after; no card blocked on an OQ (all answered 1405/08/01); 04/22f superseded by 04b/22g |
| [21](./cards/21.md) | — (verification only) | `impl-verify` | ۹ | — | ✅ rows ۱–۵ pass (۱–۴ BZR-M25, ۵ BZR-M26) — verify-results/card21-partial.md | card 20 held until 21–23 pass (ROADMAP must not claim done before live checks) |
| [22](./cards/22.md) | — (verification only) | `impl-verify` | ۱۰ | — | ✅ re-run after 19c/22c/22d: rows ۱–۵ + gate row ۶ pass, row ۴ closed half live on org A (422 «دورهٔ ۱۴۰۵ فصل ۲ بسته شده است…») — `verify-results/card22-rerun.md` (BZR-M26). Gaps → 22e. First run: 🔴 stock double-count — `verify-results/card22.md` | Row ۴ closed-period half moved to 22b row ۱۰ (org A has no CLOSED period). OQ-7 ج live: freebie landed 118, other line 8,000→6,118. 🔴 psql after 22: a STOCK_COUNT row already moved stock (count writes the ADJUSTMENT), yet WASTAGE/SUPPLIER_FREEBIE/UNRECORDED_PURCHASE write a second move → دوغ counted 75 now 95 (−15 legit = +5 extra), طعم‌دهنده counted 0 now 80, پنیر counted 0 now 7. PRODUCTION_SHORTAGE stored qty +40 (shortage sign) but means system *under*-stated stock → WASTAGE took −40 to −80 instead of 0. Only INVOICE_ERROR (delta) and RECIPE_FIX (−stockQty) are right. Most resolution moves also leave `inventoryDiscrepancyId` null (only freebie sets it). Decision for ۰۴ pending → fix card(s) 22c, then re-run 22. |
| [19c](./cards/19c.md) | same two files as 19 | `impl-build` | ۱۰½ | 22b | ✅ `742d4441` | BZR-M26: two runs identical, guard exit 1; prices backfilled on update too + null-price guard; new super-admin@phase19.verify.local; org A CLOSED prior quarter · one SUPER_ADMIN · org-A product prices; DB recreated |
| [22c](./cards/22c.md) | `lib/inventory/resolve-*.ts` + tests · `resolve-discrepancy.ts` + test · resolve route · new `lib/inventory/allowed-resolution-kinds.ts` + test | `impl-build` | ۱۰½ | ۰۴ 1405/08/04 | ✅ `d6ed0ad1` | BZR-M26 audit clean, wastage diff read; 126 tests. Shape: typed move + equal opposite ADJUSTMENT (Σqty 0, cost kept for valuation). Recipe-fix move still lacks `inventoryDiscrepancyId` (flagged). ۰۴: count row → resolve never moves qty · production shortage → WASTAGE allowed, stock lifted `+qty` · mismatched kind → 422 |
| [22d](./cards/22d.md) | `apps/bazaar/app/(protected)/inventory/discrepancies/**` | `impl-feature` | ۱۰¾ | 22c | ✅ `34f1f6cd` | BZR-M26: one file; reasons «برای کسری شمارش کاربرد ندارد» / «برای مازاد شمارش کاربرد ندارد»; any non-period 422 shown in-dialog (server text). dialog disables mismatched kinds; then re-run 22 on a fresh DB |
| [22e](./cards/22e.md) | `resolve-recipe-fix.ts` + test · the files that surface `depreciationExpense` per period (worker names them) | `impl-build` | ۱۱ | 22 re-run | ✅ `26362725` | BZR-M26: 5 files, +29/−0; «از جمله ضایعات انبار» under «هزینه‌های دورهٔ جاری», shown when > 0; 211 tests. recipe-fix move unlinked · `wastageExpense` never reaches the period report (پ۱۱ own row, display breakout only) |
| [22f](./cards/22f.md) | `lib/periods/close-period.ts` + test | `impl-chore` | ۱۱ | 22e | ⚠️ `887717bb` | BZR-M26: one-line fix right; its test only asserts `closePeriod` is defined (vacuous) → real assertion goes to 22g. 22e found close never freezes `wastageExpense` |
| [22g](./cards/22g.md) | `lib/periods/close-period.test.ts` | `impl-feature` | ۱۲ | 19d | ✅ `12bd674b` + `fef42287` | BZR-M27 audit (impl-verify): scope only the test file, `close-period.ts` diff empty vs 887717bb; vitest lib/periods 86/86; bite: deleting `wastageExpense: inputs.wastageExpense` → `expected +0 to be 55000` (test:356), file restored by cp; tsc only pre-existing import-roster.ts:21; asserts wastage/periodExpenses/netProfit counted once. Supersedes 22f's vacuous test |
| [19d](./cards/19d.md) | same two files as 19 | `impl-build` | ۱۱½ | 22f | ✅ `1ddcbc70` | BZR-M26: snapshots via real writeValuationSnapshot; worker saw 409 OPEN_PERIOD_IN_PAST live, row stayed OPEN. org B: now-quarter CLOSED + prior OPEN + 1 OPEN row → OPEN_PERIOD_IN_PAST reachable; DB recreated |
| [19e](./cards/19e.md) | same two files as 19 | `impl-build` | ۱۳ | 22g audit | ✅ `73957bb7` | BZR-M27 manager call on card 23 row ۲ uncosted half: **prove live, not accept on unit tests** — ق۱۰ lives or dies on that row; add one org-A product whose only inbound is `unitCost: null`, then impl-verify re-observes row ۲ only · audit clean; VF19A-00007 qty 12 via RETURN `unitCost: null`, worker saw live `unitCost:null value:0`, `uncostedProductCount: 1`; two runs identical, guard exit 1; fixture now self-checks the line. Row ۲ re-observe dispatched (impl-verify) |
| [22b](./cards/22b.md) | — (verification only) | `impl-verify` | ۱۰ | 22 | ✅ row ۴ observed live on org B (409 OPEN_PERIOD_IN_PAST, row stays OPEN) — `verify-results/card23.md` job 1 (BZR-M26). Earlier rerun (BZR-M26, `verify-results/card22b-rerun.md`): row ۸ ✅ untoggle → 30,000 = server = `Product.price`; row ۴ still unreachable (org C's not-started Q4 always wins `latestOpenPeriod`) → 19d, then re-run row ۴. First run: rows ۱–۳ ۵–۷ ۹ pass; ۴ unobserved (no SUPER_ADMIN), ۸ unprovable (price NULL), ۱۰ (22's closed half on org C) → CHOICE_REQUIRED first, 0 writes — `verify-results/card22b.md` (BZR-M26); ۴ ۸ + 22 row ۴ closed half re-run after 19c | closed-period choice (org C), 08b lock live, freebie surfaces 17b–18d |
| [23](./cards/23.md) | — (verification only) | `impl-verify` | ۱۰ | ~~OQ-1~~ = ج | ✅ all five rows pass — row ۲ uncosted half proven live after 19e (BZR-M27): VF19A-00007 `unitCost:null value:0`, DB `unitCost IS NULL`, `uncostedProductCount 1`, `negativeQtyProductCount 3` all value 0, VF19A-00001 still 11,333 — `verify-results/card23.md` + `card23-row2-rerun.md` | open-period P&L moved by 125,349 consistently; CLOSED snapshot untouched |
| [24](./cards/24.md) | `Product` in both schemas + 1 migration · `app/(protected)/products/**` · `app/api/products/**` · null-safe readers in `lib/**` | `impl-build` | ۱۴ | — | ⚠️ `accb7ae2` | ۰۴ 1405/08/10: supplier controls off the product create/edit form; `Product.supplierId` optional; create title «ایجاد کالای جدید» · BZR-M27: audit clean; migration `20261025000000_product_supplier_optional`; POST w/o supplier 201 null, PATCH keeps supplier (psql). 🔴 broke tsc: `InvoiceItem.supplierId` required → 24b |
| [24b](./cards/24b.md) | `InvoiceItem` in both schemas + 1 migration · `app/api/invoices/**` · `app/api/suppliers/route.ts` · `InvoiceItem.supplierId` readers | `impl-build` | ۱۴½ | 24 | ✅ `66175d0c` | ۰۴ 1405/08/10: «قلم بی‌تأمین‌کننده = کالای خود فروشگاه» — out of every supplier settlement, in store totals · BZR-M27 audit clean; migration `20261026000000_invoice_item_supplier_optional`; settlement skips null in `compute-supplier-settlement.ts`; summary report drops null bucket; tsc clean; vitest 605/605 (+2 pre-existing persian-text files); live invoice 201 with null line. Left a 422 guard on returns → 24c |
| [24c](./cards/24c.md) | `SalesReturnItem` in both schemas + 1 migration · `app/api/returns/**` · `(protected)/returns/**` · settlement readers | `impl-build` | ۱۴¾ | 24b | ✅ `3a74493b` | ۰۴ 1405/08/10: «مرجوعی مجاز شود» · BZR-M28 card-audit clean (7 files in scope); 422 guard removed, null supplierId copied; summary report test added. Live return check folded into the pre-PR impl-verify pass · BZR-M27 audit; migration `20261027000000_sales_return_item_supplier_optional`; real reader was `reports/summary` (now pure `buildSupplierBreakdown` + test); tsc clean, vitest 607 (+2 pre-existing); live return 201, `supplierId` NULL. 🔴 pre-existing gap for ۰۴: `/api/settlement/suppliers` ignores sales returns entirely |
| [25](./cards/25.md) | user-visible strings in `apps/bazaar/**` incl. `customers/**` | `impl-feature` | ۱۵ | 24c | ✅ `45632d04` · report `f65761ff` | ۰۴ 1405/08/10: «محصول» → «کالا» everywhere, CRM included · BZR-M28 card-audit clean (45 files); residual 1 code comment; 11 chart-of-accounts rows (`iran-standard.ts`) changed too → ۰۴ 1405/08/10: «کالا بماند، تکرار اصلاح شود» → 25b |
| 25b | `iran-standard.ts` rows changed by 25 | `impl-chore` | ۱۵ | 25 | ✅ `dc9366ce` | fix redundant «… کالای فروش رفته داخلی کالاها» phrasing only |

**The two files more than one card comes near.** `app/api/inventory/count/route.ts`: card **03** adds the guard, card **06** re-owns it for the `unitCost` + discrepancy-row change — 06 never starts before 03 is committed. `lib/periods/collect-period-inputs.ts`: card **08** adds the `wastageExpense` term, card **14** re-owns it for the preflight finding — same rule. Card **15** makes the single `config/menu.ts` edit; card 16 touches no menu file.

## Waves — what is parallel and why the next one waits

| wave | parallel cards | why the next wave waits |
|---|---|---|
| **۱** | 01 | every other card needs the generated client (`InventoryDiscrepancy`, the three enums, `StockMove.inventoryDiscrepancyId`, `AccountingPeriod.wastageExpense`) |
| **۲** | 02 · 03 · 04 | three disjoint files. 04 is pure logic and imports nothing from 02/03 |
| **۳** | 05 · 06 · 07 | 05 is read-only routes, 07 is the write core, 06 re-owns 03's file. None imports another |
| **۴** | 08 · 09 · 10 · 11 | the four unblocked resolution kinds, one file each, all called by 07's dispatcher through a stable signature 07 defines |
| **۵** | 12 · 13 · 14 | 12 and 13 are blocked (OQ-3, OQ-4). 14 is not and ships alone if they stay blocked |
| **۶** | 15 · 16 | the ledger page needs 05's payloads and 07's verb; the dashboard card needs 05's count endpoint only |
| **۷** | 17 · 18 | both blocked on OQ-5. 18 consumes 17's line shape, so **17 before 18** |
| **۸** | 19 | the fixture needs every writer committed |
| **۹** | 20 · 21 | 20 is a docs row; 21 is the first live run on the card-19 DB |
| **۱۰** | 22 · 23 | 22 then 23, serial — same DB, same app on `:4107`, and 22 leaves resolved rows that 23's valuation numbers are read against |

## Decisions of this pack — what a worker would otherwise re-derive, wrongly

### ق۱ — the ledger is its own model, and the proof is one `onDelete` clause

`ProductionInput.productionOrder` is `onDelete: Cascade` (`schema.prisma:1424-1425`): editing a DRAFT production order **deletes and replaces** its input rows. A review verdict stored as a column on `ProductionInput` would be destroyed by a later edit of its own document, silently. So `InventoryDiscrepancy` is a standalone model that snapshots `qty` and `productId` at discovery, and carries `productionInputId` only as a nullable back-reference.

### ق۲ — one ledger, two sources (پ۱ ب), and the discriminator is explicit

`DiscrepancySource { PRODUCTION_SHORTAGE STOCK_COUNT }`. Not inferred from "which FK is non-null" — a stock-count row has no document to point at, so inference would make `source` unreadable for exactly the rows پ۱ ب added. The production path is `app/api/production-orders/[id]/confirm/route.ts:95-104` (one row per input with `shortageQty > 0`); the count path is `app/api/inventory/count/route.ts` POST (one row per product whose `computeAdjustment(...).hasDifference` is true).

### ق۳ — one clock, and it is the one the kardex already keeps

A resolution's period membership is the `createdAt` of the `StockMove` it writes, and the `occurredAt` of any `ExpenseDoc` it writes. **`StockMove` has no event-date column** — verified, `schema.prisma:992-1014` — because the move is created inside the same `$transaction` as the document it belongs to, so `createdAt` *is* the event instant (`valuation.ts` header, third red box). Do not add one, and do not filter a resolution by the date of the production order it came from.

### ق۴ — پ۱۳ is a bug fix, not a new feature, and three places already say so

| source | what it says |
|---|---|
| `purchasing-costing-and-investors.md` §۴-۳ + decision row ۱۰ | official method is **میانگین موزون دوره‌ای**, and میانگین متحرک is rejected by name |
| `apps/bazaar/lib/inventory/valuation.ts:1` | file header reads «میانگین موزون دوره‌ای» |
| `schema.prisma:450` (`Product.currentUnitCost`) | «روش رسمی سند میانگین موزون دوره‌ای است که فقط سر بستن دوره حساب می‌شود» |

What the code actually does is take the **last costed inbound move** and multiply it across the whole quantity (`valuation.ts:98-105`). No card may "preserve existing behaviour" here: existing behaviour contradicts all three documents.

### ق۵ — exactly which numbers پ۱۳ moves, measured, not reasoned

Measured 1405/08/01 against the live station:

| DB | products with ≥۲ distinct inbound `unitCost` | effect of the change |
|---|---|---|
| `bazaar_db` (dev) | — | **none.** The table is empty: `select count(*) from "StockMove"` → `0` |
| `bazaar_phase21_verify` | 0 | **none.** Every product has one inbound cost, so both methods return the same toman. `closingInventoryValue` stays `982,135`; org A ف۲ `netProfit` stays `−5,442,864` |
| `bazaar_phase17_verify` (serving the owner's `:4105`) | 1 — «کرهٔ فلهٔ آزمایشی»: `+100 @10,500`, `−100 @10,500`, `+50 @11,000` | all three of its periods are **CLOSED**, so the frozen snapshots do not move. Only a *live* recomputation differs |

That one product, hand-worked, is the whole story of OQ-1:

```
qty = 50
last costed inbound (today)      = 11,000  →  value 550,000
cumulative weighted (OQ-1 الف)   = round(1,600,000 / 150) = 10,667  →  value 533,350   (−16,650)
periodic, ف۲ window (OQ-1 ب)     = 11,000  →  value 550,000   (unchanged — the 10,500 lot was consumed before ف۲ opened)
```

So: **on an open period, the numbers that move are `closingInventoryValue` (down by the costed-lot spread), `cogs` (up by the same), `grossProfit`, `operatingProfit` and `netProfit` (each down by the same), plus the `totalValue` of any new `InventoryValuationSnapshot` and the live figure on `/inventory` and the valuation preview.** `openingInventoryValue` does **not** move when it comes from a stored `OPENING_SEED` snapshot (`collect-period-inputs.ts:274`), and no `CLOSED` period's stored snapshot moves at all. Under OQ-1 الف and the ف۲ example the delta would have been `netProfit 81,430 → 64,780`; under OQ-1 ب it would have been zero. That is the difference a worker cannot guess.

### ق۶ — «اسناد وابسته» of a confirmed purchase invoice, listed with evidence (پ۴, feeds OQ-3)

A `CONFIRMED` purchase invoice is **not editable today at all**: `app/api/purchase-invoices/[id]/route.ts:85` returns 409 «فقط فاکتور پیش‌نویس قابل ویرایش است», and `:255` the same for DELETE. پ۴ الف therefore needs a **new, narrow corrective verb** — never a relaxation of that 409. What confirming wrote, and would have to be revisited (`app/api/purchase-invoices/[id]/confirm/route.ts`):

| written at confirm | file:line | nature |
|---|---|---|
| one `PURCHASE` `StockMove` per line, `unitCost = landedUnitCost` | `confirm/route.ts:69-80` | kardex event, feeds every valuation |
| `Product.purchasePrice` **and** `Product.currentUnitCost` | `confirm/route.ts:94` | live cache, feeds POS and production |
| `CapitalMove` rows via `openCreditForInvoice` | `confirm/route.ts:111`, `lib/capital/credit-moves.ts:97` | only when `featureCapital`; a partner's contribution |
| `PurchaseInvoiceItem.allocatedExpense` / `landedUnitCost` | `lib/costing/recompute-landed-cost.ts:13` | recomputed, never incremented |
| `PurchaseInvoice.total` → **supplier balance** | `schema.prisma:1044`, derived in `app/api/purchase-invoices/route.ts:39` | derived, never stored (ق۷) |

And three things downstream that are **deliberately snapshots** and whose rewriting changes settled money: `InvoiceItem.purchaseUnitCost` (`schema.prisma:868`, snapshot reason at `:865-866`), `ProductionInput.unitCost` (`schema.prisma:1431`, snapshot reason at `:1429-1430`), `InventoryValuationLine` rows of any committed snapshot.

### ق۷ — the supplier balance is derived, so پ۶ has exactly two implementations

`PurchaseInvoice` has no balance column; the number is `total − Σ PaymentOut.amount`, computed at read time (`app/api/purchase-invoices/route.ts:39`). So "the balance changes" means either `PurchaseInvoice.total` changes, or a new document exists. There is no third way, and a card that claims to move the balance without doing one of those two is wrong.

### ق۸ — stock only ever moves through `applyStockMove`

`lib/inventory/apply-stock-move.ts:45` is the only place that pairs the `StockMove` row with the atomic `UPDATE "Product" SET "stockQty" = COALESCE("stockQty",0) + $qty` that keeps the cache honest under concurrency (the `Category.localBarcodeSeq` pattern). A resolution that calls `tx.stockMove.create` directly leaves `Product.stockQty` stale. Every resolution kind in cards 08–12 goes through `applyStockMove`, with an **explicit** `unitCost`.

### ق۹ — `OPEN_INVENTORY_DISCREPANCY` is a `blocker`, and the ack path is deliberately unused

پ۸ الف. `PreflightFindingSeverity` has two values and `'warning'` means "closable with an explicit user ack on that code" (`collect-period-inputs.ts:87`, `close-period.ts:73`). ۰۴ chose `blocker`, so the new code must **not** be added to anything that reads `acknowledgedWarnings` — a `blocker` is unackable by construction (`preflightBlocksClose` returns true on any blocker regardless of the ack set).

### ق۱۰ — `0` and `null` are different costs and the code already depends on the difference

`unitCost = 0` is a real, known price (a freebie); `unitCost = null` is "this move carries no price". `valueStockAt` treats them differently on purpose: a `0` passes the `unitCost !== null` test at `valuation.ts:98` and becomes the product's cost, while a `null` sends the product to `uncostedProductCount` (`valuation.ts:111`). A freebie line (پ۳) is therefore **explicitly `0`**, never `null`, and the "unknown cost" case stays `null`.

### ق۱۱ — a zero-price *customer* freebie line cannot be expressed today, measured

`app/api/invoices/route.ts:147` sets `unitPrice = product.price ?? 0` from the **product**, and the request body carries no per-line price. So پ۳'s second half ("قلم با قیمت ۰ روی فاکتور فروش") needs a new per-line input, not a price the cashier types — which is also why it is gated on OQ-5 rather than guessed. The matching sales-side cost snapshot already exists and is correct: `resolveInvoiceItemCost` (`lib/pricing/resolve-invoice-item-cost.ts:23`), whose own comment says an explicit zero is kept distinct from an unknown cost.

### ق۱۲ — the measured guard hole this phase inherits, and why it is real

`grep -rn assertPeriodOpen apps/bazaar/app/api/inventory` → **nothing**. Nine routes plus `lib/assets/run-depreciation.ts` take the guard; the inventory count/adjust path does not. It matters because **nothing requires a quarter to be over before it is closed** — `app/api/periods/[id]/close/route.ts` checks only `status !== 'OPEN'` (`:73`) and `jalaliQuarterRange` is derived from the year/quarter, never compared to now (`app/api/periods/route.ts:59`). Close ف۳ on its first day and every inventory count for the next three months lands **inside a CLOSED period** with no error, while the same action dated into that period through a purchase invoice, a production order, an expense or an outbound payment is refused with 409. On reopen-and-re-close (phase-21 ق۱۴) the recomputed closing inventory then disagrees with the number that was published. Card [03](./cards/03.md) closes it and depends on no answer.

> **BZR-M27, ۱۴۰۵/۰۸/۰۶:** همهٔ کارت‌ها بسته‌اند (HEAD `ee1c87cd`). ۰۴: PR این شاخه به `main` **بعد از رفع ایرادهای ظاهری** که خودش می‌گوید — پیش از آن PR نزن.

> **BZR-M27, ۱۴۰۵/۰۸/۱۰ — ایرادهای ظاهری ۰۴:** کارت‌های ۲۴ و ۲۵ روی همین شاخه، سپس PR. **ریال کردن کل برنامه و داده (ذخیره به ریال، با تنظیم «نمایش تومان» یا فقط در فاکتور/چاپ یا در کل برنامه)** = فاز جدا با شاخهٔ خودش — PR فاز ۱۹ منتظرش نمی‌ماند.

> **۰۴، ۱۴۰۵/۰۸/۱۰ (BZR-M28) — تسویهٔ تأمین‌کننده:** عین پاسخ: «تسویه با تامین کننده فقط بر طبق فاکتورهای خرید و برگشت از خرید محاسبه میشود و ربطی به فروش و مرجوعی فروش ندارد. مرجوعی فروش کالای دارای تامین کننده فقط موقعی مهم است که کالا امانی باشد». در پاسخ به گپ BZR-M27 («`/api/settlement/suppliers` مرجوعی فروش را نمی‌بیند»): **در فاز ۱۹ فقط ثبت شود** — کاری نمی‌شود. بعداً باید سنجید تسویهٔ فعلی (که فروش‌محور است) با این قاعده می‌خواند یا نه، و کالای امانی چطور حساب می‌شود.

> **BZR-M28 — پیش از PR:** impl-verify `40d8779b` (`verify-results/pre-pr.md`): 24/24b/24c/25 audit clean · vitest 607/607 (+2 pre-existing persian-text files; card 25's ECONNREFUSED was the DB being down) · tsc only `import-roster.ts:21` · browser on :4107: «ایجاد کالای جدید», no supplier control, «کالا» across nav/lists · supplier-less sale 201 + return 201, both `supplierId` NULL. 25b `dc9366ce`: rows 511001/511002 de-duplicated.
