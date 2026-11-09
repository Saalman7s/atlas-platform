# Phase 27 «اطلاعات پایه» — Survey of the current item/category surface

> Pass 1 of BZR-M30. **Survey and questions only — no cards, no code.**
> Spec: `docs/bazaar/features/base-data.md` · Research: `research/item-master-dasht-sepidar.md`
> (working copy read from `/home/tech01/.claude/jobs/1b2f4a8a/tmp/item-master-dasht-sepidar.md`).
> Canonical schema: `packages/core/database/prisma/bazaar/schema.prisma` (2498 lines, 50 migrations).
> All `schema.prisma:N` references below are to that file. Date: ۱۴۰۵/۰۸/۱۸ (2026-11-09).

---

## 1. Database layer — what exists today

### 1.1 `Category` (schema.prisma:376–419)

**Yes, it is hierarchical today — adjacency list, and depth is already unlimited at the DB level.**

| Field | line | Notes |
|---|---|---|
| `id` uuid PK | 377 | |
| `organizationId` | 378 | FK → `Organization`; every uniqueness rule is scoped by it |
| `name`, `slug` | 379–380 | `@@unique([organizationId, slug])` (413) |
| `parentId String?` | 381 | self-relation `CategoryToParent` (408–409); `@@index([parentId])` (417) |
| `skuPrefix String` | 384 | Persian SKU prefix per category, human-chosen. `@@unique([organizationId, skuPrefix])` (414) |
| `numericCode Int` | 386 | **0–99 only** (enforced in Zod and in `buildLocalBarcode`), `@@unique([organizationId, numericCode])` (415) |
| `localBarcodeSeq Int` | 389 | 9-digit counter per category, bumped by atomic `UPDATE … + 1` |
| `discountPercent Int @default(0)` | 392 | store discount, per category |
| `pricingMarkupPercent Int?` | 396 | nullable = «inherit from organization» |
| `pricingThreshold Decimal?(20,0)` | 397 | same |
| `pricingStepBelow Decimal?(20,0)` | 398 | same |
| `pricingStepAtOrAbove Decimal?(20,0)` | 399 | same |
| `isProducible Boolean @default(true)` | 403 | gates the "product composition" picker |

No `depth`, no `path`, no closure table, no sort order, no `isActive`, no `code` (only
`skuPrefix` + `numericCode`), no description, no icon/image, no account link.

**Depth is unlimited in the schema but not in behaviour.** Two hard constraints make the
current tree effectively a flat list of ≤100 nodes:

1. `numericCode` is 0–99 and unique **per organization**, not per parent
   (`apps/bazaar/lib/barcode/ean13.ts:29-34`, local EAN-13 format `2 │ CC │ SSSSSSSSS │ D`).
   So an organization can never have more than 100 categories, at any depth.
2. `skuPrefix` is unique per organization and **every** product's SKU is generated from
   its own category's prefix (`apps/bazaar/lib/generate-sku.ts:33-47`) — so every category
   that can hold products must carry its own prefix; nothing is inherited.

**Inheritance today is one level deep, not a chain.** `lib/pricing/resolve-pricing.server.ts`
reads exactly two rows — the organization and the product's **own** category — and merges
with `??`. A sub-category with `pricingMarkupPercent = null` inherits from the
**organization**, *not* from its parent category. Same for `discountPercent`, which is
`@default(0)` and therefore cannot even express «inherit» (0 is a real value). This is the
single most important gap for an unlimited-depth tree.

**Cycle protection** is app-level only: a `while` loop walking `parentId` upward, one query
per hop, in `app/api/categories/[id]/route.ts:36-52`. No DB constraint.

**Delete** is blocked (409) if the category has any product or any child —
`app/api/categories/[id]/route.ts:111-133`. No subtree delete, no move-children-up.

### 1.2 `Product` (schema.prisma:465–548)

| Field | line | Notes |
|---|---|---|
| `id` uuid, `organizationId` | 466–468 | |
| `name`, `nameNormalized` | 469–470 | `@@unique([organizationId, nameNormalized])` (540) |
| `sku String` | 471 | `@@unique([organizationId, sku])` (541); derived from `Category.skuPrefix` + `skuSeq` |
| `skuSeq Int` | 512 | numeric counter per `(organizationId, categoryId)` |
| `price Decimal?(20,0)` | 472 | Rial, sell price — **one price, no price list, no validity dates** |
| `purchasePrice Decimal?(20,0)` | 473 | last raw purchase price |
| `currentUnitCost Decimal?(20,0)` | 485 | last known landed/produced unit cost (deliberately approximate) |
| `unit String?` | 486 | **free-text label** («عدد»/«جلد»/«بسته») |
| `unitCode String?` | 492 | code into the **in-code** catalog `lib/units/catalog.ts`, not a table; `null` on all existing rows |
| `noBarcode Boolean` | 493 | opt out of the barcode queue |
| `discountPercent Int?` | 496 | `null` = inherit from own category |
| `categoryName String?`, `brandName String?` | 497–498 | legacy phase-0 free text, kept as backfill source |
| `categoryId String` (**required**) | 501–502 | FK → `Category`; `@@index([categoryId])` (543) |
| `brandId String?` | 503–504 | FK → `Brand` |
| `supplierId String?` | 508–509 | FK → `Supplier`, optional since BZR-M27 card 24 |
| `trackInventory Boolean`, `stockQty Int?` | 513–514 | **a single scalar quantity — there is no warehouse dimension** |
| `isAvailable`, `isActive` | 515–516 | two independent booleans |

Reverse relations (519–537): `ProductBarcode`, `InvoiceItem`, `ImportBatchItem`,
`ProductSupplierCode`, `SalesReturnItem`, `StockMove`, `PurchaseInvoiceItem`,
`InventoryValuationLine`, `RecipeInput`, `Recipe` (output), `ProductionInput`,
`ProductionOrder` (output), `InventoryDiscrepancy` — 13 dependent models.

**Absent from `Product` entirely:** item type (good/service/asset), secondary unit +
conversion ratio, weight, volume, `taxRate`, `dutyRate`, `isTaxExempt`, Moadian
(مؤدیان) item id, image/thumbnail, serial/batch/expiry tracking, min/max/reorder level,
free-form properties, any account link, any `code` separate from the generated `sku`.

