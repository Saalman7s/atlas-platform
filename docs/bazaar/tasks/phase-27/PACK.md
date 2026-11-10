# PACK — bazaar / phase 27 «اطلاعات پایه» — item tree, units, brands, tracking

> spec: [`docs/bazaar/features/base-data.md`](../../features/base-data.md) — the table at its end holds **۰۴'s answers Q1–Q35 and every sub-answer**; they are binding and override every recommendation in [`QUESTIONS.fa.md`](./QUESTIONS.fa.md)/[`QUESTIONS-2.fa.md`](./QUESTIONS-2.fa.md). Cards cite `Q<n>`, never «the recommendation».
> survey: [`SURVEY.md`](./SURVEY.md) — §1 DB today · §2 core · §3 UI · §4 blast radius · §6 why materialized path · §8 pass-2 impact. A card names a file; the survey says why. research: [`features/research/item-master-dasht-sepidar.md`](../../features/research/item-master-dasht-sepidar.md).
> copy reference for this phase: **`apps/bazaar` itself** — a `parentId` tree with client-side depth, group-holds-the-defaults inheritance (`AssetGroup`→`FixedAsset`), a module flag on a menu item (`featureAccounting`), an atomic quantity ledger (`lib/inventory/apply-stock-move.ts`) and an `isActive` retirement flag all exist here. The only thing with **no** source in this app is image upload — card 14 names its source.
> parallel sessions: 1 (W1) · up to 4 (W2) · up to 7 (W3/W4). Commit prefix: `feat(bazaar):` unless a card says otherwise. Phase status: [`ROADMAP.md`](../../ROADMAP.md); **card** status: the table below and nowhere else.
> Written by architect pass 3 of `BZR-M31`, ۱۴۰۵/۰۸/۱۹ (2026-11-10).
> **Out of scope:** ROADMAP 23 and 26 · `crm-demo/**` · multiple warehouses (**Q5 = الف**) · batch-level cost (**Q33 = الف** — `lib/inventory/valuation.ts` and `lib/periods/**` are **not** rewritten) · dated price lists (**Q16 = الف**) · definable item properties (**Q13** — one free note only).

## Ownership table

> **Measured 19.5KB, over the ۱۵KB `pack.py lint` target, deliberately:** 25 rows of explicit owner paths are the bulk and the ownership table is never archived (§۴-۱). Read status with `python3 scripts/ops/pack.py docs/bazaar/tasks/phase-27/PACK.md status|row 07`, not by opening this file; when W1 and W2 close, archive their decision text with `pack.py … archive --apply`.

Paths are disjoint **within a wave**; a path repeated across waves is sequential, not a conflict.

