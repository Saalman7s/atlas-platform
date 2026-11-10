# PACK — bazaar / phase 27 «اطلاعات پایه» — item tree, units, brands, tracking

> spec: [`docs/bazaar/features/base-data.md`](../../features/base-data.md) — the table at its end holds **۰۴'s answers Q1–Q39 and every sub-answer**; they are binding and override every recommendation in [`QUESTIONS.fa.md`](./QUESTIONS.fa.md)/[`QUESTIONS-2.fa.md`](./QUESTIONS-2.fa.md)/[`QUESTIONS-3.fa.md`](./QUESTIONS-3.fa.md). Cards cite `Q<n>`, never «the recommendation». Q40–Q41 are open: [`QUESTIONS-4.fa.md`](./QUESTIONS-4.fa.md).
> survey: [`SURVEY.md`](./SURVEY.md) — §1 DB today · §2 core · §3 UI · §4 blast radius · §6 why materialized path · §8 pass-2 impact. A card names a file; the survey says why. research: [`features/research/item-master-dasht-sepidar.md`](../../features/research/item-master-dasht-sepidar.md).
> copy reference for this phase: **`apps/bazaar` itself** — a `parentId` tree with client-side depth, group-holds-the-defaults inheritance (`AssetGroup`→`FixedAsset`), a module flag on a menu item (`featureAccounting`), an atomic quantity ledger (`lib/inventory/apply-stock-move.ts`) and an `isActive` retirement flag all exist here. The only thing with **no** source in this app is image upload — card 14 names its source.
> parallel sessions: 1 (W1) · up to 4 (W2) · up to 7 (W3/W4). Commit prefix: `feat(bazaar):` unless a card says otherwise. Phase status: [`ROADMAP.md`](../../ROADMAP.md); **card** status: the table below and nowhere else.
> Written by architect pass 3 of `BZR-M31`, ۱۴۰۵/۰۸/۱۹ (2026-11-10); card bodies 10–25 and the Q36–Q39 follow-through added by the second run of the same pass, same day.
> **Out of scope:** ROADMAP 23 and 26 · `crm-demo/**` · multiple warehouses (**Q5 = الف**) · batch-level cost (**Q33 = الف** — `lib/inventory/valuation.ts` and `lib/periods/**` are **not** rewritten) · dated price lists (**Q16 = الف**) · definable item properties (**Q13** — one free note only).

## Ownership table

> **Measured 22.9KB, over the ۱۵KB `pack.py lint` target, deliberately:** 25 rows of explicit owner paths are the bulk and the ownership table is never archived (§۴-۱). Read status with `python3 scripts/ops/pack.py docs/bazaar/tasks/phase-27/PACK.md status|row 07`, not by opening this file; when W1 and W2 close, archive their decision text with `pack.py … archive --apply`.

Paths are disjoint **within a wave**; a path repeated across waves is sequential, not a conflict.

