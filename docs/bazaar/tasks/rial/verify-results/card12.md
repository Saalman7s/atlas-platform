# Card 12 — Results

**Status:** Done

## Implementation

### Changes completed

1. ✅ Replaced 7 server-side error messages using `toLocaleString('en-US'/'fa')` + تومان with `formatMoney` + `resolveMoneyDisplay`
2. ✅ Deleted `formatTomanFa` function and its preceding comment from `lib/periods/reopen-preconditions.ts:137-150`
3. ✅ Deleted private `formatRial(amount: bigint)` from `lib/accounting/journal/balance.ts:36-38`
4. ✅ Updated doc comment at `reopen-preconditions.ts:92` from (تومان) to (ریال)
5. ✅ All 4 API routes now query organization for `displayTomanInsteadOfRial` and `tomanDisplayScope`

### Files modified (6)

- `apps/bazaar/lib/accounting/journal/balance.ts` — replaced formatRial, use canonical from format.ts
- `apps/bazaar/lib/periods/reopen-preconditions.ts` — deleted formatTomanFa, updated call and doc comment
- `apps/bazaar/app/api/invoices/[id]/payments/route.ts` — 1 message with 2 amounts
- `apps/bazaar/app/api/purchase-invoices/[id]/route.ts` — 2 messages (PATCH and DELETE)
- `apps/bazaar/app/api/payments-out/route.ts` — 2 messages (OVERPAY_INVOICE, OVERPAY_EXPENSE)
- `apps/bazaar/app/api/payments-out/[id]/route.ts` — 2 messages (OVERPAY_INVOICE, OVERPAY_EXPENSE)

### Code commit

`e98db549` — 6 files changed, 41 insertions(+), 33 deletions(-)

## Acceptance testing

Running now...