### 1.3 Brand, Supplier, barcodes, units

- `Brand` (421–441): `organizationId`, `name`, `slug` only. No code, no `isActive`, no logo.
- `Supplier` (550–582): a real base-data entity with `isActive`, bank account, contact.
  Already linked to accounting via `SubsidiaryAccount.supplierId` (2189–2190) — the **only**
  base-data→accounting link that exists anywhere in bazaar.
- `ProductSupplierCode` (584–597): vendor's own accounting code, unique per
  `(organizationId, supplierId, code)` — deliberately not a column on `Product`.
- `ProductBarcode` (599–612): **multi-barcode already**, with `kind` (`UNIT`/`PACK`/`LOCAL`,
  enum at 30–34), `packQty`, `label`, unique per `(organizationId, barcode)`. This is
  *richer* than Sepidar's single `Item.Barcode` column.
- Units: no table. `lib/units/catalog.ts` is an in-code catalog of 9 units in 3 dimensions
  (WEIGHT/VOLUME/COUNT) with integer base factors; `docs/bazaar/features/real-units.md`
  §1 states the "no unit table" decision explicitly and §3 records that all 210 existing
  products stayed `unitCode = NULL`.
- `PriceCampaign` (444–463): time-bounded percent discount scoped by a **flat
  `categoryIds String[]`** (455) — no subtree semantics.

### 1.4 Accounting (phase 24) — is anything linked to Product or Category?

**No. Nothing links `Product` or `Category` to any account today.**

- `Account` (2113–2149): 4 fixed named levels (`AccountLevel` enum 2026–2031:
  `GROUP`/`KOL`/`MOIN`/`TAFSILI`), `code`, `nature`, `parentId` self-relation, `systemKey`
  (stable key: `SALES_REVENUE`, `COGS`, `INVENTORY`, `VAT_PAYABLE`, …). Its only reverse
  relations are `AccountSubsidiaryBinding` and `JournalLine` (2140–2141).
- `SubsidiaryType` / `SubsidiaryAccount` (2151–2198): floating تفصیلی. `SubsidiaryAccount`
  has `supplierId String?` (2189) and a comment that `customerId` is deliberately absent
  until phase 8. **There is no `productId` and no `categoryId`.**
- `AccountSubsidiaryBinding` (2200–2223): "this معین accepts تفصیلی of this dimension".
- `CostCenter` (2225–2247): tree via `parentId`, shared across book sets.
- `JournalLine` → `accountId` + `costCenterId`; `JournalLineSubsidiary` carries the
  تفصیلی values. **No product or category dimension on a journal line.**
- `PostingRule` (step 4 of phase 24) **does not exist yet** — only referenced in comments
  (`app/api/accounts/[id]/route.ts:151`). So there is today no code that would consume an
  item→account link even if we added one.

**Precedents for "group holds the defaults" that already work in this repo:**
`AssetGroup` (1876–1894) holds `defaultMethod` / `defaultUsefulLifeYears` /
`defaultAnnualRatePercent` / `taxRateId` and `FixedAsset` inherits them; `ExpenseCategory`
(1210–1245) has a `parentId` tree explicitly modelled on `Category.parentId` (comment at
1215) and derives `kind` from `stage` with a DB CHECK constraint. Neither has an `accountId`.

This matches the Sepidar finding in the research (§2.2, §5): `INV.Item` has **no** account
column; the link sits on `INV.Stock` (warehouse → COGS/inventory معین) and `SLS.SaleType`
(→ sales معین). Bazaar has **neither** a `Warehouse` nor a `SaleType` model, so copying
Sepidar literally is not possible without inventing both.

---

## 2. Core layer (`lib/` and `app/api/`)

119 route files total; **37** read or write products/categories. 40 files call
`db.product.*` (85 call sites), 21 call `db.category.*`. The money boundary in
`lib/db.ts` has a Prisma result extension for both `organization` and `category`
pricing columns — any renamed pricing column must be changed there too.

**Owned routes (the ones phase 27 rewrites):**
`app/api/products/route.ts` (148 ln) · `app/api/products/[id]/route.ts` (123 ln) ·
`products/[id]/no-barcode` · `products/labels` · `products/composition` ·
`products/cost-search` · `products/hypermarket-quick-add` (+ `/lookup`) ·
`app/api/categories/route.ts` (101 ln) · `app/api/categories/[id]/route.ts` ·
`app/api/brands/[id]/route.ts`.

**Routes that merely consume them** (must keep working): `pos/product-search`,
`pos/product-price`, `invoices/route.ts`, `invoices/autosave`, `barcode-assign/{,local,queue}`,
`inventory/count`, `inventory/moves`, `import/pdf/parse`, `price-campaigns/{,[id]}`,
`purchase-invoices/{,[id]}`, `recipes/{,[id]}`, `production-orders/{,[id],[id]/confirm}`,
`settings/route.ts` (default category/supplier), `suppliers/route.ts`.

**Features that depend on `Category` semantics — each one is a place the tree can break:**

| Feature | File | Dependency on Category |
|---|---|---|
| SKU generation | `lib/generate-sku.ts` | `Category.skuPrefix` + per-(org,category) `MAX(skuSeq)` under `pg_advisory_xact_lock` |
| Local EAN-13 barcode | `lib/barcode/ean13.ts` | `Category.numericCode` (0–99) + `localBarcodeSeq` |
| Sell-price rule | `lib/pricing/pricing-settings.ts`, `resolve-pricing.server.ts`, `compute-sell-price.ts` | org ⊕ **own category only**, merged with `??` |
| Item discount | `lib/pricing/compute-sponsor-split.ts` (`resolveItemDiscountPercent`), `resolve-effective-discount.ts` | product `??` category; priority campaign > product > category |
| Price campaigns | `lib/pricing/active-campaigns.server.ts`, `campaign-price.ts` | `PriceCampaign.categoryIds` **flat array membership** — a campaign on a parent does *not* reach children |
| POS | `app/api/pos/product-search`, `pos/product-price` | category discount + pricing in the cart path |
| Import (PDF/batch) | `lib/import/match-product.ts`, `lib/pdf-invoice/parse-invoice.ts`, `ImportBatch.categoryId` (617) | one category chosen per batch, applied to every row |
| Hypermarket quick-add | `app/api/products/hypermarket-quick-add/route.ts:46` | **hardcoded `slug: 'hypermarket'` lookup** — a slug change breaks it |
| kalapix lookup | `lib/kalapix-lookup.ts` | barcode → name/brand/description only; **no category coupling** |
| Reports | `app/(protected)/reports/components/category-breakdown-table.tsx`, `lib/reports/compute-gross-profit.ts` | groups by the product's own category — no roll-up to ancestors |
| Composition / production | `lib/production/*`, `Category.isProducible` | the composition picker filters by the flag |
| Valuation / periods | `lib/inventory/valuation.ts`, `lib/periods/*` | per-product, category only for display |

