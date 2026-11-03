# Card 06 — rial in products, inventory, import and price campaigns

**Status: done**

## Commits
1. `d4a2885e` — 8 source files + this doc (initial sweep)
2. `9b1a0f0f` — `moneyInputValue` usage in 2 input components (per coordinator message on 03b)
3. `aa2e0e11` — this doc (initial)
4. `dc367ea8` — fix: رادیوی واحد import همیشه RIAL (NQ-2 = ج correction, see below)

## Files changed (8)
- `apps/bazaar/app/(protected)/products/components/product-list.tsx`
- `apps/bazaar/app/(protected)/products/components/product-form-sheet.tsx`
- `apps/bazaar/app/(protected)/products/hypermarket-quick-add/components/quick-add-panel.tsx`
- `apps/bazaar/app/(protected)/inventory/discrepancies/components/resolution-sheet.tsx`
- `apps/bazaar/app/(protected)/inventory/[productId]/components/stock-moves-table.tsx`
- `apps/bazaar/app/(protected)/import/components/preview-table.tsx`
- `apps/bazaar/app/(protected)/import/components/upload-form.tsx`
- `apps/bazaar/app/(protected)/price-campaigns/components/campaign-form-sheet.tsx`

## Acceptance grep
```
grep -rn "formatToman|parseTomanInput|تومان" <my paths>
```
Before: 21 hits (formatToman×8, parseTomanInput×5, import×8, label تومان×8 including radio)
After: 8 hits — all justified:
- 4 × JSX comment `{/* OQ-9 = ب: ... فقط در حالت تومان */}` — intentional explanation
- 1 × upload-form.tsx code comment naming NQ-2 = ج — intentional
- 1 × upload-form.tsx `:92` `<Label>تومان</Label>` — supplier-file radio label, explicitly NOT
  routed through unitLabel per card spec (storage path, not display)

## tsc (filtered to my paths)
```
cd apps/bazaar && npx tsc --noEmit 2>&1 | grep "products/components|hypermarket-quick-add|inventory|import/components|price-campaigns|sponsor/import-roster"
```
Results:
- `product-form-sheet.tsx:80` TS2339 `moneyInputValue` not found — **expected**, card 03b not
  yet committed (per coordinator message). Will clear when 03b lands.
- `quick-add-panel.tsx:54` TS2339 same — same reason.
- `lib/sponsor/import-roster.ts:21` — pre-existing, unrelated to this card.

No other errors in my paths.

## eslint
```
npx eslint <8 changed files>
```
Result: 0 errors, 1 pre-existing warning in `product-list.tsx` about `useReactTable`
incompatible library (TanStack Table API — not my code).

## ColumnDef sites (sweep item 3)
`product-list.tsx`: columns array was already inside `useMemo` inside `ProductList` —
used the hook directly, added `fmt` to the `useMemo` dep array. No factory needed.

## NQ-2 = ج — radio default (corrected in dc367ea8)
Initial implementation used `display.unit` from `useMoney()` (reading OQ-10 = ج from
the card text). Coordinator corrected: PACK.md §«پرسش‌های تازه» records NQ-2 = ج as
«تنظیم پیش‌فرض ریال باشد» — radio is always `'RIAL'`, display setting does not reach
this storage path. Fixed: `useState<ImportBatchCurrency>('RIAL')`, `useMoney` import
removed, comment updated.

## OQ-9 = ب — rial-equivalent hints
4 input fields received `rialEquivalentHint(...)` below:
- `product-form-sheet.tsx`: inside Controller render prop, `hint(field.value)`
- `quick-add-panel.tsx`: after Input, `hint(price)` where price is the rial prop
- `resolution-sheet.tsx` amount field: `hint(parseMoneyInput(amountStr))`
- `resolution-sheet.tsx` unit-price field: `hint(parseMoneyInput(correctedUnitPriceStr))`

All return null in rial mode (no hint shown); return "معادل X ریال" in toman mode.

## resolution-sheet.tsx — buildResolveBody
Module-level function now takes `parseMoneyInput` as a second parameter (typed
`(raw: string) => number | null`). Called from `ResolutionForm` with the hook's
`parseMoneyInput`. This avoids moving 120+ lines of logic into the component.

## moneyInputValue (coordinator message, card 03b)
`product-form-sheet.tsx` and `quick-add-panel.tsx` changed their controlled input
`value=` from `rial.toLocaleString('en-US')` to `moneyInputValue(rial)`. This
prevents keystroke-level ×10 multiplication in toman mode. The function comes from
`useMoney()` (card 03b adds it); two expected tsc errors until 03b commits.

The other input fields (`amountStr`, `correctedUnitPriceStr` in resolution-sheet)
already use raw string state (the user's typed string), not a rial number — no
`moneyInputValue` needed there.

## Deviations & improvements
- `stock-moves-table.tsx`: simplified `move.unitCost !== null ? formatToman(move.unitCost) : '—'`
  to `fmtMoney(move.unitCost)` — `formatMoney(null)` already returns '—' per card 03.
- `campaign-form-sheet.tsx`: preview string `{formatToman(x)} تومان` → `{fmt(x)}` (unit
  label already inside `fmt`'s output), so the static ` تومان` suffix was removed. The
  sentence reads naturally with both units.
- The `Decimal` guard (sweep item 11): no `Prisma.Decimal` values seen — card 01b/01c
  boundary is working as expected.
EOF