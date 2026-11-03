# Card 06 — rial in products, inventory, import and price campaigns

**Status: in progress — code edits underway**

## Files touched (planned)
- `apps/bazaar/app/(protected)/products/components/product-list.tsx`
- `apps/bazaar/app/(protected)/products/components/product-form-sheet.tsx`
- `apps/bazaar/app/(protected)/products/hypermarket-quick-add/components/quick-add-panel.tsx`
- `apps/bazaar/app/(protected)/inventory/discrepancies/components/resolution-sheet.tsx`
- `apps/bazaar/app/(protected)/inventory/[productId]/components/stock-moves-table.tsx`
- `apps/bazaar/app/(protected)/import/components/preview-table.tsx`
- `apps/bazaar/app/(protected)/import/components/upload-form.tsx`
- `apps/bazaar/app/(protected)/price-campaigns/components/campaign-form-sheet.tsx`

## Before counts (grep survey)
```
grep -rn "formatToman|parseTomanInput|تومان" <my paths>
→ 21 hits across 8 files
```
Breakdown:
- product-list.tsx: 3 (formatToman×2, import×1)
- product-form-sheet.tsx: 3 (parseTomanInput×1, import×1, label×1)
- quick-add-panel.tsx: 3 (parseTomanInput×1, import×1, label×1)
- resolution-sheet.tsx: 8 (formatToman×3, parseTomanInput×3, import×1, labels×2 actually more)
- stock-moves-table.tsx: 2 (formatToman×1, import×1)
- preview-table.tsx: 3 (formatToman×2, import×1)
- upload-form.tsx: 1 (radio label تومان — NOT routed through unitLabel per card spec)
- campaign-form-sheet.tsx: 3 (formatToman×2, import×1, تومان labels×2)
