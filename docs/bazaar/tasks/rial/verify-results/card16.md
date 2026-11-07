# Card 16 — rescale the three verify fixtures and the two one-off data scripts

**Status: done.**

## Starting state
A previous worker had already started this card and left uncommitted edits on the
three fixtures (`phase17`/`phase19`/`phase21-verify-fixture.ts`): money literals ×10'd
and, for the read-side Decimal boundary (OQ-1 = د, `../PACK.md` §D), each fixture's
own standalone `PrismaClient` wrapped in `applyMoneyExtension` (imported from
`apps/bazaar/lib/db.ts`, same as card 01b), with every `aggregate()`/`_sum` result
wrapped in `sumRial`. `restore-aaween-avin-base-prices.ts` and
`backfill-sale-item-cost.ts` were untouched. I reviewed the uncommitted work line by
line against `git show HEAD` of each file, found it correct and complete, then did
the two remaining scripts and committed everything together.

## Review of the inherited fixture edits
Method: diffed each fixture against its committed `HEAD` version, then cross-checked
every underscore-grouped money literal (`grep -noE "[0-9][0-9_]*_[0-9]{3}"`) and every
Persian comma-grouped number in comments (`grep -noE "[۰-۹,]{4,}"`) old vs new.

- phase17: 15/15 underscore literals ×10'd exactly, both numbers; no leftover Persian
  comment amount (only ۱۴۰۵ Jalali years, correctly untouched).
- phase19: 28/28 underscore literals ×10'd exactly.
- phase21: 17/17 underscore literals ×10'd exactly.
- `grep -n "_sum\|aggregate(" ` on all three: phase17 and phase21 each have 6
  `aggregate()` calls, all 6 `_sum.*` reads now wrapped in `sumRial` on both files;
  phase19 has none.
- `grep -c "n)\|new Decimal(" ` on all three → **0** on each (no `BigInt` literal, no
  `new Decimal(`).
- `grep -rn "تومان" packages/core/database/prisma/bazaar/scripts/` → 1 hit, in
  `rial-migration-report.ts:158` (not an owned file) — it is the literal field name
  `displayTomanInsteadOfRial` in a console label, not a stale unit claim; left alone.

No gaps found in the inherited work — it was complete and correct, so I committed it
as-is (see "three assertions" proof below).

