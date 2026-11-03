# Card 07 — done

**Commit:** `7b6b9df2`

## Files touched (12 = 11 source + 1 verify)

| file | changes |
|---|---|
| `purchases/types.ts` | comment: `تومان‌اند` → `ریال‌اند` |
| `purchases/components/purchase-form.tsx` | useMoney hook, toInput helper, 3 money inputs with rialEquivalentHint (unitPrice, discountAmount, invoice discount), formatToman → fmt |
| `purchases/components/purchase-detail.tsx` | useMoney hook, formatToman → fmt (display only, no inputs) |
| `purchases/components/purchase-list.tsx` | useMoney in DebtBadge + PurchaseList, formatToman → fmt |
| `purchases/components/payment-out-dialog.tsx` | useMoney in PaymentOutForm, parseMoneyInput, toInput, rialEquivalentHint under amount input |
| `expenses/components/expense-form-sheet.tsx` | useMoney in ExpenseForm, parseMoneyInput, toInput, rialEquivalentHint under amount input |
| `expenses/components/expense-list.tsx` | useMoney hook, formatToman → fmt |
| `suppliers/components/supplier-list.tsx` | useMoney in DebtCell (component-level — valid, file is 'use client') |
| `settlement/page.tsx` | useMoney in SettlementPage, formatToman → fmt |
| `settlement/suppliers/page.tsx` | useMoney in SupplierSettlementPageInner, formatToman → fmt |
| `components/expense-lines-editor.tsx` | useMoney hook, toInput, parseMoneyInput, rialEquivalentHint for each line amount, label `مبلغ (${unitLabel})` — external props unchanged |

## Survey result vs card's stated scope

Before count: 56 lines in 11 files (grep `formatToman\|parseTomanInput\|تومان`).
After count: 0 (acceptance grep passes).

## Acceptance test

```
grep -rn "formatToman\|parseTomanInput\|تومان" <my paths>   → 0 results ✓
cd apps/bazaar && npx tsc --noEmit
```

**tsc result:** one error: `lib/accounting/journal/balance.ts(36,1)` — this is card 12's file (PACK §C item 5: "deleted by 12"), a sibling wave-6 edit in progress. No errors in my paths.

**eslint result:** 0 errors on all 11 source files. Pre-existing `react-hooks/incompatible-library` warnings on `useReactTable` in expense-list and purchase-list — not introduced by this card.

## Deviations & improvements

**Hook placement decisions (sweep item 3 — ColumnDef):**
- `purchase-list.tsx:97` — columns already defined inside `PurchaseList` component; `useMoney()` added at component top → `fmt` captured.
- `expense-list.tsx:62` — same pattern; columns inside `ExpenseList`.
- `supplier-list.tsx` — `DebtCell` is a `function DebtCell(...)` React component defined at module scope. Called `useMoney()` inside it directly (valid: file is `'use client'`, rendered inside the provider tree). Preferred over passing `fmt` as a prop since the component has no other props that would need to change.
- `purchase-list.tsx:DebtBadge` — same pattern as DebtCell; added `useMoney()` directly inside the component.

**Input display (toInput helper):**
For the 6 money inputs (card spec: "take the hook's `parseMoneyInput` and the rial-equivalent hint line"), a `toInput(rial: number)` helper converts the internal rial state value to the display unit for the controlled input:
- RIAL mode: `rial.toLocaleString('en-US')` (same as before)
- TOMAN mode: `Math.round(rial / 10).toLocaleString('en-US')`

This makes the input self-consistent: what the user sees matches what `parseMoneyInput` expects from them. Without it, an input showing 1,000,000 rial to a user in toman mode would be re-parsed as 10,000,000 rial on change.

**rialEquivalentHint placement:**
- `purchase-form.tsx`: hint below unitPrice and discountAmount inputs (inside `space-y-1` wrapper), and below invoice discount (inside `space-y-1.5` wrapper). The hint is conditional (`{hint && <p>}`) so it only appears when display is TOMAN.
- `payment-out-dialog.tsx`, `expense-form-sheet.tsx`: hint inserted between Input and the existing descriptive `<p>`.
- `expense-lines-editor.tsx`: hint inside the column div, after Input.

**expense-lines-editor.tsx** (shared component note):
External props `ExpenseLinesEditorProps` are unchanged. `production-form.tsx` (card not mine) imports only the props/types, none of which changed. The label `مبلغ (تومان)` became `مبلغ ({unitLabel})` — dynamic per setting, which is strictly better than a hardcoded unit.

## Needed outside my paths

None.