| # | title | owner paths | agent | status | commit |
|---|---|---|---|---|---|
| [01](./cards/01.md) | Category tree columns + backfill (`path`, `depth`, `isActive`, nullable discount/code, tax, accounts, minStock) | `packages/core/database/prisma/bazaar/schema.prisma` · `apps/bazaar/prisma/schema.prisma` · `…/migrations/20261110000000_category_tree/**` · `…/scripts/phase27-verify-fixture.sql` · `apps/bazaar/lib/db.ts` | impl-build — one migration, one recursive-CTE backfill, and trap ۱ | ⬜ | |
| [02](./cards/02.md) | Leaf-only data migration: «<name> — عمومی» child + move items (Q22) | `…/migrations/20261110000100_category_leaf_only/**` · `…/scripts/phase27-leaf-migration-report.ts` | impl-build — a data migration on live rows, with a report | ⬜ | |
| [03](./cards/03.md) | `Unit` table + item/purchase-line unit columns + label migration + tenant seed (Q8/Q23–Q27) | `schema.prisma` ×2 · `…/migrations/20261110000200_unit_table/**` · `…/prisma/bazaar/add-tenant.ts` | impl-build — reverses a shipped decision; must be behaviour-neutral by construction | ⬜ | |
| [04](./cards/04.md) | `Product` + `Brand` base-data columns + four `Organization` settings (Q6/Q8/Q10–Q15/Q18/Q30/Q31/Q35) | `schema.prisma` ×2 · `…/migrations/20261110000300_product_base_data/**` | impl-build — ~10 columns, every default chosen to be invisible | ⬜ | |
| [05](./cards/05.md) | `ProductBatch` + batch reference on 7 documents + the expiry-override pair (Q12/Q28/Q31/Q32) | `schema.prisma` ×2 · `…/migrations/20261110000400_product_batch/**` | impl-build — a new dimension on the inventory ledger | ⬜ | |
| [06](./cards/06.md) | Tree helpers + the one inheritance fold (pricing, discount, tax, accounts, minStock) | `apps/bazaar/lib/categories/**` · `apps/bazaar/lib/pricing/pricing-settings.ts` · `…/resolve-pricing.server.ts` · `…/resolve-effective-discount.ts` | impl-build — every later wave consumes it; must be byte-identical on today's shallow trees | ⬜ | |
| [07](./cards/07.md) | SKU prefix + barcode `numericCode` from the nearest coding ancestor, manual item code | `apps/bazaar/lib/generate-sku.ts` · `apps/bazaar/lib/barcode/ean13.ts` + its test · `apps/bazaar/lib/products/**` | impl-build — concurrency-sensitive generators; a wrong counter means duplicate barcodes | ⬜ | |
| [08](./cards/08.md) | Unit runtime: org unit map, map-aware `toBaseQty`/`formatQty`/precision, second-unit factor | `apps/bazaar/lib/units/**` | impl-build — 46 call sites must keep working while the source of truth moves | ⬜ | |
| [09](./cards/09.md) | Tracking core: FEFO, expiry classification, batch numbering, opening batch | `apps/bazaar/lib/tracking/**` | impl-build — pure, heavily tested, consumed by all of W4 | ⬜ | |
| [10](./cards/10.md) | Categories API: tree, subtree move, `isActive`, delete/transfer (Q17), leaf-only, confirm counts (Q3) | `apps/bazaar/app/api/categories/**` | impl-feature — existing route shape, new operations · **BLOCKED-ON Q40** (the `DELETE`+transfer branch only) | ⬜ | |
| [11](./cards/11.md) | Categories UI: tree screen, move, confirmation screen with counts, transfer-and-delete | `apps/bazaar/app/(protected)/categories/**` | impl-feature — extends a page that is already depth-agnostic · **BLOCKED-ON Q40** (the «انتقال و حذف» dialog only) | ⬜ | |
| [12](./cards/12.md) | Products API: new fields, manual code, leaf-only, type good/service, tax, مؤدیان id | `apps/bazaar/app/api/products/route.ts` · `apps/bazaar/app/api/products/[id]/route.ts` | impl-feature — conventional CRUD against a decided schema | ⬜ | |
| [13](./cards/13.md) | Products UI: the new fields grouped into the Metronic form; list badges (min stock, near expiry, unknown batch) | `apps/bazaar/app/(protected)/products/**` **except** `hypermarket-quick-add/**` and `components/product-image-field.tsx` | **impl-metronic** — «just add the fields» is a pile of small judgements about grouping, labels and which control fits (`PROMPTS.md` §2) | ⬜ | |
| [14](./cards/14.md) | Item image (Q14): `@atlas/s3` wiring, upload + serve route, shared image helper, form field | `apps/bazaar/app/api/products/[id]/image/**` · `apps/bazaar/app/api/files/[...path]/**` · `apps/bazaar/lib/images/**` · `apps/bazaar/app/(protected)/products/components/product-image-field.tsx` · `apps/bazaar/package.json` · `packages/core/s3/src/index.ts` · `docker-compose.dev.yml` (bazaar block only) | impl-build — the only card with no source in this app; adds a workspace dep, a bucket, a compose `depends_on` and five env keys | ⬜ | |
| [15](./cards/15.md) | Units & brands base data: locked system units, free additions, full brand (code, active, logo, note) | `apps/bazaar/app/api/units/**` · `apps/bazaar/app/api/brands/**` · `apps/bazaar/app/(protected)/units/**` · `apps/bazaar/app/(protected)/brands/**` · `apps/bazaar/config/menu.ts` | impl-feature — two conventional CRUD surfaces · ✅ **unblocked, Q38 = الف** | ⬜ | |
| [16](./cards/16.md) | Campaign subtree scope (Q16) + report roll-up by `path` | `apps/bazaar/lib/pricing/active-campaigns.server.ts` · `…/campaign-price.ts` · `apps/bazaar/app/api/price-campaigns/**` · `apps/bazaar/app/(protected)/price-campaigns/**` · `apps/bazaar/lib/reports/**` · `apps/bazaar/app/(protected)/reports/components/category-breakdown-table.tsx` | impl-feature — a scope change inside a tested engine | ⬜ | |
| [17](./cards/17.md) | Settings: quick-add group picker (Q18), tracing switch, serial-mandatory (Q30), near-expiry days (Q31-ج) | `apps/bazaar/app/api/settings/route.ts` · `apps/bazaar/app/(protected)/settings/**` · `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/api/products/hypermarket-quick-add/**` · `apps/bazaar/app/(protected)/products/hypermarket-quick-add/**` | impl-feature — settings panel, established pattern | ⬜ | |
| [18](./cards/18.md) | Batch dimension on the stock ledger + `stockQty` rebuild + concurrency + opening tracing | `apps/bazaar/lib/inventory/apply-stock-move.ts` · `…/apply-stock-move.concurrency.test.ts` · `…/rebuild-stock-qty.ts` · `…/open-tracing.server.ts` · `apps/bazaar/app/api/inventory/moves/**` | impl-build — the single ledger all valuation reads; needs `stockQty`'s atomicity guarantee | ⬜ | |
| [19](./cards/19.md) | Purchase: batches on confirm, factor override temporary/permanent (Q27), past-expiry warning (Q31-ب) | `apps/bazaar/app/api/purchase-invoices/**` · `apps/bazaar/app/(protected)/purchases/**` | impl-build — the override has a permanent-vs-temporary branch and a stored-on-the-line invariant | ⬜ | |
| [20](./cards/20.md) | Till: FEFO + one-click change (Q29), serial scan, near-expiry warn, expired block + admin override (Q31), unknown-serial row (Q30-ب/Q36) | `apps/bazaar/app/api/pos/**` · `apps/bazaar/app/api/invoices/**` · `apps/bazaar/app/(protected)/pos/**` | impl-build — the hot path; scan speed plus a warn/block matrix · ✅ Q36 = الف · **BLOCKED-ON Q41** (the who-authorises branch only) | ⬜ | |
| [21](./cards/21.md) | Returns to the original line's batch (Q32) | `apps/bazaar/app/api/returns/**` · `apps/bazaar/app/(protected)/returns/**` | impl-feature — follows the batch reference the invoice line already stores | ⬜ | |
| [22](./cards/22.md) | Count & discrepancy per batch (Q32) + the Q34 unknown-batch split endpoint | `apps/bazaar/app/api/inventory/count/**` · `apps/bazaar/app/api/inventory/discrepancies/**` · `apps/bazaar/lib/inventory/resolve-*.ts` · `…/count-discrepancy.ts` · `…/open-discrepancy.ts` · `apps/bazaar/app/(protected)/inventory/**` **except** `incomplete-serials/**` | impl-build — 8 resolution kinds, each with its own test, all now naming a batch | ⬜ | |
| [23](./cards/23.md) | Production in/out + wastage batches (Q32): output batch number, expiry from `shelfLifeDays` | `apps/bazaar/app/api/production-orders/**` · `apps/bazaar/lib/production/**` · `apps/bazaar/app/(protected)/production/**` | impl-feature — an existing confirmed flow gains the batch argument | ⬜ | |
| [24](./cards/24.md) | Batch screens: per-item batch list, near-expiry list, unknown-batch split (Q34), «سریال‌های ناتمام» (Q36) | `apps/bazaar/app/api/batches/**` · `apps/bazaar/app/(protected)/batches/**` · `apps/bazaar/app/(protected)/inventory/incomplete-serials/**` · `apps/bazaar/config/menu.ts` | impl-metronic — four new screens from theme parts, each a judgement about what is real data · ✅ **unblocked, Q36 + Q37 = الف** | ⬜ | |
| [25](./cards/25.md) | One integrated browser pass: tree → item → purchase → sale → return → count, on `:4109` | `docs/bazaar/tasks/phase-27/verify-results/**` · `docs/bazaar/ROADMAP.md` | impl-tester — the pack's only browser test | ⬜ | |
| [26](./cards/26.md) | Sidebar: three accordion heads (اطلاعات پایه / خرید و فروش / انبار), per ۰۴ 1405/08/19 — temporary layout | `apps/bazaar/config/menu.ts` · bazaar sidebar component · `?new=1` hook on products/suppliers/customers list pages | impl-metronic — runs now, before 15 and 24 (both later touch `menu.ts`) | ⬜ | |