---

## 3. UI layer (`app/(protected)/`)

65 pages total. Product/category surface:

- `products/` — 11 files: `page.tsx`, `types.ts`, `components/product-form-sheet.tsx`,
  `components/product-list.tsx`, `hooks/use-products.ts`, `hooks/use-debounced-search.ts`,
  `lib/validation.ts`, `lib/format.ts`.
- `products/hypermarket-quick-add/` — 4 files (`page.tsx`, `components/quick-add-panel.tsx`,
  `hooks/use-hypermarket-quick-add.ts`, `types.ts`).
- `categories/` — 8 files: `page.tsx`, `types.ts`, `components/category-form-sheet.tsx`,
  `components/category-list.tsx`, `hooks/use-categories.ts`, `lib/tree.ts`, `lib/validation.ts`.
  `lib/tree.ts` already flattens to `{…row, depth}` with cycle protection and orphan
  fallback, and `getDescendantIds` already excludes a subtree from the parent picker —
  so the UI is **already depth-agnostic**; the list is rendered with visual indentation.
  The category list is deliberately **not paginated** (`app/api/categories/route.ts:17`).
- Adjacent pages that render category/product: `inventory/[productId]/`,
  `product-composition/`, `production/*`, `reports/components/{category-breakdown-table,
  top-products-table}.tsx`, `settings/components/default-product-card.tsx`.
- Shared components: `components/product-search-combobox.tsx`, `components/barcode-scan-dialog.tsx`,
  `components/quantity-input.tsx` (unit-aware).

Metronic rules for all of this: `docs/core/agents-md/ETEBAR_CONVENTIONS.md` +
`docs/core/AGENT_TEMPLATE.md`.

---

## 4. Blast radius

| Metric | Count |
|---|---|
| `.ts`/`.tsx` files in `apps/bazaar` referencing `categoryId` | **52** |
| … referencing `productId` | **82** |
| Files using `db.product.*` / `db.category.*` | 40 / 21 |
| API route files touching products or categories | 37 of 119 |
| Prisma models with a FK to `Product` | 13 |
| Prisma models with a FK to `Category` | 3 (`Product`, `ImportBatch`, `Organization.defaultCategoryId`) |
| Migrations in `prisma/bazaar/migrations` | 50 |

**Multi-tenant rules that apply to every new table and column**

1. Every new model carries `organizationId` + `@relation` to `Organization` and
   `@@index([organizationId])` — no exceptions in this schema.
2. Every uniqueness rule is **scoped by `organizationId`**, never global
   (`@@unique([organizationId, …])`). A global unique on an item code would collide
   across tenants on the second install.
3. Every read goes through `requireSession()` → `requireOrgId(user)` →
   `where: { organizationId }`, and writes through `requireAdmin(user)` for base data
   (`lib/api-helpers.ts`). Nested lookups re-filter by `organizationId` even when the
   parent id is already scoped (see `categories/[id]/route.ts`).
4. Accounting base data is **shared across book sets** but scoped per organization —
   `Account` and `CostCenter` deliberately have no `bookSetId` (comments at 2104, 2222).
   Item base data must follow the same rule.
5. Money is `Decimal(20,0)` Rial in the DB and crosses the API boundary as `number`
   via the `lib/db.ts` result extension. Rial↔Toman is **display only**
   (`Organization.displayTomanInsteadOfRial`, 2 columns at the end of `Organization`).
6. Optional modules are gated by an `Organization.featureX Boolean` flag on the menu item
   (`featureSponsor`, `featureExhibition`, `featureCapital`, `featureAccounting`,
   `featureFixedAssets`) — the established pattern for anything a store may not want.
7. Three live installs exist (تعاونی، لوازم‌التحریر نمونه، آوین) with ~210 products;
   **no migration may change their observed behaviour** — the standing rule in this repo
   (see `real-units.md` §3 and the `Account.nature` default comment at 2122).

---

## 5. Gap table — Sepidar superset (research §6) vs bazaar today

Legend: ✅ exists · 🟡 partly · ❌ missing