## The two one-off scripts
- `restore-aaween-avin-base-prices.ts` (my edit): ×10'd all 33 `[name, basePrice,
  festivalPrice]` rows (66 numbers), the one price in the header comment
  («کلوچه قندی دوقلو» ۱۹,۰۰۰ → ۱۹۰,۰۰۰), and the campaign parameters in the run
  instructions (`roundStep=5000→50000, charmDelta=1000→10000`, OQ-4 = الف; `percent=20`
  unchanged, it's a percent). Added a header line recording the figures are now rial,
  the date, and that card 02 already ×10'd the live database — so this script, if ever
  run, must not be preceded by another conversion. Verified every row's factor is
  exactly 10 via `git diff` (pasted below). Still **not run**, not even dry run, per
  the card's hard rule (its dry run connects to the real `aaween` tenant DB).
- `backfill-sale-item-cost.ts`: left **untouched**. It contains no money literal (all
  costs flow through from `valueStockAt`/`StockMove.unitCost` reads, never a hardcoded
  rial number) and, on inspection, no comment mentions a unit (تومان/ریال) at all —
  `grep -n "تومان\|ریال"` → 0 hits. So there was no "unit comment" to fix either; the
  card's instruction that it "needs no numeric change" held exactly, and I found
  nothing additional under "unit comments" to correct. Its
  "روی هیچ سرور production اجرا نمی‌شود از این ایستگاه" guard is unchanged.
- Neither script's `package.json` entry was touched.

## The "real check" — three assertions per fixture, old → new, both sides ×10

**phase17-verify-fixture.ts** (production1, lines 504-530 comment + code):
- Input: `freightAmount`-equivalent اجرت expense line `amount`: **200,000 → 2,000,000**.
  Input: production inputs (محاسبه‌شده از خرید بالا) **inputsTotal 1,050,000 → 10,500,000**.
  Expectation (comment, same block): **totalCost 1,250,000 → 12,500,000**, **conversion
  200,000 → 2,000,000**. `1,050,000+200,000=1,250,000` and ×10 of both sides gives
  `10,500,000+2,000,000=12,500,000` — exact.
- Input: purchase2 DRAFT invoice item `unitPrice: 10,000 → 100,000`, `qty: 30`.
  Expectation (same object): `amount`/`netAmount`/`landedUnitCost`/`subtotal`/`total`:
  **300,000 → 3,000,000** each. `30×10,000=300,000` and `30×100,000=3,000,000` — exact.
- Input: invoice1 `unitPrice: 25,000 → 250,000`, `qty: 20` (code-derived
  `lineTotal = qty*unitPrice`, not a separate literal, so it moves automatically):
  **500,000 → 5,000,000**, confirmed by computing both.

**phase19-verify-fixture.ts** (buildOrgADocuments, lines 803-830):
- Input: `VF19A-PI-1` `unitPrice: 10,000 → 100,000`, `qty: 40`, full payment.
  Expectation: `payAmount: 400,000 → 4,000,000` (`40×10,000=400,000`,
  `40×100,000=4,000,000`) — exact.
- Input: `VF19A-PI-4` `unitPrice: 6,000 → 60,000`, `qty: 5`, `freightAmount: 10,000 →
  100,000`. Expectation (comment): "ماندهٔ باز = ۳۰,۰۰۰ → ۳۰۰,۰۰۰ (کل فاکتور، صفر
  پرداخت)" — outstanding balance is the goods line only (`5×6,000=30,000` →
  `5×60,000=300,000`, freight excluded, consistent with it being posted as a separate
  expense line) — exact ×10 on both the balance and the freight figure separately.
- Input: OQ-1 moving-average pair, comment at lines 203-204: "۱۰,۰۰۰ سپس ۱۴,۰۰۰ → ۱۰۰,۰۰۰
  سپس ۱۴۰,۰۰۰" tied to `VF19A-PI-1 unitPrice:100,000` / `VF19A-PI-2 unitPrice:140,000` —
  exact ×10 on both lots.

**phase21-verify-fixture.ts** (purchaseA, lines 490-525 — the "1-to-1 ق1 pack" case
phase17 production1 refers to, reused structurally for assets):
- Input: `unitPrice: 10,000 → 100,000`, `qty: 100` (derived subtotal
  `1,000,000 → 10,000,000` via `computePurchaseItems`, not a literal).
  Expectation: freight `amount: 50,000 → 500,000`; `paymentOut.amount: 650,000 →
  6,500,000` — both exact ×10, same shape as phase17.
- Input: Asset1 `cost: 36,000,000 → 360,000,000`, `salvageValue: 0` (unchanged, it's
  zero). Downstream `monthlyDepreciation()` is the live app function, not duplicated
  in the fixture, so its output scales automatically with `cost` — nothing else to
  assert here by hand.
- Input: Asset3 `cost: 15,000,000 → 150,000,000`, `priorAccumulatedDepreciation:
  3,000,000 → 30,000,000`, `payment.amount: 15,000,000 → 150,000,000` (full payment of
  cost) — all three move together, exact ×10.

## restore-aaween-avin-base-prices.ts — full ×10 verification
`git diff` on the 33-row table shows every `[basePrice, festivalPrice]` pair ×10'd on
both numbers, no name changed:
```
-  ['روغن زرد گاوی اعلاء ۶۷۰ گرمی', 810_000, 649_000],
+  ['روغن زرد گاوی اعلاء ۶۷۰ گرمی', 8_100_000, 6_490_000],
... (33 rows total, same pattern)
```
Spot-checked all 33 by eye against the diff (not just a sample) since the whole table
is only 33 lines — every pair is old×10 on both columns.

## Typecheck
`packages/core/database` has no `tsconfig.json` of its own (confirmed:
`find . -maxdepth 3 -iname tsconfig*.json` lists every app/service but not this
package) — so I ran, per the card's fallback instruction, `npx tsc --noEmit --strict
<each file>` from `packages/core/database`:

- `phase17-verify-fixture.ts`: only 2 errors, both module-resolution noise
  (`bcryptjs` needs `esModuleInterop`; `@atlas/persian-text` has no path-alias
  resolution outside the app's own tsconfig). **Zero Decimal/money-related errors** —
  I diffed this against a copy of the committed HEAD run the same way: HEAD (before
  `applyMoneyExtension`) had 20 real errors, all `Decimal`-vs-`number` mismatches;
  all 20 are gone now.
- `phase21-verify-fixture.ts`: same 2 noise-only errors; HEAD comparison showed 24 real
  Decimal errors before, 0 now.
- `phase19-verify-fixture.ts`: same 2 noise errors **plus 2 pre-existing, non-money
  errors** that were already present on committed `HEAD` (confirmed by running the
  identical check against `git show HEAD:...` copied into the same directory so
  relative imports resolve):
  - `TS2561` at the `itemsData.push({ productId: ... })` call inside
    `buildConfirmedSale` — `InvoiceItemCreateWithoutInvoiceInput` doesn't expose
    `productId` as a direct key in this Prisma-client version (only the `product`
    relation). Not money-related, not introduced by this card's ×10 work or by the
    `applyMoneyExtension` fix (identical on `HEAD`).
  - `TS2365` at `itemsData.reduce((sum, item) => sum + item.lineTotal, 0)` — the
    array's declared type (`Prisma.InvoiceItemCreateWithoutInvoiceInput[]`) widens
    `lineTotal` to the full Decimal-write-input union even though it's always a plain
    `number` at runtime; also identical on `HEAD`. This is a write-side type-inference
    quirk, not the `aggregate()`/`_sum` read-side case the card calls out — I left it
    alone rather than redesign this helper's typing under a card scoped to literal
    rescaling.
  I did not fix either since both pre-date this card's work entirely and are outside
  its "rescale literals + wrap `_sum`/`aggregate`" mandate — flagging them here so
  whoever owns a general typecheck-clean pass for this package knows they're there and
  unrelated to rial.
- `restore-aaween-avin-base-prices.ts` / `backfill-sale-item-cost.ts`: both have
  pre-existing `Decimal`-vs-`number` errors (confirmed present and unchanged from
  `HEAD`) because, unlike the three fixtures, the card does not ask for the
  `applyMoneyExtension` treatment on these two one-off scripts (only "the three
  fixtures" are named for that fix in the card body) — scope respected as written.

`grep -rn "تومان" packages/core/database/prisma/bazaar/scripts/` → 1 hit, not in an
owned file, not a stale unit claim (see above).

## No fixture executed, no `*_verify` database touched
Confirmed — all verification above was static (`git diff`, `grep`, `tsc --noEmit`).
No `phase17/19/21-verify-fixture.ts` was run, no `bazaar_phase17/19/21_verify`
database was connected to or modified.

## Commits
1. `b3c7f964` — `test(bazaar): فیکسچرهای راستی‌آزمایی و اسکریپت‌های داده به ریال — کارت ۱۶`
   (the 4 changed files: phase17/19/21 fixtures + restore-aaween-avin-base-prices.ts)
2. (this doc)
