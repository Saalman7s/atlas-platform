# Card 09 — ریال در گزارش‌ها، داشبورد و مشتریان — verify results

**status:** pass
**commit:** `8a8cee93` — 19 files, +152 / −85

## Survey — re-measured 1405/08/12 (post phase-19 merge, post cards 03/13/15)

```
cd apps/bazaar
grep -rn "formatToman\|parseTomanInput\|تومان" \
  "app/(protected)/reports" "app/(protected)/dashboard" "app/(protected)/customers" \
  components/reports/period-pl-breakdown.tsx
```

| | before | after |
|---|---|---|
| hits | **46** | **1** (a justified comment, below) |
| files | **18** | 1 |

The card's 18-file list matches the measurement **exactly** (8 reports + 4 dashboard +
5 customers + 1 shared component), and every line number the card cites still held.
`components/reports/report-table.tsx` returns **0 hits** — already `formatRial`-based,
not touched (the card's red line, OQ-13 = الف).

The one remaining hit is `customers/demo-data.ts:83`, inside the comment I added to
`roundTo` explaining that the ۵۰٬۰۰۰ step was a **toman** step and therefore had to be
scaled too. That is the word «تومان» describing the pre-migration unit in an explanatory
note, which is what sweep item 7 wants kept visible — not a label a user ever sees.

## Per-file decision table

| file | client? | how | note |
|---|---|---|---|
| `reports/page.tsx` | ✅ | `useMoney()` in body | 1 call |
| `reports/components/kpi-cards.tsx` | ✅ | `useMoney()`, `items` array closes over `fmt` | 3 calls; array already built in body |
| `reports/components/top-products-table.tsx` | ✅ | `useMoney()` | 1 |
| `reports/components/category-breakdown-table.tsx` | ✅ | `useMoney()` | 1 |
| `reports/components/payment-breakdown-table.tsx` | ✅ | `useMoney()` | 1 |
| `reports/components/supplier-breakdown-table.tsx` | ✅ | `useMoney()` | 2 |
| `reports/components/sponsor-status-table.tsx` | ✅ | `useMoney()` | 2 |
| `reports/components/daily-trend-chart.tsx` | ✅ | `useMoney()` | **beyond the card** — see below |
| `reports/financial-statements/page.tsx` | ❌ server | explicit `formatMoney(x, display)`, `display` passed as prop to `LineItems` | 4 calls + narrow 2-column settings read; `'SCREEN'` |
| `dashboard/components/cash-flow-card.tsx` | ✅ | `fmt` captured in body, closed over by the chart `formatter` callback | 1 |
| `dashboard/components/revenue-expense-chart.tsx` | ✅ | same capture; feeds both the tooltip `formatter` and the legend labels | 2 |
| `dashboard/components/top-debtors-card.tsx` | ✅ | `useMoney()` | 1 |
| `dashboard/components/upcoming-cheques-card.tsx` | ✅ | `useMoney()` | 1 |
| `customers/components/customer-list.tsx` | ✅ | `useMoney()`; `columns` array already built in the component body (the in-file precedent sweep item 3 names) — **no `makeColumns` factory, no new `useMemo`** | 2 (desktop cell + mobile card) |
| `customers/components/customers-kpi.tsx` | ✅ | `useMoney()`, `items` array in body | 3 |
| `customers/components/balance-badge.tsx` | ❌ → **added `'use client'`** | `useMoney()` | 1; justification below |
| `customers/types.ts` | — | two `// تومان` → `// ریال` | sweep item 7 |
| `customers/demo-data.ts` | — | OQ-12 = الف, ×۱۰ | 30 literals, below |
| `components/reports/period-pl-breakdown.tsx` | ✅ | `useMoney()`; `lines: PLLine[]` already built in the body | 1 |

**`ColumnDef[]` outcome (sweep item 3): zero sites needed restructuring.** The only
`ColumnDef[]` in my tree is `customer-list.tsx`'s, and it is already constructed inside
the component, so the hook result is in scope and the array closes over it. Same for
`kpi-cards`/`customers-kpi`'s `items` and `period-pl-breakdown`'s `lines`. Nothing was
hoisted, nothing was wrapped in a factory, nothing was memoised that was not memoised
before.

## The two non-client callers

**`reports/financial-statements/page.tsx` — explicit form, `'SCREEN'`.** It is a server
component with no `StoreSettings` anywhere in reach, so it has to read the setting
itself. I read **only the two columns `resolveMoneyDisplay` consumes**, not
`STORE_SETTINGS_SELECT`/`toStoreSettings`:

```ts
const org = organizationId
  ? await db.organization.findUnique({
      where: { id: organizationId },
      select: { displayTomanInsteadOfRial: true, tomanDisplayScope: true },
    })
  : null
const display = resolveMoneyDisplay(org ?? DEFAULT_STORE_SETTINGS, 'SCREEN')
```

`MoneyDisplaySettings` is structurally exactly those two fields, so this is type-checked,
not cast. The `?? DEFAULT_STORE_SETTINGS` fallback reuses the server default (ریال)
rather than re-typing a literal, so an unknown org can never render a unit that
disagrees with the rest of the app. `'SCREEN'`, not `'PRINT'` — OQ-5 = الف closed the
print list at card 05's two surfaces.

**`customers/components/balance-badge.tsx` — `'use client'` + hook. One of the two
options, not both.** Both of its call sites are in `customers/components/customer-list.tsx`,
which is itself `'use client'`, so the badge is never server-rendered and the directive
creates **no new client boundary** — it only unlocks the hook. The prop alternative would
make every future caller thread a display-only prop through to get the unit right, and
forgetting it would be a silent wrong-unit bug rather than a type error (the prop would
have to be optional to avoid breaking callers, which is exactly the failure mode PACK §۴
warns about). The file's header comment records this reasoning and the fact that PACK §۴
counts it among the three non-client callers.

## `customers/demo-data.ts` — OQ-12 = الف

**30 money literals scaled ×۱۰:**
- **25 `basket:` values** (the hand-picked per-customer median basket, lines 131–157).
- **5 rounding-step literals `50_000` → `500_000`** — one in `buildInvoices`
  (`roundTo(spec.basket * (0.55 + rand()), 50_000)`) and four in `paidFor`.

The step had to move with the figures, and this is the one judgement in the file.
`roundTo(v, s) = max(s, round(v/s)·s)`, so scaling **both** gives exactly `10×` the old
result for every invoice; leaving the step at `50_000` would have given *approximately*
10× with different low-order digits, and because every customer's `balance`,
`balanceState` and `DemoInvoiceStatus` are **derived** from those amounts, the demo's
debtor/creditor/settled mix could have shifted. Scaling the step keeps the demo
byte-for-byte the same story in a new unit. A comment on `roundTo` records why.

Plus one unit comment: `/** میانهٔ سبد خرید به تومان … */` → `… به ریال …`.

`git diff --numstat` on the file: **35 insertions / 32 deletions** — accounted for
exactly (25 spec lines + 1 comment line + 4 `paidFor` lines + 1 `buildInvoices` line
changed, and the `roundTo` docblock grew 1 line → 4).

No other number in the file moved: the PRNG seed `0x5eed_0000 + specIndex * 7919`, the
`1000 + index` invoice numbering, `invoices:` counts, `firstDaysAgo`/`lastDaysAgo`, and
the behaviour ratios (`0.4`, `0.35`, `0.8`, `0.3`, `0.55`, `0.12`) are not money.

## Beyond the card (sweep item 3 / item 6 judgement)

**`reports/components/daily-trend-chart.tsx` is a 19th file, inside my owned path, that
the card's grep could not see** — it formats money *with no formatter at all*:
`<ChartTooltip content={<ChartTooltipContent />} />` over `dataKey="amount"`. So it had
no «تومان» to match, and today it renders a bare number with no unit. After this phase
that bare number is **rial**, sitting on the same page as KPI tiles that say ریال — and
under «نمایش تومان / WHOLE_APP» the tiles would say تومان while this tooltip still showed
the rial figure. I gave it the same `formatter={(v) => fmt(Number(v))}` its two sibling
charts in this card use. Flagging it explicitly because it is a behaviour change the card
did not ask for; it is a two-line diff and trivially revertible if the manager disagrees.

**Correction to the card's framing:** the card says
`dashboard/components/revenue-expense-chart.tsx` "formats money in **axis ticks and
tooltips**". There is **no money axis tick anywhere in my tree** —
`grep -rn "tickFormatter\|YAxis" app/(protected)/{reports,dashboard,customers}` returns
nothing; all three charts use `<XAxis dataKey="label">` (a date or a category) and have
no `YAxis` at all. So the "longer unit label changes an axis tick's width" risk the card
raises does not exist here. The tile-reflow risk in `kpi-cards`/`customers-kpi` is real
but unchanged in kind: those tiles already render `font-mono text-lg` amounts of
arbitrary length and the ریال string is one character shorter than تومان; the toman
decimal digit (`٫۵`) adds at most two characters to an already variable-width value in a
`flex flex-col` tile, which grows downward, not sideways. Nothing was restyled.

## Card-01c contract (sweep item 11)

No `Prisma.Decimal` reached any of these components — every amount arrived as a plain
`number` and no `Number()` coercion was added anywhere. `reports/**` amounts come from
`lib/reports/compute-gross-profit.ts` via the `/api/reports/summary` JSON payload, and
`period-pl-breakdown.tsx` only *renders* `lib/periods/period-pl.ts`'s seven terms — that
file was not opened for writing and not recomputed, per the card's red line.

## Acceptance

```
cd apps/bazaar
grep -rn "formatToman\|parseTomanInput\|تومان" "app/(protected)/reports" \
  "app/(protected)/dashboard" "app/(protected)/customers" \
  components/reports/period-pl-breakdown.tsx
```
→ **46 → 1**, the justified `demo-data.ts:83` comment.

```
cd apps/bazaar && npx tsc --noEmit
```
→ **one error, not mine and not the usual one:**
`lib/accounting/journal/balance.ts(36,1): error TS1128: Declaration or statement expected.`
That is card 12's file (`formatRial(bigint)` duplicate deletion) mid-edit by a parallel
session — a syntax error, uncommitted, in a path card 09 does not own. Zero errors in any
of my 19 files. Note for the manager: the phase's standing pre-existing error
(`lib/sponsor/import-roster.ts:21`) **no longer appears** — something upstream fixed or
typed `@atlas/excel-import`, so the "one pre-existing error" baseline in PACK
§«Execution environment» is now stale.

```
cd apps/bazaar && npx eslint "app/(protected)/reports" "app/(protected)/dashboard" \
  "app/(protected)/customers" components/reports/period-pl-breakdown.tsx
```
→ **0 errors, 1 warning.** The warning is `react-hooks/incompatible-library` on
`customer-list.tsx:193`'s `useReactTable(...)` call — a line I did not touch. Confirmed
pre-existing and app-wide: `npx eslint "app/(protected)/suppliers/components/supplier-list.tsx"`
(not my file) reports the identical warning.

```
cd apps/bazaar && npx vitest run lib/money components/reports
```
→ **4 files, 54 tests, all passed.** No test in the repo references any of my 19 files
(`components/reports/report-table.test.tsx` covers `report-table.tsx`, which is the one
file in my tree the card forbids touching, and it is untouched and still green). Nothing
in `lib/**` was edited by this card, and no test asserted a Persian money string or a
demo-data figure, so sweep item 10 had nothing to update.

No browser test — standing rule; one integrated pass at pack end (card 17).

## Nothing left for another card

No change was needed outside my paths. `lib/periods/period-pl.ts` and
`components/reports/report-table.tsx` were read-only, as the card requires.