**All 25 cards now have bodies in `cards/`** (01–09 written by pass 3 run 1, 10–25 by pass 3 run 2, ۱۴۰۵/۰۸/۱۹ — `EXC-M4`: a whole pack in one run reaches 1.1M tokens, so the split was by run). 🔴 **Two card bodies were amended by run 2 before dispatch and their text is now ahead of this table's first draft:** card 04 also ships the four `Brand` columns and `Organization.quickAddCategoryId` (**Q8 = ب**, **Q18 = الف** had no columns anywhere), and card 05 also ships `InvoiceItem.expiryOverrideReason`/`expiryOverrideById` (**Q31** has nowhere to record the reason). Both belong in wave ۱ because **wave ۱ closes at card 05 and no later card may add a migration.** Card 03 was already in flight when that was found and needs **no** change.

`config/menu.ts` appears twice (cards 15 and 24) in **different waves** — sequential, not a conflict. `app/(protected)/inventory/**` is split between cards 22 and 24 by the `except` clause above.

## Wave plan

| Wave | Cards | Content | Parallel? |
|---|---|---|---|
| **W1 — schema & migrations** | 01–05 | five migrations in timestamp order, each with its live-install line | ❌ **strictly sequential** — all five own `schema.prisma`, one at a time |
| **W2 — pure core** | 06–09 | the folds, the generators, the unit runtime, FEFO/expiry. Unit-tested; no routes, no UI | ✅ 4 in parallel (disjoint `lib/` dirs) |
| **W3 — group & item API + UI** | 10–17 | the surface ۰۴ sees: tree screen, item form, units & brands, campaign/report subtree, settings | ✅ 14 first, then 10·11·12·13·15·16·17 |
| **W4 — tracking across the flows** | 18–24 | **Q32 = الف**: purchase · till · return · count · production · wastage, all behind `featureTracing` | ✅ 18 first, then 19–24 |
| **W5 — integration** | 25 | one browser pass over the whole chain, on the shared dev env | — |

