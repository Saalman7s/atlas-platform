# Card 05 — ریال در صندوق، فاکتور و برگه‌های چاپی — verify results

**Commit:** `70797040` — 14 files, `+130 / −66`.
`git show --name-only 70797040` → exactly my three owned trees, nothing foreign.
Carve-out honoured: `pos/hooks/use-card-payment.ts` was never opened (card 13's).

## Sweep item 1 — survey re-measured 1405/08/12 (post phase-19 merge)
```
cd apps/bazaar && grep -rn "formatToman\|parseTomanInput\|تومان" \
  "app/(protected)/pos" "app/(protected)/invoices" "app/(protected)/barcode-assign"
```
**Before: 57 hits / 13 files.** The card's 13-file list is correct byte for byte — no
drift from card 25, phase-19 or any sibling. `'use client'` audit: **12 of the 13 are
client components** (the card's "all but the receipt" assumption confirmed), and the one
that is not is `invoices/[id]/receipt/receipt-content.tsx`, exactly as the card said.

**After: 6 hits, all of them `//` comments that explain the toman *setting*** (e.g. «زیر
«نمایش تومان» عددِ تایپ‌شده ریال خوانده می‌شد»). Zero `formatToman` /
`parseTomanInput`, zero «تومان» in markup, labels, placeholders, `aria-label`s or toasts.

## What each site got (sweep items 2–5)

| surface | form | why |
|---|---|---|
| `pos/page.tsx` · `pos-totals` · `cart-items` · `payment-dialog` · `sponsor-panel` · `card-reader-panel` · `barcode-scanner-input` | `useMoney()` → `fmt` | client, SCREEN |
| `invoices/components/invoice-list.tsx` | `useMoney()` ×2 | see item 3 below |
| `barcode-assign/{assign-panel,queue-list}` | `useMoney()` → `fmt` | client, SCREEN |
| 🖨 `invoices/[id]/receipt/receipt-content.tsx` | `resolveMoneyDisplay(settings, 'PRINT')` + local `fmt` | non-client, already receives `StoreSettings` — **not** converted to a client component |
| 🖨 `barcode-assign/print/page.tsx` | `useMoney('PRINT')` | it *is* `'use client'` (see finding 1) |

**Exactly two `'PRINT'` call sites exist in the app and both are in this commit**
(`grep -rn "'PRINT'" app lib` → only these two + `display.ts`'s own doc/table). Nothing
else in my tree asks for anything but the `'SCREEN'` default.

**Sweep item 3 (`ColumnDef[]`) — `invoice-list.tsx`, two different outcomes in one file:**
- `columns` was **already built inside** `InvoiceList()` (line 108 of the pre-edit file,
  not module scope), so the hook reaches the cells directly — **no `useMemo` and no
  `makeColumns(fmt)` factory was needed or added.** This is outcome ۱ minus the refactor.
- `PaymentBadge` is a module-scope leaf cell renderer → **it calls `useMoney()` itself**
  (outcome ۳). Its `ناقص — … مانده` badge is the only money string outside `columns`.

**Sweep item 7:** one unit comment, `pos/hooks/use-pos.ts:66`, «… کل فاکتور، تومان» →
«… کل فاکتور، ریال». Also `receipt-content.tsx`'s «qty × 0 تومان» → «qty × 0 ریال».

**Sweep item 8:** `git show 70797040 | grep -E "^\+.*(\* *10|/ *10)"` → **none.** No
number, threshold or payload changed anywhere in the diff.

## 🔴 Finding 1 — both print surfaces are client-rendered, and `lib/store-settings.ts` says they are not

`lib/store-settings.ts` (card 04) claims, in the doc comment on
`displayTomanInsteadOfRial`, that the rial default is harmless because «سطح‌های تومان
(فیش و لیبل) server-rendered‌اند و از StoreSettings که به‌عنوان prop فرستاده می‌شود
می‌خوانند — هرگز از این پیش‌فرض کلاینت نمی‌خوانند». **Measured: that is false for both.**

- `invoices/[id]/receipt/page.tsx` renders `<ReceiptView invoiceId={id} />` and nothing
  else; `receipt-view.tsx:2` is `'use client'` and gets `settings` from
  `useStoreSettings()` (its line 46) — i.e. from the **client provider**, whose value is
  `DEFAULT_STORE_SETTINGS` (rial) until the `/api/settings` query resolves.
- `barcode-assign/print/page.tsx:3` is `'use client'` outright.

So on both printed surfaces there was a real window in which an org set to تومان would
render — and **print** — rial amounts, ten times the number the operator expects, with no
indication anything was loading. That is precisely the «silently does nothing» failure the
card warns about, arriving by a different route than the one it anticipated.

**Fixed inside my own paths, in both files:** the printable body and the «چاپ» button now
wait on the settings query as well as on their own data —
`const { settings, isLoading: isSettingsLoading } = useStoreSettings()`, then
`{isLoading || isSettingsLoading ? <در حال بارگذاری…> : …}` and
`disabled={… || isSettingsLoading …}`. This cost one extra file,
`invoices/[id]/receipt/receipt-view.tsx` (my tree, no money strings of its own, so it is
not on the card's 13-file list — it is the 14th file in the commit).

**Left for another card:** the wrong sentence in
`packages/.../apps/bazaar/lib/store-settings.ts` is **card 04's path, not mine** — I did
not edit it. Someone should correct it, or the next session will re-reason from it.

## 🔴 Finding 2 — three money **inputs** in my tree were parsed with raw `parseInt`

The card names `payment-dialog.tsx`'s cash field. There were three, all of which would
have under-recorded by 10× the moment «نمایش تومان» is switched on, and none of which
appear in the pack's «۱۴ فیلد ورودی در کارت‌های ۰۶/۰۷/۱۰» inventory:

1. `payment-dialog.tsx:100` — `toNum = (s) => parseInt(s.replace(/[^\d]/g,''),10) || 0`,
   the split-payment amount. → `parseMoneyInput(s) ?? 0`.
2. `pos/page.tsx:138` — `manualDiscountValue = … parseInt(manualDiscount||'0',10) || 0`,
   the manager's invoice-level discount, which goes straight into
   `computeCartTotals(..., manualDiscountValue)` **and** into the API body as
   `discount:`. → `parseMoneyInput(manualDiscount) ?? 0`.
3. `pos/page.tsx:201` — resuming a draft did `setManualDiscount(String(invoice.discount))`,
   i.e. it pushed a **stored rial** number into a field that is read back in the *display*
   unit. Under toman that is the exact ×۱۰-per-round-trip bug the manager flagged mid-card.
   → `moneyInputValue(invoice.discount)` (card 03b's helper, committed as `7b97edb8`
   before my commit, so no missing-name tsc error ever materialised).

Both input fields additionally got, per the pack:
- **OQ-9 = ب** — the rial-equivalent hint under the field, from the hook's
  `rialEquivalentHint(parseMoneyInput(raw))`; renders nothing under rial. In `pos-totals`
  it is its own `justify-end` row (`data-testid="pos-manual-discount-rial-hint"`) so no
  existing markup had to be restructured; in `payment-dialog` it is a `<p>` per split row.
- **NQ-3 = الف** — `step={display.unit === 'TOMAN' ? 0.1 : 1}` on both `type="number"`
  inputs. Without it the browser's own step validation rejects «۱۲۳۴٫۵», so the decimal
  that card 03 made parseable would have been untypeable.
- `payment-dialog`'s amount placeholder is now `` `مبلغ (${unitLabel})` `` — assembled from
  the hook, per sweep item 6's "better" branch. A POS cash field should name its unit.

## Width check the card asked for (receipt column and label box)

Narrowest receipt column is **80mm** — `DEFAULT_COLUMN_WIDTH_MM`, used when
`columnWidthMm` is `null`, i.e. the A5/A4 templates. The only `status: 'ready'` template,
`thermal-8in`, is **195mm** (`lib/receipt/templates.ts:15`), so it is not the constraint.
At 80mm / `text-xs` / `font-mono` the budget is ≈ **42 characters** (302px ÷ 7.2px).

Measured rendered lengths of the worst row shape (`qty × unitPrice` … `lineTotal`):

| unit price (rial) | ریال | تومان |
|---|---|---|
| ۱٬۲۳۴٬۵۰۰ | 34 | **33** |
| ۱۲٬۳۴۵٬۶۷۰ | 36 | 36 |
| ۱۲۳٬۴۵۶٬۷۸۰ | 39 | **38** |
| ۱٬۲۳۴٬۵۶۷٬۸۹۰ | **42** | **41** |

**The card's premise is inverted: toman is never wider than rial here, and is usually one
character narrower.** `÷۱۰` removes a digit (and sometimes a thousands separator), which
more than pays for «تومان» being one glyph longer than «ریال» *and* for the `٫۵`. The only
construction where toman wins is one that both keeps the digit count and adds the decimal
(`۹۹٬۹۹۹٬۹۹۹٬۹۹۵ ریال` 32 → `۹٬۹۹۹٬۹۹۹٬۹۹۹٫۵ تومان` 34) — ten billion toman on one
receipt line, not a bazaar amount. The binding case is **rial at 42/42**, and that width
arrived with **card 03** appending the «ریال» label to the legacy wrapper, not with this
card. The container carries `overflowWrap: 'break-word'`, so even past the budget the
failure mode is a wrapped line, not clipped digits. **No layout byte was changed** —
sweep item 9 intact.

Label sheet: A4, 8mm margin, `grid-cols-3`, `gap-2`, `p-2` ⇒ ≈ 59mm of content per label
≈ 31 chars. The widest price string in either unit is ~19 chars. The thing that wraps in
that box is the product **name**, which this card does not touch.

## Acceptance (sweep item 12)

```
grep -rn "formatToman\|parseTomanInput\|تومان" <my three trees>   # 57 → 6, all justified comments
cd apps/bazaar && npx tsc --noEmit
cd apps/bazaar && npx eslint <14 changed files>
cd apps/bazaar && npx vitest run lib
```
- **tsc: pass** — single line of output, `lib/sponsor/import-roster.ts(21,31)
  TS2307 @atlas/excel-import`, the one pre-existing error the pack names. No new errors.
- **eslint: 0 errors.** One pre-existing warning, `invoice-list.tsx:244`
  `react-hooks/incompatible-library` on `useReactTable()` — untouched code, present before
  this card.
- **vitest `lib/money lib/pricing`: 11 files / 133 tests passed.** Full `lib` run is
  13 files failing, **all** of them DB-backed and all failing on
  `BAZAAR_DATABASE_URL لازم است` / `PrismaClientKnownRequestError` — the verify DB is
  card 16's and I am forbidden to create or write one. None are in my paths and none are
  money-display tests. No test in my tree asserted a Persian unit string (sweep item 10
  had nothing to do).
- No browser test, per the standing rule — card 17 row ۴ observes the two `'PRINT'`
  surfaces live.
- Sweep item 11: no `Prisma.Decimal` and no string/object money value reached any of the
  14 files; everything arrived as `number`, as cards 01b/01c promise.

## Deviations

1. **One extra file beyond the card's 13** — `invoices/[id]/receipt/receipt-view.tsx`, for
   finding 1. In my tree, no money strings, no layout change.
2. **Three input parse sites fixed that the card did not name** (finding 2). All in my
   tree. These are display-edge conversions sanctioned by PACK §«۴», not the `*10` that
   sweep item 8 forbids — no literal `10` appears anywhere in the diff.
3. `pos-totals.tsx` and `payment-dialog.tsx` each gained a `step` attribute and a hint
   row — small markup additions, no existing markup reflowed or reordered.