| # | title | owner paths | agent | status | commit |
|---|---|---|---|---|---|
| [01](./cards/01.md) | Category tree columns + backfill (`path`, `depth`, `isActive`, nullable discount/code, tax, accounts, minStock) | `packages/core/database/prisma/bazaar/schema.prisma` · `apps/bazaar/prisma/schema.prisma` · `…/migrations/20261110000000_category_tree/**` · `…/scripts/phase27-verify-fixture.sql` · `apps/bazaar/lib/db.ts` | impl-build — one migration, one recursive-CTE backfill, and trap ۱ | ⬜ | |
| [02](./cards/02.md) | Leaf-only data migration: «<name> — عمومی» child + move items (Q22) | `…/migrations/20261110000100_category_leaf_only/**` · `…/scripts/phase27-leaf-migration-report.ts` | impl-build — a data migration on live rows, with a report | ⬜ | |
| [03](./cards/03.md) | `Unit` table + item/purchase-line unit columns + label migration + tenant seed (Q8/Q23–Q27) | `schema.prisma` ×2 · `…/migrations/20261110000200_unit_table/**` · `…/prisma/bazaar/add-tenant.ts` | impl-build — reverses a shipped decision; must be behaviour-neutral by construction | ⬜ | |
| [04](./cards/04.md) | `Product` base-data columns + three `Organization` settings (Q6/Q10–Q15/Q30/Q31/Q35) | `schema.prisma` ×2 · `…/migrations/20261110000300_product_base_data/**` | impl-build — ~10 columns, every default chosen to be invisible | ⬜ | |
| [05](./cards/05.md) | `ProductBatch` + batch reference on 7 documents (Q12/Q28/Q32) | `schema.prisma` ×2 · `…/migrations/20261110000400_product_batch/**` | impl-build — a new dimension on the inventory ledger | ⬜ | |
| [06](./cards/06.md) | Tree helpers + the one inheritance fold (pricing, discount, tax, accounts, minStock) | `apps/bazaar/lib/categories/**` · `apps/bazaar/lib/pricing/pricing-settings.ts` · `…/resolve-pricing.server.ts` · `…/resolve-effective-discount.ts` | impl-build — every later wave consumes it; must be byte-identical on today's shallow trees | ⬜ | |
| [07](./cards/07.md) | SKU prefix + barcode `numericCode` from the nearest coding ancestor, manual item code | `apps/bazaar/lib/generate-sku.ts` · `apps/bazaar/lib/barcode/ean13.ts` + its test · `apps/bazaar/lib/products/**` | impl-build — concurrency-sensitive generators; a wrong counter means duplicate barcodes | ⬜ | |
| [08](./cards/08.md) | Unit runtime: org unit map, map-aware `toBaseQty`/`formatQty`/precision, second-unit factor | `apps/bazaar/lib/units/**` | impl-build — 46 call sites must keep working while the source of truth moves | ⬜ | |
| [09](./cards/09.md) | Tracking core: FEFO, expiry classification, batch numbering, opening batch | `apps/bazaar/lib/tracking/**` | impl-build — pure, heavily tested, consumed by all of W4 | ⬜ | |
| 10 | Categories API: tree, subtree move, `isActive`, delete/transfer (Q17), leaf-only, confirm counts (Q3) | `apps/bazaar/app/api/categories/**` | impl-feature — existing route shape, new operations | ⬜ | |
| 11 | Categories UI: tree screen, move, confirmation screen with counts, transfer-and-delete | `apps/bazaar/app/(protected)/categories/**` | impl-feature — extends a page that is already depth-agnostic | ⬜ | |
| 12 | Products API: new fields, manual code, leaf-only, type good/service, tax, مؤدیان id | `apps/bazaar/app/api/products/route.ts` · `apps/bazaar/app/api/products/[id]/route.ts` | impl-feature — conventional CRUD against a decided schema | ⬜ | |
| 13 | Products UI: the new fields grouped into the Metronic form; list badges (min stock, near expiry, unknown batch) | `apps/bazaar/app/(protected)/products/**` **except** `hypermarket-quick-add/**` and `components/product-image-field.tsx` | **impl-metronic** — «just add the fields» is a pile of small judgements about grouping, labels and which control fits (`PROMPTS.md` §2) | ⬜ | |
| 14 | Item image (Q14): `@atlas/s3` wiring, upload + serve route, form field | `apps/bazaar/app/api/products/[id]/image/**` · `apps/bazaar/app/api/files/[...path]/**` · `apps/bazaar/app/(protected)/products/components/product-image-field.tsx` · `apps/bazaar/package.json` · `packages/core/s3/src/index.ts` · `docker-compose.dev.yml` (bazaar block only) | impl-build — the only card with no source in this app; adds a workspace dep, a bucket, a compose `depends_on` and five env keys | ⬜ | |
| 15 | Units & brands base data: locked system units, free additions, full brand (code, active, logo, note) | `apps/bazaar/app/api/units/**` · `apps/bazaar/app/api/brands/**` · `apps/bazaar/app/(protected)/units/**` · `apps/bazaar/app/(protected)/brands/**` | impl-feature — two conventional CRUD surfaces · **BLOCKED-ON Q38** | ⬜ | |
| 16 | Campaign subtree scope (Q16) + report roll-up by `path` | `apps/bazaar/lib/pricing/active-campaigns.server.ts` · `…/campaign-price.ts` · `apps/bazaar/app/api/price-campaigns/**` · `apps/bazaar/app/(protected)/price-campaigns/**` · `apps/bazaar/lib/reports/**` · `apps/bazaar/app/(protected)/reports/components/category-breakdown-table.tsx` | impl-feature — a scope change inside a tested engine | ⬜ | |
| 17 | Settings: quick-add group picker (Q18), tracing switch, serial-mandatory (Q30), near-expiry days (Q31-ج) | `apps/bazaar/app/api/settings/route.ts` · `apps/bazaar/app/(protected)/settings/**` · `apps/bazaar/lib/store-settings.ts` · `apps/bazaar/app/api/products/hypermarket-quick-add/**` · `apps/bazaar/app/(protected)/products/hypermarket-quick-add/**` | impl-feature — settings panel, established pattern | ⬜ | |
| 18 | Batch dimension on the stock ledger + `stockQty` rebuild + concurrency | `apps/bazaar/lib/inventory/apply-stock-move.ts` · `…/apply-stock-move.concurrency.test.ts` · `…/rebuild-stock-qty.ts` · `apps/bazaar/app/api/inventory/moves/**` | impl-build — the single ledger all valuation reads; needs `stockQty`'s atomicity guarantee | ⬜ | |
| 19 | Purchase: batches on confirm, factor override temporary/permanent (Q27), past-expiry warning (Q31-ب) | `apps/bazaar/app/api/purchase-invoices/**` · `apps/bazaar/app/(protected)/purchases/**` | impl-build — the override has a permanent-vs-temporary branch and a stored-on-the-line invariant | ⬜ | |
| 20 | Till: FEFO + one-click change (Q29), serial scan, near-expiry warn, expired block + admin override (Q31), unknown-serial row (Q30-ب) | `apps/bazaar/app/api/pos/**` · `apps/bazaar/app/api/invoices/**` · `apps/bazaar/app/(protected)/pos/**` | impl-build — the hot path; scan speed plus a warn/block matrix · **BLOCKED-ON Q36** | ⬜ | |
| 21 | Returns to the original line's batch (Q32) | `apps/bazaar/app/api/returns/**` · `apps/bazaar/app/(protected)/returns/**` | impl-feature — follows the batch reference the invoice line already stores | ⬜ | |
| 22 | Count & discrepancy per batch (Q32) | `apps/bazaar/app/api/inventory/count/**` · `apps/bazaar/app/api/inventory/discrepancies/**` · `apps/bazaar/lib/inventory/resolve-*.ts` · `…/count-discrepancy.ts` · `apps/bazaar/app/(protected)/inventory/**` | impl-build — 8 resolution kinds, each with its own test, all now naming a batch | ⬜ | |
| 23 | Production in/out + wastage batches (Q32): output batch number, expiry from `shelfLifeDays` | `apps/bazaar/app/api/production-orders/**` · `apps/bazaar/lib/production/**` · `apps/bazaar/app/(protected)/production/**` | impl-feature — an existing confirmed flow gains the batch argument | ⬜ | |
| 24 | Batch screens: per-item batch list, near-expiry list, unknown-batch split (Q34) | `apps/bazaar/app/api/batches/**` · `apps/bazaar/app/(protected)/batches/**` | impl-metronic — three new screens from theme parts, each a judgement about what is real data · **BLOCKED-ON Q37** | ⬜ | |
| 25 | One integrated browser pass: tree → item → purchase → sale → return → count, on `:4109` | `docs/bazaar/tasks/phase-27/verify-results/**` · `docs/bazaar/ROADMAP.md` | impl-tester — the pack's only browser test | ⬜ | |