**No per-card browser test.** Card acceptance is `psql`, `vitest`, `tsc` or `curl`. The single browser pass is card 25 (`impl-tester`).

## Six things no card may get wrong

🔴 **۱. Three live installs (تعاونی · لوازم‌التحریر نمونه · آوین), ~210 items, nothing changes unannounced.** Every migration card carries a `live installs:` line and that line is part of its acceptance. Two traps that are easy to get backwards: **(الف)** `Category.discountPercent` becomes nullable but every stored value stays — `0` keeps meaning «zero discount», not «inherit»; turning today's `0` into `NULL` would give every child of the 20٪ group a 20٪ discount tomorrow morning (card 01). **(ب)** tracking ships **off** — **Q35 = الف**, `featureTracing` defaults `false`, so cards 18–24 add tables and code paths invisible until a store switches it on; **Q30-ب** only sets the *default of the serial setting*, it does not turn tracing on.

🔴 **۲. The tree is `parentId` + a materialized `path`/`depth`, `parentId` stays the source of truth.** `SURVEY.md` §6 rejected `ltree` (needs `CREATE EXTENSION`, no Prisma scalar) and the closure table (a third invariant). `path` is a `/`-delimited chain of **ids**, never slugs — a rename must never rewrite paths. Descendant queries stay in the query builder (`path: { startsWith }`); **the only raw SQL this design adds is the subtree move.**

🔴 **۳. Items live on leaf groups only (Q1 = الف) — a *write-path* rule.** Every path that assigns a category rejects a non-leaf: `app/api/products/{route,[id]}`, `hypermarket-quick-add`, `ImportBatch.categoryId`, `Organization.defaultCategoryId`. Adding a child to a group that holds items is a compound operation with a confirmation screen — auto-create «<name> — عمومی» and move the items (**Q21 = ب**), card 02's shape at runtime.

