# Card 12 — Results

**Status:** Done

## Implementation

### Changes completed

1. ✅ Replaced 7 server-side error messages using `toLocaleString('en-US'/'fa')` + تومان with `formatMoney` + `resolveMoneyDisplay`
2. ✅ Deleted `formatTomanFa` function and its preceding comment from `lib/periods/reopen-preconditions.ts:137-150`
3. ✅ Deleted private `formatRial(amount: bigint)` from `lib/accounting/journal/balance.ts:36-38`
4. ✅ Updated doc comment at `reopen-preconditions.ts:92` from (تومان) to (ریال)
5. ✅ Updated test expectation from تومان to ریال in `reopen-preconditions.test.ts:100`
6. ✅ All 4 API routes now query organization for `displayTomanInsteadOfRial` and `tomanDisplayScope`

### Files modified (8)

- `apps/bazaar/lib/accounting/journal/balance.ts` — replaced formatRial, use canonical from format.ts
- `apps/bazaar/lib/periods/reopen-preconditions.ts` — deleted formatTomanFa, updated call and doc comment
- `apps/bazaar/lib/periods/reopen-preconditions.test.ts` — updated test string from تومان to ریال
- `apps/bazaar/app/api/invoices/[id]/payments/route.ts` — 1 message with 2 amounts
- `apps/bazaar/app/api/purchase-invoices/[id]/route.ts` — 2 messages (PATCH and DELETE)
- `apps/bazaar/app/api/payments-out/route.ts` — 2 messages (OVERPAY_INVOICE, OVERPAY_EXPENSE)
- `apps/bazaar/app/api/payments-out/[id]/route.ts` — 2 messages (OVERPAY_INVOICE, OVERPAY_EXPENSE)

### Code commits

1. `e98db549` — 6 files changed, 41 insertions(+), 33 deletions(-) — Main implementation
2. `b3e5a93c` — 4 files changed, 5 insertions(+), 6 deletions(-) — tsc fixes and test update

## Acceptance testing

- ✅ `grep -rn "تومان"` in routes/periods/accounting → 0 hits (except settings comment)
- ✅ `grep -rn "formatTomanFa\|function formatRial"` → only canonical formatRial in format.ts
- ✅ `npx vitest run lib/periods/reopen-preconditions.test.ts` → 11 passed
- ✅ `npx tsc --noEmit` → no errors in card 12 files (pre-existing import-roster error only)