**Cards 01–09 have bodies in `cards/`. Cards 10–25 are decided (title, paths, agent); their bodies are the next architect run's work** — the budget is ~8 bodies per run (`EXC-M4`: a whole pack in one run reaches 1.1M tokens). That run reads this table plus `SURVEY.md` §2/§3 and writes `cards/10.md`–`17.md`; the one after it writes `18`–`25`. Nothing in this table changes when it does.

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

## Open questions — [`QUESTIONS-3.fa.md`](./QUESTIONS-3.fa.md)

Four behaviour choices the Q1–Q35 answers do not settle. **None blocks W1 or W2** — every wave-۱ and wave-۲ card can be dispatched today. A blocked card must not be dispatched until the answer lands in `features/base-data.md`.

| Q | What is unsettled | Blocks |
|---|---|---|
| Q36 | The «سریال نامعلوم» row of **Q30-ب**: which screen completes it, who may, and the invoice/report state until then | 20 |
| Q37 | What happens to existing batches when a store switches `featureTracing` **off** again (**Q35** defines only switching on) | 24 |
| Q38 | The ۹ locked system units (**Q23**): may a store rename one, and may it deactivate one it does not use? | 15 |
| Q39 | A free-text unit label that **names a real unit** («کیلوگرم»): card 03 leaves those rows at `unitId = NULL` (today's behaviour exactly) and reports the count; this decides what happens next | a later data card only |