🔴 **۴. Wave 2 is additive; the tree typechecks after every single card.** The unit map (**Q8**) and the chain fold (**Q2**) would otherwise break 46 unit-aware files and the whole pricing path at once. Every wave-2 function keeps its current call shape working: the unit map is an **optional** argument falling back to the static catalog, the fold is a variadic extension, not a replacement. Wave 3 moves call sites over.

🔴 **۵. Money stays `Decimal(20,0)` rial at rest and `number` across the API** — the result extension in `apps/bazaar/lib/db.ts` is the boundary, and a new money column not added to it reaches the client as `Prisma.Decimal` and crashes the page. **No card here needs one:** the second-unit factor is an `Int` count of base units and tax is an `Int` percent (cards 03–05 say so).

🔴 **۶. Quantities stay integers in the base unit.** **Q26 = الف**: «رقم اعشار مجاز» is a per-unit *input* rule, enforced in **purchase and production only, not at the till**, with a Persian rejection message. Nothing changes `StockMove.qty`'s type.

## Architectural decisions this pack fixes (do not re-litigate in a card)

| # | Decision | Binds |
|---|---|---|
| A1 | `Category.path` + `depth`, recursive-CTE backfill, `@@index([organizationId, path])`; subtree move = one `$executeRaw` inside the `parentId` transaction | 01, 06, 10 |
| A2 | `skuPrefix`/`numericCode` nullable; inherit from the nearest coding ancestor (**Q6**) — the 0–99 cap now limits *coding* groups, not every node | 01, 07 |
| A3 | One fold, one order, for every inherited setting: **item → nearest ancestor with a value → organization default** (**Q2 = الف**) — pricing, discount, tax, the four accounts, `minStockQty`, `isProducible` | 06 |
| A4 | `Unit` per organization: ۹ locked system rows (**Q23**), mandatory dimension + factor to that dimension's base (**Q25**, fourth dimension `LENGTH` = millimetre), `decimals` (**Q26**); `lib/units/catalog.ts` becomes the **seed definition** | 03, 08, 15 |
| A5 | Serial = a batch of quantity 1, **one** table `ProductBatch` (**Q28**); expiry and production date are batch attributes | 05, 09, 18–24 |
| A6 | Second unit from the table, **factor on the item wins** (**Q27**); a purchase invoice may override it for that document or permanently, and the factor used is stored on the line — **a past invoice never changes** | 03, 08, 19 |
| A7 | The four `Category` account links (**Q4 = ب**) are **stored and inert this phase** — `PostingRule` does not exist yet (`SURVEY.md` §1.4), so no card may claim a journal entry as acceptance | 01, 10, 11 |
| A8 | The «سریال نامعلوم» row of **Q30-ب** is **one `ProductBatch` per sold unit** (`isUnknown`, `kind = SERIAL`, a per-line placeholder `batchNo`), and **Q36 = الف** completion writes the real serial **into that row** — `InvoiceItem.batchId` is never rewritten, so «the invoice is final at the moment of sale» is literally true | 20, 24 |
| A9 | One image pipeline for the whole phase: `apps/bazaar/lib/images/` (card 14), key = `<organizationId>/<kind>/<entityId>-<ts>.<ext>` so the tenant check on the serve route is a string compare. The brand logo of **Q8 = ب** reuses it with `kind: 'brand'` — there is **no** second upload path | 14, 15 |

## Execution environment — read before writing any test command

- **Postgres** `localhost:15432` (`atlas-postgres-dev`, `atlas`/`atlas`), verified listening. **Verify DB `bazaar_p27_verify`** — card 01 creates it, every later card reuses it:
  ```bash
  docker exec atlas-postgres-dev psql -U atlas -d postgres -c "CREATE DATABASE bazaar_p27_verify OWNER atlas;"
  cd packages/core/database && BAZAAR_DATABASE_URL="postgresql://atlas:atlas@localhost:15432/bazaar_p27_verify" npx prisma migrate deploy --config prisma.config.bazaar.ts
  ```
  🔴 **Never touch `bazaar_phase17_verify`, `bazaar_phase19_verify`, `bazaar_phase21_verify` or `bazaar_rial_verify`** — four earlier phases' review state belongs to ۰۴. `bazaar_db` is the shared dev DB and is **empty** (measured: 1 org, 0 products) — it proves nothing about a backfill.