| Superset field / table (research §6) | bazaar | Where / why |
|---|---|---|
| `item_id` PK | ✅ | `Product.id` uuid (466) |
| `tenant_id` | ✅ | `Product.organizationId` (467) — bazaar-specific, absent in Sepidar |
| `code` (item code) | 🟡 | only the generated `Product.sku` (471). No separate human/accounting item code, no manual-entry mode |
| `barcode` | ✅ (richer) | `ProductBarcode` table with `kind`/`packQty`/`label` (599–612), beats Sepidar's single column + `INV.CompoundBarcode` |
| `title` | ✅ | `name` + `nameNormalized` (469–470) |
| `is_active` | ✅ | `isActive` (516) |
| `is_sellable` | 🟡 | `isAvailable` (515) is close but its meaning is "in stock / offered", not "sellable item type" |
| `type` (کالا/خدمت/دارایی) | ❌ | no item type at all; services cannot be modelled |
| `unit_id` → unit table | 🟡 | `unit` free text (486) + `unitCode` into an **in-code** catalog (492). No `Unit` table |
| `secondary_unit_id` | ❌ | — |
| `units_ratio` | 🟡 | only `ProductBarcode.packQty` for a pack barcode (608); no item-level secondary-unit ratio |
| `weight` | ❌ | — |
| `volume` | ❌ | — |
| `tax_rate` | ❌ | nothing; `VAT_PAYABLE` account exists in the default chart but no rate anywhere |
| `duty_rate` (عوارض) | ❌ | — |
| `is_tax_exempt` | ❌ | — |
| `category_id` (= `SaleGroupRef`) | ✅ | `Product.categoryId` required (501) |
| `moadian_item_id` (شناسهٔ کالای مؤدیان) | ❌ | — |
| `item_category` (group tree) | 🟡 | `Category` with `parentId` — but capped at 100 nodes by `numericCode`, one-level inheritance, no `path`/`depth`, no `isActive`, no `code` |
| `unit` table | ❌ | deliberate (`real-units.md` §1) |
| `item_property` / `item_property_value` | ❌ | no free-form item attributes |
| `item_stock (item, warehouse, qty)` | ❌ | `Product.stockQty` is a single scalar (514); `StockMove` (1034–1060) is the ledger but has **no warehouse column**. **There is no `Warehouse`/`Stock` model in bazaar at all** |
| `item_price (item, sale_type, price, valid_from/to)` | ❌ | one `Product.price` (472). `PriceCampaign` (444) is a time-bounded *percent* on a flat category list, not a price list |
| `item_discount` | 🟡 | `Product.discountPercent` (496) + `Category.discountPercent` (392) + `PriceCampaign`; no validity window on the first two, no quantity breaks |
| `warehouse.cogs_account_id` / `.inventory_account_id` | ❌ | no `Warehouse` model → nowhere to put it |
| `sale_type.sales_account_id` | ❌ | no `SaleType` model |
| `INV.Tracing` (serial / batch / expiry) | ❌ | — |
| `INV.ItemImage` / `Thumbnail` | ❌ | `Product` has no image column |
| supplier link | ✅ (richer) | `Product.supplierId` (508) + `ProductSupplierCode` (584) |
| brand | ✅ | `Brand` (421) + legacy `brandName` text (498) |
| `BrokerSellable` (visitor-sellable) | ❌ | no visitor/broker concept |
| separate گروه خرید / گروه فروش (appendix پ.۲) | ❌ | one `categoryId` serves both roles → Q19 |
| group-level discount object (`SLS.DiscountItemGroup`) | 🟡 | `Category.discountPercent` is a bare percent with no validity window, no quantity break, no customer-group dimension |
| price by sale-group × customer-group («اعلامیهٔ قیمت») | ❌ | no customer entity yet (phase 8) and no price list → Q16 |
| configurable item-code format (appendix پ.۲) | ❌ | SKU and local barcode formats are hardcoded → Q20 |
| `min/max/reorder level` | ❌ | not in the Sepidar superset either, but asked for by every retail install |

### 5.1 What the research appendix (پیوست: گروه کالا و سلسله‌مراتب) adds

Re-read at the end of this pass. Five findings change or sharpen the design:

1. **Sepidar has two independent group dimensions, not one.** «گروه خرید» is used in
   inventory reports and may be the basis of item coding; «گروه فروش» is used in sales
   reports — and `Item.SaleGroupRef` is confirmed to be only the *sale* group (appendix
   پ.۱, پ.۲). bazaar has exactly one `categoryId` serving both. → **Q19**.
2. **Auto-coding from the group code is a configurable feature**, not a fixed format:
   group-code length, how many of the group's digits are copied into the item code,
   the variable part's length, and the counter's starting value; since v5.1.4 the counter
   can restart per sub-group (appendix پ.۲). bazaar hardcodes `«prefix»-NNNNN` and
   `2│CC│9 digits│D`. → **Q20**, and it reinforces Q6.
3. **Group-level discount is a real schema object in Sepidar** (`SLS.DiscountItemGroup`,
   `SLS.DiscountItemGroupItem` — names confirmed), which supports Q2/Q16: a discount
   attached to a group is the normal shape, not an improvisation.
4. **Price by sale-group × customer-group** exists in Sepidar as «اعلامیهٔ قیمت» —
   relevant to Q16 option (c). Whether a parent group's price reaches its children was
   **not** confirmed by any source, so it stays our decision.
5. **Confirmed absent in Sepidar:** any account link at the group level, and any explicit
   rule about whether an item may sit on a non-leaf group. Both therefore remain genuine
   business decisions for bazaar (Q1, Q4) rather than something to copy. Also unconfirmed:
   the exact FK column name on `INV.Item`, and the columns of `INV.ItemCategory`/`INV.Group`
   — so the superset below is the only usable mapping target, not a column-for-column port.

**bazaar has that Sepidar does not** (must survive the rewrite): `nameNormalized` (Persian
matching key), per-category `skuPrefix`/`skuSeq`, `localBarcodeSeq` local EAN-13,
`currentUnitCost` (approximate landed cost), `isProducible`, `trackInventory`, `noBarcode`,
`categoryName`/`brandName` legacy text, `Recipe`/`ProductionOrder` links, `InventoryDiscrepancy`.

---

## 6. Architecture options for an unlimited-depth category tree

Constraint: Postgres 16 + Prisma 7 with `PrismaPg` adapter. `ltree` is out — it needs
`CREATE EXTENSION` (superuser; and we have no root on the DB container per CLAUDE.md) and
Prisma has no `ltree` scalar, so it would be `Unsupported("ltree")` and **every** filter
would become raw SQL. Rejected.

| Option | Ancestors (for inheritance) | Descendants (reports, campaign scope, "include sub-groups" filter) | Move a subtree | Prisma-expressible? |
|---|---|---|---|---|
| **A. Adjacency list + recursive CTE** (keep `parentId` only) | recursive CTE, raw SQL | recursive CTE, raw SQL | **one** `UPDATE parentId` — O(1) | ❌ every traversal is `$queryRaw` |
| **B. Materialized path** (`parentId` + `path`, `depth`) | parse `path` → one `findMany({ id: { in } })` | `path: { startsWith: … }` — **native Prisma** | one bulk `UPDATE … replace(path, old, new) WHERE path LIKE old‖'%'` | ✅ except the move |
| **C. Closure table** (`CategoryClosure(ancestorId, descendantId, depth)`) | plain join | plain join | delete+insert O(subtree × depth) | ✅ but a third write path |

### Recommendation — **B: keep the adjacency list authoritative, add a materialized `path` + `depth` maintained in the same transaction**

`Category` gains `path String` and `depth Int`, with `@@index([organizationId, path])`
(`text_pattern_ops` for `LIKE`-prefix) and a `/`-delimited chain of **`id`s** (not slugs —
renaming a category must never rewrite paths), e.g. `/uuidA/uuidB/uuidC/`.

Why this one:

