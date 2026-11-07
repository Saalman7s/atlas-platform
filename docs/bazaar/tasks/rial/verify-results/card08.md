# Card 08 — verify results

**Commits:** `089e13d0` (the sweep — 18 files, +178/−120) · `de3a7d9c` (manager correction,
1 file — the controlled money input now uses card 03b's `moneyInputValue`).
`git show --name-only` on each confirmed exactly my own files, nothing foreign (siblings had
~40 other files dirty in this shared worktree at the time; staged and committed with an
explicit pathspec both times).

## Manager correction, mid-card — card 03b's `moneyInputValue`

The manager's note landed after `089e13d0`: a controlled money `<input>` must not pair
`value={rial.toLocaleString(...)}` with `onChange={parseMoneyInput(...)}`, and card 03b is
adding `moneyInputValue(rial)` to `useMoney()` as `parseMoneyInput`'s round-trip partner.

**One input in this card is controlled** — `CapitalMove.amount` in
`stakeholders/components/capital-ledger-sheet.tsx`. It now reads
`value={moneyInputValue(amount)}`; the local `amountShown` derivation I had written
(improvement 2 below) is gone, and I did **not** write a replacement helper.

The other three money inputs keep the user's **typed string** in state
(`value={cash}` / `value={counted}` / `value={ceilingPerPerson}`) and only convert to rial
on read, so they never echo a rial number back into the field and do not need the helper.
That is why only one file changed.

🔴 **Card 03b had not committed when I typechecked** (`grep moneyInputValue hooks/use-money.ts`
→ 0). As the manager predicted, `tsc` reports exactly one error in my paths:
`capital-ledger-sheet.tsx(63,46): error TS2339: Property 'moneyInputValue' does not exist`.
Three sibling files are waiting on the same name (`pos/page.tsx:82`,
`products/components/product-form-sheet.tsx:80`,
`products/hypermarket-quick-add/components/quick-add-panel.tsx:54`), so this clears for all
four the moment 03b lands. eslint on the amended file: clean.

## Survey — re-measured 1405/08/12, post phase-19 merge and post cards 03/07/09/10/13/15

```bash
cd apps/bazaar && grep -rn "formatToman\|parseTomanInput\|تومان" \
  "app/(protected)/periods" "app/(protected)/stakeholders" "app/(protected)/sponsors" \
  "app/(protected)/production" "app/(protected)/returns" "app/(protected)/shifts"
```
**Before: 72 hits / 18 files** — exactly the card's measured set, **no drift**. The card's
per-file list was correct file-for-file; only line numbers had shifted.

| domain | hits before | hits after |
|---|---|---|
| periods | 14 | 0 |
| stakeholders | 8 | 1 (comment) |
| sponsors | 3 | 1 (comment) |
| production | 19 | 0 |
| returns | 13 | 0 |
| shifts | 15 | 1 (comment) |
| **total** | **72** | **3** |

The three survivors are comments I wrote, each of which *names the setting* «نمایش تومان»
and so has to contain the word: `capital-ledger-sheet.tsx:78`,
`agreement-form-sheet.tsx:26`, `open-shift-dialog.tsx:19`. Zero `formatToman` /
`parseTomanInput` identifiers remain (`grep -c` → 0 in all six trees).

All **17** `.tsx` files carry `'use client'` — six of them declare it *after* the Persian
header comment, so a `head -3` check misses them; I verified each individually. ⇒ **this
card has zero explicit-argument (`resolveMoneyDisplay`) call sites**, consistent with sweep
item 4 (all three app-wide non-client callers belong to cards 05/09). The 18th file,
`production/types.ts`, is a unit comment only.

## ColumnDef decision — sweep item 3

`grep -rn ColumnDef` over the six trees → exactly **two** arrays:

| site | money cells | outcome |
|---|---|---|
| `returns/components/return-list.tsx:22` | 1 (`totalAmount`) | **moved into a `useMemo` inside the component** — item 3's preferred outcome |
| `periods/components/period-list.tsx:47` | 0 | already a `useMemo`; has no money hits at all ⇒ untouched |

Neither the `makeColumns(fmt)` factory nor the leaf-cell-calls-the-hook outcome was needed.
In-tree precedent for the shape used: `periods/components/period-list.tsx:47` (my own tree)
and `products/components/product-list.tsx:91`. Dependency array is `[fmt]`; `useMoney`
returns fresh closures each render so this does not actually memoize, but it is the only
lint-clean option (`[display.unit]` would trip `react-hooks/exhaustive-deps`) and it is
strictly no worse than the module-scope array for correctness.

## Surface: `'SCREEN'` everywhere, including `shift-report.tsx`

`useMoney()` with no argument in all 17 files. `shifts/components/shift-report.tsx` carries
an explicit three-line comment recording *why* it is `'SCREEN'` despite being printed —
OQ-5 = الف closed the print list at two surfaces, both card 05's. No `'PRINT'` anywhere in
this card.

## The two tables the card flagged

- **`profit-distribution-table.tsx`** — all five money columns (`weightedCapital`,
  `managementAmount`, `capitalAmount`, `total`, `lossRecoveryAmount`) plus the derived
  `payable` and the `Σ` badge now route through one `fmt`. **No arithmetic touched**: the
  `sumTotal === netProfit` equality badge, the `hasLossRecovery` gate and the `−` prefix on
  loss recovery are byte-identical. They sum in both units by PACK §«۵». No card-03 defect
  found.
- **`valuation-snapshot-sheet.tsx`** — `line.unitCost === null ? '—' : fmt(line.unitCost)`
  **kept verbatim**. `fmt(null)` would also render `'—'`, but the explicit guard is the thing
  phase-19 card 04b/19e proved, so it stays as the intent-carrying form rather than relying
  on a formatter default.

## Closed periods

No badge, no note, no asterisk added anywhere under `periods/**` (OQ-2 = الف; ۰۴ rejected
the «بازمحاسبه‌نشده» variant). Nothing in the diff distinguishes a closed period's figures
from an open one's.

## Improvements beyond the card (all inside my own paths)

1. 🔴 **Four money *inputs*, not two.** The card named `open-shift-dialog` and
   `close-shift-dialog`. The survey found two more in my paths that write a rial column from
   a raw parse and would have stored **10× short** the morning someone turns toman display
   on:
   - `stakeholders/components/capital-ledger-sheet.tsx` — `CapitalMove.amount`, was
     `parseTomanInput(...)`
   - `sponsors/components/agreement-form-sheet.tsx` — `SponsorAgreement.ceilingPerPerson`,
     was a bare `Number(ceilingPerPerson)` with **no parser at all**. The card scoped this
     file to a label change only.

   All four now go through the hook's `parseMoneyInput` and carry `rialEquivalentHint`
   below the field (OQ-9 = ب). Under `RIAL` — the default for every install after NQ-2 = ج —
   `parseMoneyInput` on a digits-only string is byte-for-byte the old `parseInt`/`Number`,
   so nothing changes today; the guard only matters once the setting flips.
2. **The controlled-input round-trip bug in `capital-ledger-sheet`** — found independently,
   then handed to the right owner. That field is *controlled* off the stored rial number
   (`value={amount.toLocaleString(...)}`), so parsing input as toman while echoing rial back
   would have multiplied the field by ten on every keystroke. I first fixed it with a local
   derivation in `089e13d0`; the manager's note arrived next and pointed at card 03b's
   `moneyInputValue`, so `de3a7d9c` replaced my local version with the shared helper. The
   diff therefore now contains **no `/ 10` and no digit change at all**. The other three
   inputs keep their raw typed string in state and were never exposed to this.
3. **Unit labels come from `unitLabel`, not a literal.** All four input labels read
   `({unitLabel})`, so they follow the setting instead of asserting a unit (item 6's
   "or better" branch).
4. **Dropped nine duplicated `تومان` literals that sat next to a formatter call.**
   `formatMoney` appends the unit itself, so `` `${formatToman(x)} تومان` `` would have
   rendered «۱۲٬۳۴۵ ریال تومان». Affected `production-detail.tsx` (×5) and
   `production-form.tsx` (×4). Four now-redundant template literals in `production-detail`
   collapsed to `value={fmt(x)}` in the same edit.
5. **`production/types.ts`** — the «هیچ `Decimal` ای در مرز API نیست» claim is preserved and
   now says *why* it is still true (card 01b's read boundary), instead of just asserting it
   next to a stale `Int`/تومان description.

## Deviations

- `agreement-form-sheet.tsx` got a parser and a hint, not just the label the card scoped it
  to — see improvement 1. Nothing else in the card was skipped or reinterpreted.
- Sweep item 8 honoured strictly: **no digit in the final diff changed.** Audited with
  `git show 089e13d0 -U0 | grep '^[+-]' | grep '[0-9]'`, read line by line; the one `/ 10`
  that audit found was improvement 2's display division, and `de3a7d9c` removed even that in
  favour of card 03b's helper.

## Acceptance

```bash
grep -rn "formatToman\|parseTomanInput\|تومان" <six trees>   # 72 → 3 (justified comments)
cd apps/bazaar && npx eslint <18 files>
cd apps/bazaar && npx tsc --noEmit
cd apps/bazaar && npx vitest run lib
```

- **eslint → no new findings.** Three problems reported, all three **proven pre-existing**:
  I extracted each file's `HEAD~1` version into a scratch dir and linted it, and got the
  same rule at the same site with line numbers shifted only by the hook line I added —
  `production-form.tsx` `react-hooks/set-state-in-effect` (162→164, error),
  `return-form.tsx` `exhaustive-deps` (95→96, warning), `return-list.tsx`
  `react-hooks/incompatible-library` on `useReactTable` (78→85, warning). Scratch dir
  removed. The other 15 files are clean.
- **`tsc --noEmit`, run twice.** After `089e13d0`: one error, and not the usual one —
  `lib/accounting/journal/balance.ts(36,1): error TS1128`, a syntax error in a sibling's
  live in-flight edit. **Zero errors in my 18 files.** After `de3a7d9c` (that sibling having
  since landed): the pre-existing `lib/sponsor/import-roster.ts:21` is back, plus the four
  `moneyInputValue` errors waiting on card 03b (one of them mine, by the manager's
  instruction) and two more in siblings' files —
  `purchases/components/purchase-detail.tsx(421,56): Cannot find name 'fmt'` and
  `app/api/invoices/[id]/payments/route.ts(95,41)` passing a nullable settings object to
  `MoneyDisplaySettings`. **Neither is mine; both are worth the manager's attention** — the
  first looks like a half-applied sweep edit in card 07's paths.
- **`vitest run lib` → 554 passed / 4 failed / 15 files failed to load.** My commit touches
  **no file under `lib/`**, so none of these can be mine. Causes, for the record:
  `BAZAAR_DATABASE_URL لازم است` on the DB-backed suites (environment, not code), the
  `balance.ts` syntax error above, a transform failure in `lib/costing/expense-lines.test.ts`,
  and `lib/periods/reopen-preconditions.test.ts` asserting the string `'تومان'` in a warning
  whose source (`lib/periods/reopen-preconditions.ts`) a sibling has already changed to ریال
  without updating the expectation — **that is sweep item 10 work in another card's paths.**
- **No browser test** (standing rule; card 17 does the integrated pass).

## Left for other cards / outside my paths

1. **`apps/bazaar/components/expense-lines-editor.tsx`** — not mine (shared with
   `purchases/components/purchase-form.tsx`), and `production-form.tsx` renders it with
   `baseAmount={inputsTotal}`. It had no `تومان`/`formatToman` hit so it is outside every
   sweep card's grep, **but it edits expense-line `amount` values** — worth one grep by
   whoever owns `apps/bazaar/components/**` to confirm its money input is unit-aware.
2. **`lib/periods/reopen-preconditions.test.ts:100`** asserts `'تومان'` and currently fails
   — sweep item 10 for the card that owns `lib/periods/**`.
3. **Two hard-coded money defaults in my paths I deliberately did not touch**, because item 8
   forbids it and my card is not one of its two named exceptions — they look like OQ-4 = الف
   («همه ×۱۰ — ستون‌ها و **پیش‌فرض‌های کد**») gaps that card 15's
   `DEFAULT_SELL_PRICING_SETTINGS` list did not cover:
   - `agreement-form-sheet.tsx:19` — `useState('5000000')`, the default sponsor ceiling per
     person. Pre-migration this meant 5,000,000 **تومان**; the field is now rial, so the
     pre-filled default is a tenth of the figure ۰۴ has been using.
   - `open-shift-dialog.tsx` / `close-shift-dialog.tsx` — `step="1000"` on the cash inputs,
     and `agreement-form-sheet.tsx` `step={100000}`. Spinner granularity only, no stored
     value, but 1000 rial = 100 toman is a finer step than an operator wants.

   **Both need a one-line decision from the manager or ۰۴, not a worker's guess.**