- **The fixture is the acceptance.** Card 01 writes `…/prisma/bazaar/scripts/phase27-verify-fixture.sql`: one org, a 4-level tree, a group holding both items and a child, items with three distinct free-text `unit` labels and non-zero `stockQty`, a child with `discountPercent = 0` under a parent with `20`. Later cards `psql -f` it; nobody rewrites it. Lineage: `scripts/phase{17,19,21}-verify-fixture.ts`.
- **Verify app port `4109`** — free (`ss -ltn`: only `:4101` listens in the 41xx range, `crm-demo.service`; no 41xx port in `docker-compose.dev.yml`). `bazaar-rial-4108.service` exists but is `failed`: do not reuse 4108, do not restart it, never restart `:4101`.
- Prisma 7: CLI from `packages/core/database`, always `--config prisma.config.bazaar.ts`, **never** `--schema`. Client: `pnpm --filter @atlas/database db:generate:bazaar` **on the host** (in the container it writes to the wrong place).
- 🔴 **Tests and typecheck run from `apps/bazaar`, not through `pnpm --filter`** — measured: `pnpm --filter @atlas/bazaar exec tsc --noEmit` was SIGKILLed; `cd apps/bazaar && npx vitest run lib/units` finished in 168ms, 13 passing. Use `npx vitest run <dir>` (one directory at a time), `npx tsc --noEmit`, `npx eslint <files>` — **never** `next lint --file`.
- 🔴 **Two pre-existing failures; neither is yours, and «pass» means «nothing new beyond these».** (۱) `tsc` errors on `lib/sponsor/import-roster.ts:21` — `@atlas/excel-import` declares `main: ./dist/index.js` and **has no `dist/` in a fresh worktree**; `pnpm --filter @atlas/excel-import build` clears it and **must not be committed** (the same trap is card 14's whole point: `@atlas/s3` is also a built package). (۲) `npx vitest run lib` reports 2 pre-existing `@atlas/persian-text` load failures.
- 🔴 **`tsc` may be OOM-killed here** (`Killed`, exit **137** — measured with ~3GB of 20GB free, other sessions resident). If it is, say so and fall back to `vitest` + `eslint` on your own paths; **never report a typecheck you did not get**.

## Open questions — [`QUESTIONS-4.fa.md`](./QUESTIONS-4.fa.md)

**Q36–Q39 are answered** (۰۴, ۱۴۰۵/۰۸/۱۹, all **الف** — the last four rows of the table at the end of `features/base-data.md`): Q36 ⟶ card 20 and card 24's «سریال‌های ناتمام» screen · Q37 ⟶ card 24 and card 17 (switching off is display-only) · Q38 ⟶ card 15 unblocked · **Q39 ⟶ no extra data card: the `unitId = NULL` rows stay as they are and the store changes them itself from the item form (card 13's muted «واحد قدیمی» hint). The data card this table used to list is deleted, not deferred.**

Two new behaviour choices came out of writing the card texts. **Neither blocks W1, W2 or any other card**, and each blocks only one branch of its card — the card body says exactly which line is pending. A blocked branch must not be written until the answer lands in `features/base-data.md`.

| Q | What is unsettled | Blocks |
|---|---|---|
| Q40 | **Q17**'s «انتقال همه به گروه X و سپس حذف» versus its «حذف گروه با سابقهٔ فروش **همیشه** ناممکن»: after the items move out the group is empty, and sales history follows the **item** (an invoice line references a product, not a group) — so does the transfer re-attribute past report numbers to group X, and is it allowed at all? | 10, 11 — the delete/transfer branch only |
| Q41 | **Q31**'s «عبور فقط مدیر با ثبت دلیل در سند» at the till: the cashier is an `OPERATOR` and this app has **no** in-the-moment supervisor-authorisation mechanism anywhere. Admin-session-only, a supervisor password dialog, a shared PIN, or no override at all? | 20 — the who-authorises branch only |