1. **It is additive.** `parentId` stays the source of truth, so the 52 files that reference
   `categoryId`, `app/(protected)/categories/lib/tree.ts` (which already computes depth
   client-side) and `getDescendantIds` keep working unchanged. Option C would be additive
   too; option A would force raw SQL into ~30 call sites.
2. **Inheritance down the tree becomes one round trip and one pure function.** Today
   `resolve-pricing.server.ts` reads `[organization, ownCategory]` and merges with `??`.
   With a path it reads `[organization, …ancestorChain]` — `findMany({ where: { id: { in:
   path.split('/') } } })` — and the merge becomes a fold over the chain in exactly the
   same shape as `resolveSellPricingSettings` today, still pure and still unit-testable.
   A recursive CTE (option A) cannot be composed into the existing `Promise.all` without
   raw SQL in the hot POS path.
3. **Descendant queries stay in the query builder.** "All products under group X" becomes
   `where: { category: { path: { startsWith: xPath } } }` — needed by reports roll-up,
   `PriceCampaign` subtree scope, and the product-list filter. That is the single most
   frequent new query and it must not be raw.
4. **Moving a subtree is one statement, not a rebuild.** `UPDATE "Category" SET "path" =
   :newPrefix || substring("path" from length(:oldPrefix)+1), "depth" = "depth" + :delta
   WHERE "organizationId" = :org AND "path" LIKE :oldPrefix || '%'` — executed with
   `$executeRaw` inside the same `$transaction` as the `parentId` update. This is the
   **only** raw SQL the design needs. Option C needs a delete of every
   (ancestor, descendant) pair crossing the cut plus a cross-join insert — more rows, more
   ways to drift.
5. **Cycle protection gets cheaper and stronger.** The current `while` loop of N queries
   (`categories/[id]/route.ts:36-52`) collapses to one check: reject if
   `newParent.path.startsWith(node.path)`. O(1), no loop, no N+1.
6. **Closure table rejected** because its only real advantage — zero raw SQL — is lost at
   the move anyway, and it adds N×depth rows and a third invariant to keep consistent with
   `parentId` and `path`. For a tree of ≤ a few hundred nodes per tenant that trade is not
   worth it.

**Items on non-leaf nodes:** the design should *allow* it (make it a business decision —
Q1) because the two generators are what actually force a choice, not the tree: a product
needs a `skuPrefix` and a `numericCode` from **some** node. Recommendation: resolve both by
walking up the path to the **nearest ancestor that defines one**, exactly like the pricing
fold — then an intermediate node needs no prefix of its own, and the 0–99 `numericCode`
cap applies only to "coding nodes" rather than to every node in the tree (see Q6).

**Settings that inherit down the tree** must change from `@default(0)` to nullable so that
«undefined» is distinguishable from «deliberately zero» — `Category.discountPercent` (392)
is the one offender today; the four pricing columns already got this right (comment at
393–395). The fold order becomes: product override → nearest ancestor that defines it →
organization default.

**Migration note:** `path`/`depth` must be backfilled in the migration with a recursive CTE
over the existing rows (all current trees are shallow), then made `NOT NULL`. Per repo rule
7 in §4, the backfill must not change any observed price or discount: the fold must be
written so that a single-level tree yields byte-identical results to today — that is the
acceptance test for the migration card.

---

## 7. Open questions for the product owner — پرسش‌های باز

Business/behaviour only. Each has options and a recommendation. The Persian version of this
section is `docs/bazaar/tasks/phase-27/QUESTIONS.fa.md`.

**Q1 — Can an item sit on a non-leaf group, or only on a leaf?**
(a) only leaves — the classic accounting-software rule, keeps reports unambiguous;
(b) any level — an intermediate group may hold items directly;
(c) any level, but the UI warns when a group that already holds items gains a child.
**Recommendation: (b).** Forcing leaves means every existing category that gains a child
has to have its products moved first — a data migration on live installs for no functional
gain. Reports roll up by `path` prefix either way, so there is no ambiguity.

