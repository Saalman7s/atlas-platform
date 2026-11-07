# Card 15 — rial in pure-logic libs: unit comments + rounding-step defaults

**Status: done.**

## Constants changed (OQ-4 = الف)
`lib/pricing/pricing-settings.ts` `DEFAULT_SELL_PRICING_SETTINGS`:
- `threshold` 100,000 → **1,000,000**
- `stepBelow` 5,000 → **50,000**
- `stepAtOrAbove` 10,000 → **100,000**
- `markupPercent` 160 unchanged (percent, not an amount)

Added the 1405/08/10 OQ-4 decision note next to the existing 1405/06/06 note (not replacing it).

## Files touched (all committed, no exported signature changed)
Commit 1 (pricing/money/costing/settlement/reports): `lib/pricing/{pricing-settings.ts,pricing-settings.test.ts,compute-sell-price.ts,compute-sell-price.test.ts,compute-sponsor-split.ts,compute-cart-totals.ts,resolve-effective-discount.ts,campaign-price.test.ts}`, `lib/money/{allocate.ts,allocate.test.ts}`, `lib/costing/expense-lines.test.ts`, `lib/settlement/compute-supplier-settlement.ts`, `lib/reports/compute-gross-profit.ts`.

Commit 2 (production/capital/assets/inventory): `lib/production/{compute-production-cost.ts,compute-production-cost.test.ts}`, `lib/capital/{profit-split.ts,profit-split.test.ts}`, `lib/assets/{depreciation-schedule.ts,dispose-asset.ts}`, `lib/inventory/{resolve-unrecorded-purchase.ts,unpack-cost.ts,valuation.ts,resolve-supplier-freebie.test.ts}`.

Test literals scaled ×10 where compared against a step default: `compute-sell-price.test.ts` (all 5 cases + threshold/multiple checks), `pricing-settings.test.ts` (legacy-comparison constants + range sweep + explicit-settings checks + the "دفتر ۵۰ طلقی سیمرغ" existing-price case, kept consistent with the analogous case in `compute-sell-price.test.ts`), `campaign-price.test.ts` (OPENING_FESTIVAL roundStep/charmDelta are real `Decimal` DB columns per schema, scaled with the cases). Left unscaled (purely relative, not compared to any default): odd-number sweep in `pricing-settings.test.ts`, custom override values (`pricingStepBelow: 2_000`, the ۱٬۰۰۰ custom step test), all of `allocate.test.ts`/`compute-production-cost.test.ts`/`profit-split.test.ts`/`resolve-supplier-freebie.test.ts` structural fixtures. Added one new `allocate.test.ts` case at rial scale (1,234,567 split 3/5/11 → [194931, 324886, 714750], sums exactly) per the acceptance bullet.

`allocate.ts:3-13` rewritten per card: the «۱ تومان گم شد» note now says explicitly it is about the Σshares=total invariant, not about toman-display loss (which §۵ already settled as lossless) — written without the literal word تومان, per the grep gate. `compute-sell-price.ts:21-24` rewritten (not just swapped) since the second sentence ("rial invoice must be ÷10 before reaching this function") is now false — card 14 inverts it; also fixed the stale `pricing-settings.ts:14` sentence about `Int`/Decimal-serialization.

## Known out-of-scope grep hit
`lib/money/decimal.ts:11` still says "ریال... ≈ ۹۰۰ هزار میلیارد تومان" — that file is card 01b's (card 15 owns only `allocate.ts`+`allocate.test.ts` inside `lib/money/**`), content is a magnitude comparison, not a stale unit claim. Flagged for whoever owns a final cross-card grep.

## Tests run
- `BAZAAR_DATABASE_URL=...bazaar_rial_verify npx vitest run lib/pricing lib/money lib/costing lib/settlement lib/reports lib/production lib/capital lib/assets lib/inventory` — all green per-directory (75+11+3+19+32+23+47+113 tests, all passed) when run scoped to card 15's owned dirs.
- Full `vitest run lib` shows 7 failures, all in `lib/payment/card-reader/card-reader.test.ts` — outside card 15's paths, caused by card 13's in-flight uncommitted edits in that directory (confirmed via `git status`), not by this card.
- `npx tsc --noEmit`: only the pre-existing `lib/sponsor/import-roster.ts:21` error plus 2 new errors in `app/api/invoices/[id]/card-payment/route.ts` (card 13's in-flight `amountUnit`/`amountToman` removal) — none in card 15's paths.
- `grep -rn "تومان" lib/pricing lib/money lib/costing lib/settlement lib/reports lib/production lib/capital lib/assets lib/inventory` → 1 hit, the out-of-scope `decimal.ts:11` noted above.
- `git diff --stat` on all touched card-15 files: no exported function/interface signature changed, only comments and the one constants block.

## Commits
1. `refactor(bazaar): واحد ریال در کتابخانه‌های محاسبه و پله‌های گرد کردن — کارت ۱۵ (بخش ۱: pricing/money/costing/settlement/reports)`
2. `refactor(bazaar): واحد ریال در کتابخانه‌های محاسبه و پله‌های گرد کردن — کارت ۱۵ (بخش ۲: production/capital/assets/inventory)`
3. (this doc)