**Q2 — What inherits down the tree, and with what override rule?**
Candidates: the sell-price rule (markup, threshold, rounding steps), the store discount
percent, tax rate / exempt flag, the account link, the SKU prefix, the numeric barcode code,
`isProducible`.
(a) all of them, with «nearest ancestor that defines a value wins, product overrides
everything»; (b) only pricing and discount (today's two), the rest set per item;
(c) all of them, but inherited values are **copied down at creation time** (snapshot) rather
than resolved live.
**Recommendation: (a).** It is one rule for every setting, and it is already the shape of
`resolveSellPricingSettings`. (c) is how spreadsheets behave and it means changing a parent
fixes nothing retroactively. Note that (a) requires `Category.discountPercent` to become
nullable — today `0` and «not set» are the same value.

**Q3 — Does a setting changed on a parent apply to items already sold / already priced?**
(a) live resolution: changing a parent immediately changes every descendant's effective
setting from that moment on, past invoices untouched (they already snapshot
`discountAmount`/`discountLabel`);
(b) live resolution plus a confirmation screen listing how many groups and items are
affected; (c) changes apply only to groups/items created afterwards.
**Recommendation: (b).** The invoice snapshot rule already protects history, and a count
before applying is what prevents a mis-click at the root of a 100-item tree.

**Q4 — Where does the accounting link sit?**
(a) **Sepidar's model:** no link on the item; sales معین comes from a new «نوع فروش»
entity and COGS/inventory معین from a new «انبار» entity — bazaar has neither today, so
both must be created;
(b) on the **group**, inherited down the tree (sales account, COGS account, inventory
account, VAT account per group), item may override — no new entities;
(c) on the **item**, per item.
**Recommendation: (b).** It is the smallest step that actually produces correct journal
entries for the mixed-category installs we have, it reuses the inheritance fold from Q2,
and it matches the two precedents already in this repo (`AssetGroup` holds the depreciation
defaults; `ExpenseCategory` carries the `stage` that decides the cost treatment). (a) is
faithful to Sepidar but costs two new base-data modules (warehouse + sale type) before the
first journal entry; it should be a later phase if multi-warehouse is ever wanted. (c) is
unmaintainable at 210 items.

**Q5 — Multiple warehouses: now or later?**
(a) later — keep one implicit warehouse, `Product.stockQty` stays a scalar;
(b) now — add `Warehouse`, move quantity to `ItemStock(productId, warehouseId, qty)`, add
`warehouseId` to `StockMove`, inventory count, valuation and every POS deduction.
**Recommendation: (a), explicitly out of scope for phase 27.** (b) touches every one of the
13 models that reference `Product` plus valuation and period closing; it is its own phase.
But it changes the answer to Q4 — if warehouses are coming, the account link may be better
placed there. Please answer Q4 and Q5 together.

**Q6 — Item coding: manual or derived from the group code?**
Today the SKU is `«prefix»-NNNNN` from the item's own group, and the local barcode is
`2│CC│9 digits│D` where `CC` is a **0–99** code unique per organization — which caps an
organization at 100 groups and therefore blocks a deep tree.
(a) keep generated-from-group, and resolve the prefix/`CC` from the **nearest ancestor that
defines one** (so intermediate groups need no code, and the 100 limit applies only to
"coding groups");
(b) make the item code **manually enterable** with the generated value as a default;
(c) a flat per-organization item counter, group plays no part in the code.
**Recommendation: (a) + (b) together** — inherit the prefix so the tree can be deep, and
allow manual entry so an item imported from another system can keep its existing code.
Keep both unique per organization. Note (c) would change every existing SKU; rejected.

**Q7 — What happens to the existing categories on migration?**
Three live installs, ~210 products, no category deeper than a couple of levels.
(a) keep every category exactly where it is, as a root or child of today's parent — just
add `path`/`depth`; no behaviour change, no re-grouping;
(b) same, plus introduce a new top-level grouping layer (e.g. «لوازم‌التحریر» / «مواد
غذایی») and move today's categories under it — a one-off data decision per install;
(c) start a fresh tree and re-assign all items.
**Recommendation: (a) for the migration, and let each install build its own deeper levels
afterwards in the UI.** Re-grouping is a business decision per store and must not ride
inside a schema migration. If you want (b), please give the top-level names per install and
it becomes a separate, reversible data card.

**Q8 — Do brand, supplier and unit become base-data entities of their own?**
Today: `Brand` is a thin table (name+slug), `Supplier` is already a full entity, units are
an **in-code** catalog with no table.
(a) promote brand (add code, `isActive`, logo, note) and leave units in code;
(b) promote brand **and** create a `Unit` table so a store can define «طاقه»/«جلد»/«بسته
۱۲تایی» itself, with a conversion ratio;
(c) leave both as they are, phase 27 touches only item and group.
**Recommendation: (a).** A real unit table was deliberately rejected in
`real-units.md` §1 (a unit is universal; a per-tenant table only brings seed and drift) and
nothing has changed that argument; non-catalog units already work as a free-text label. But
a secondary unit + ratio **on the item** (Sepidar's `SecondaryUnitID`/`UnitsRatio`) is a
separate question — see Q9.

**Q9 — Secondary unit and conversion ratio on the item: in scope?**
Sepidar has `UnitID` + `SecondaryUnitID` + `UnitsRatio` on the item. Bazaar covers the
common case with `ProductBarcode.packQty` (a pack barcode of 12).
(a) in scope — add `secondaryUnitCode` + `unitsRatio` to the item, so purchase in cartons
and sale in pieces is enterable directly;
(b) out of scope — `packQty` is enough;
(c) in scope but **display only** (purchase form shows cartons, stores pieces).
**Recommendation: (a).** This is the field the field-reports keep producing (buy by carton,
sell by piece), and `lib/units/convert-request-qty.ts` already has the conversion boundary;
`packQty` only works when a pack barcode physically exists.

**Q10 — Tax: which fields, and are they per item or per group?**
Nothing tax-related exists on the item today, while the default chart already has a
`VAT_PAYABLE` account.
(a) `taxRatePercent` + `isTaxExempt` on the **group**, inherited, item may override — plus
the Moadian item id on the item;
(b) on the item only; (c) a single organization-level VAT rate, no per-item field.
**Recommendation: (a).** Exemption in Iran is category-shaped (food vs stationery), the
inheritance fold from Q2 already handles override, and the مؤدیان id is intrinsically
per-item. Please also confirm whether phase 27 should store the **mandatory مؤدیان item
code (شناسهٔ کالای مؤدیان)** at all, or leave it until a مؤدیان phase.

**Q11 — Item type: goods / service / asset?**
Sepidar's `Item.Type` is 1=کالا, 2=خدمت, 3=دارایی.
(a) add a three-value type; a service skips stock tracking and the barcode queue entirely;
(b) add only کالا/خدمت (assets already live in the phase-21 `FixedAsset` module);
(c) no type field — everything is a good, as today.
**Recommendation: (b).** «دارایی» would duplicate the `FixedAsset` card that already
exists, but «خدمت» is needed the first time a store invoices «حمل» or «نصب» on a sales
invoice, and today that forces a fake product with a fake stock quantity.

**Q12 — Serial / batch / expiry tracking (Sepidar's `INV.Tracing`): in scope?**
(a) out of scope for phase 27 — only a `tracingMode` flag on the item
(`NONE`/`BATCH`/`SERIAL`/`EXPIRY`) so the schema is ready, with no enforcement anywhere;
(b) fully in scope — a tracing table plus a tracing reference on every stock move, invoice
line and purchase line; (c) nothing at all.
**Recommendation: (a).** Full tracing touches the same 13 models as multi-warehouse and is
a phase of its own; the flag costs one column now and prevents a second migration later.
Does any current install actually need expiry dates (food) today?

**Q13 — Free-form item properties (Sepidar `Property`/`PropertyValue`): in scope?**
(a) no — out of scope; (b) yes, a per-organization property definition + per-item values
(«رنگ»، «سایز»); (c) a single free-text note field on the item.
**Recommendation: (c) for phase 27, (b) as a later phase.** Real variant handling (colour ×
size) is a product-variant feature, not an attribute bag, and guessing it now will be wrong.

**Q14 — Item image?**
(a) one image per item (MinIO is already wired for this app per the compose closure);
(b) multiple images; (c) none.
**Recommendation: (a).** One image materially helps the POS operator find an item; galleries
belong to a storefront, which bazaar is not.

**Q15 — Minimum stock / reorder level?**
Not in the Sepidar superset but asked for by every retail install.
(a) `minStockQty` on the item, inherited default from the group, with a warning badge in
the product list; (b) nothing; (c) on the group only.
**Recommendation: (a).** It is one nullable column and it reuses the inheritance fold;
whether it drives an alert page is a later decision.

**Q16 — Price list with validity dates, or keep the single price?**
Today: one `Product.price`, plus `PriceCampaign` (percent, time-bounded, flat category list).
(a) keep one price and extend `PriceCampaign` so a campaign scoped to a group also covers
its descendants; (b) add a real price list (`item_price(item, price, validFrom, validTo)`)
and resolve the effective price by date; (c) (b) plus a sale-type / customer-group
dimension (wholesale / retail / co-op) — this is Sepidar's «اعلامیهٔ قیمت», which prices by
sale group × customer group (research appendix پ.۴), and it needs the customer entity that
phase 8 has not built yet.
**Recommendation: (a) for phase 27.** The campaign engine with its rounding and charm-pricing
is already approved and tested; the one real defect is that a campaign on a parent group
does not reach its children — that is a small fix inside this phase. (b)/(c) change the POS
price path and should not ride along with a schema rewrite.

**Q17 — Deleting or deactivating a group in a deep tree?**
Today deletion is blocked if the group has any product **or** any child.
(a) keep the block, and add «غیرفعال‌سازی» (an `isActive` flag on the group) as the real
operation — an inactive group hides from the pickers but keeps its history;
(b) allow deleting a subtree that is empty of products, moving nothing;
(c) allow a "move all items and children to group X, then delete" operation.
**Recommendation: (a) + (c).** `isActive` is how every other base-data model in bazaar
retires a row (`Supplier`, `Brand`-less, `Account`, `CostCenter`, `ExpenseCategory`), and
(c) is the operation an operator actually wants when reorganising. Pure deletion of a group
that ever held a sold item must stay impossible.

**Q18 — The hypermarket quick-add page is wired to a group whose slug is literally
`hypermarket` (`app/api/products/hypermarket-quick-add/route.ts:46`).**
With a real tree, where should quick-add put an item?
(a) keep a designated group per organization, chosen in settings instead of hardcoded;
(b) ask the operator for the group on the quick-add screen (one dropdown, remembered);
(c) leave the hardcoded slug.
**Recommendation: (a).** A hardcoded slug breaks the moment someone renames the group, and
`Organization.defaultCategoryId` already exists as exactly this pattern.

**Q19 — One group dimension, or a separate purchase group and sale group?**
Sepidar keeps them apart: «گروه خرید» drives inventory reports and item coding, «گروه فروش»
drives sales reports and price announcements (research appendix پ.۲). bazaar has one
`categoryId` doing both jobs today.
(a) one tree, as today — the same group answers "where is it in the warehouse" and "how does
it report in sales"; (b) two independent trees, two references on the item; (c) one tree
plus an optional second «گروه فروش» reference on the item, used only by sales reports and
campaigns, defaulting to the main group.
**Recommendation: (a).** Two trees doubles every screen, every picker and every inheritance
fold, and no current install has asked for a sales grouping that differs from its shelf
grouping. (c) is the cheap escape hatch if you later find one store that needs it — but
adding it now means maintaining a dimension nobody fills. If you know of a store whose
sales reporting groups differ from its warehouse groups, say so and the answer becomes (c).

**Q20 — How configurable should the item code format be?**
Sepidar lets the user set the group-code length, how many of the group's digits are copied
into the item code, the variable part's length and the counter's start, and (from v5.1.4)
can restart the counter per sub-group. bazaar hardcodes `«پیشوند»-NNNNN` for the SKU and
`2│CC│9 رقم│D` for the local barcode.
(a) keep both formats fixed, and only change *which* ancestor supplies the prefix/`CC`
(= Q6 option a); (b) make the item-code format configurable per organization (prefix source,
digit counts, counter start) like Sepidar; (c) (b) plus a per-group choice of whether the
counter restarts in that group.
**Recommendation: (a).** The local barcode is EAN-13 and its 13 digits are **not**
negotiable — `2` + 2 + 9 + check digit is already the maximum packing, so a configurable
length would only break the barcode. The SKU prefix is already per-group and human-chosen,
which is the part that actually varies between stores. A code-format settings screen is a
real cost (and a permanent migration hazard: Dasht itself forbids editing a group's code
length after definition) for a flexibility no current install has asked for.

---

*Written by the phase-27 survey pass (BZR-M30). Research appendix on groups/hierarchy was
re-read at the end of this pass; see the note at the top of §5 for the source path.*

---

## 8. Pass 2 impact — what the two reversed answers cost

Added after the owner answered Q1–Q20 (table at the end of `docs/bazaar/features/base-data.md`,
۱۴۰۵/۰۸/۱۸). Seventeen answers matched §7; three did not, and two of those enlarge the
phase materially. Follow-up business questions: `QUESTIONS-2.fa.md` (Q21–Q35).

### 8.1 Q1 = الف — items on leaf groups only (small)

Cheaper than §7's recommendation for reports, more expensive for writes: every write path
that assigns a category must now reject a non-leaf, and "create a child under a group that
holds items" becomes a compound operation (Q21/Q22). Affected: `app/api/products/{,[id]}`,
`products/hypermarket-quick-add`, `app/api/categories/{,[id]}`, `ImportBatch.categoryId`
(`app/api/import/pdf/*`), `Organization.defaultCategoryId` (`app/api/settings`), plus the
category/product pickers in the UI. No new table; one derived predicate (`hasChildren`,
answerable from `parentId`/`path` in the same query the tree list already runs).

### 8.2 Q8 = ب — a per-organization `Unit` table (medium, and it is *re-work*, not new work)

This reverses `features/real-units.md` §1 (shipped ۱۴۰۵/۰۶/۱۶), whose argument was: a unit
is universal, so a per-tenant table buys only seeding, migration and drift; and pack units
(«بسته»/«کارتن») are per-item, not global, which is why `ProductBarcode.packQty` exists.
The reversal therefore does not *add* a feature — it moves a working in-code catalog into
tenant data.

| | Today | After |
|---|---|---|
| Unit source | `apps/bazaar/lib/units/catalog.ts` — static, 9 units / 3 dimensions, pure sync functions | `Unit` table per org (+ seeds, locked per Q23), catalog becomes the seed definition |
| New tables | — | **1** (`Unit`) |
| `Product` columns | `unit` (free text), `unitCode` | + `unitId`, `secondaryUnitId`, `unitsRatio`; `unit`/`unitCode` kept as migration source (Q24) |
| Files that must change | — | **46** reference `unitCode` / `catalog` / `formatQty` / `toBaseQty` / `formatItemQty` / `convertRequestQty` |

The real cost is not the table, it is that `toBaseQty`/`formatQty`/`validateQtyPrecision`
stop being pure functions over a constant and need the org's unit map in scope. Those 46
files split roughly 15 server routes / 6 `lib/` modules / 25 client components, and the
client ones currently import the catalog directly. Mitigation that keeps the blast radius
at ~15 files instead of 46: load the org unit map once per request and pass it into the
same pure functions (signature gains a map argument), and ship the map to the client the
way pricing settings already travel — the functions stay unit-testable and
`lib/units/catalog.test.ts` keeps its fixtures. Also needed: a seed path in
`packages/core/database/prisma/bazaar/add-tenant.ts` and a migration that turns each distinct `Product.unit` string per
org into a `COUNT ×1` row (Q24 = الف ⇒ zero behaviour change by construction).

### 8.3 Q12 = ب — full batch / serial / expiry tracking (large; this is the phase driver)

Tracking is a new **dimension on every inventory movement**, not one table. `StockMove`
(schema.prisma, `qty Int` + `unitCost`) is the single ledger all valuation reads, and
`Product.stockQty` is its cached total (`lib/inventory/rebuild-stock-qty.ts`). A batch
ledger has to reconcile with both.

| | Count |
|---|---|
| New tables | **2** (`ProductBatch`, `ProductSerial`; serial = batch with qty 1 per Q28 — one of them may collapse) |
| Models gaining a tracking reference | **6** (`StockMove`, `InvoiceItem`, `PurchaseInvoiceItem`, `SalesReturnItem`, `ProductionInput`, `ProductionOrder` output) + `InventoryDiscrepancy` resolution kinds |
| `Product` columns | + `tracingMode`, `shelfLifeDays` |
| `Organization` columns | + `featureTracing`, `expiryWarnDays` (Q31/Q35) |
| Files writing stock moves / `stockQty` | **27** write, **42** read |
| Flows to wire (Q32 = الف) | purchase confirm · POS sale · sales return · inventory count + discrepancy ledger · production inputs · production output · wastage |

Hot spots, in order of risk: `lib/inventory/apply-stock-move.ts` (+ its concurrency test —
the batch quantity needs the same guarantee as `stockQty`); the POS path
(`app/api/pos/product-search`, `app/api/invoices/{,autosave}`, `app/(protected)/pos/*`)
which must gain FEFO selection without losing scan speed; `lib/inventory/resolve-*.ts`
(8 discrepancy resolution kinds, each with its own test, all of which now name a batch);
`lib/periods/*` and `lib/inventory/valuation.ts` — **untouched if Q33 = الف**, rewritten if
Q33 = ب. Q33 is the single answer that decides whether this is a large phase or a new one.

### 8.4 Revised blast radius for the whole phase

| Metric | Pass 1 estimate | Pass 2 |
|---|---|---|
| New Prisma models | 0 | **3** (`Unit`, `ProductBatch`, `ProductSerial`) |
| Models gaining columns | 2 (`Category`, `Product`) | **9** (+`Organization`, `StockMove`, `InvoiceItem`, `PurchaseInvoiceItem`, `SalesReturnItem`, `ProductionInput`, `ProductionOrder`) |
| Migrations | 1 | **1** (one schema card owns all of it — later waves must not touch the schema) |
| `apps/bazaar` files in scope | ~60 | **~110** (52 `categoryId` ∪ 46 unit-aware ∪ 27 stock-move writers, with overlap) |

### 8.5 Proposed wave split — 5 waves

Cards are not written yet; this is the decomposition the pack will follow.

| Wave | Content | Why it is one wave |
|---|---|---|
| **W1 — schema & migration** | `Category.path/depth` + nullable `discountPercent`; `Unit`; `Product` column set (type, tax, Moadian id, image, min stock, secondary unit, manual code, `tracingMode`, `shelfLifeDays`); tracking tables; account-link columns on `Category`; `Organization` flags. One migration with all backfills (path/depth recursive CTE, unit rows from `Product.unit`, opening batches per Q34). | A single owner for the schema means no wave after this one writes a migration. Acceptance = before/after snapshot of all ~210 products' `stockQty`, price and discount: zero diff (the `real-units.md` §3 precedent). `impl-build`. |
| **W2 — core folds, pure `lib/`** | inheritance fold over the ancestor chain (pricing, discount, tax, accounts, min stock); SKU prefix + `numericCode` nearest-ancestor resolution; leaf-only predicate; unit resolver + `toBaseQty`/`formatQty`/precision with the org unit map; FEFO selection as a pure function. All unit-tested, no routes. | Every later wave consumes these; they are pure and cheap to test, and getting them wrong is expensive. `impl-build`. |
| **W3 — group & item API + UI** | `categories` tree API/UI (move subtree, confirm screen with counts, `isActive`, delete/transfer), `products` API/UI (new fields, image upload, manual code), campaign subtree scope, quick-add group from settings, reports roll-up. | One coherent surface, follows existing patterns; splits into ~6–8 cards. Mostly `impl-feature`, Metronic-heavy screens to `impl-metronic`. |
| **W4 — tracking across the seven flows** | purchase entry creates batches; POS FEFO + override + serial scan + expiry warn/block; return to original batch; count & discrepancy per batch; production in/out; wastage. Feature-flagged per Q35. | Each flow is a judgement call against an existing tested flow — this is the wave that must not be rushed or parallelised blindly. `impl-build` for POS and `apply-stock-move`, `impl-feature` for the rest. |
| **W5 — integration** | one browser pass over group tree → item create → purchase → sale → return → count, on the shared dev env; docs/ROADMAP update; retro. | Per the standing rule, there are no per-card browser tests; one integrated run at pack end. `impl-tester`. |

W1 and W2 are strictly sequential. W3 and W4 can overlap only if W4 owns no file in W3's
product/category UI — likely false for the POS cart and the product form, so plan them
sequentially and revisit when the cards are written.
