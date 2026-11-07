# Card 03b — verify results

**Commit:** `7b97edb8`

## Files touched (card paths only)
- `apps/bazaar/lib/money/display.ts` — added `formatMoneyInputValue(rial, display)`; extended `parseMoneyInput`'s `RIAL` branch to recognize a leading `-` sign (see "Deviations & improvements")
- `apps/bazaar/lib/money/display.test.ts` — added `formatMoneyInputValue` suite
- `apps/bazaar/hooks/use-money.ts` — exposed `moneyInputValue(rial)` bound to the hook's display

`git show --name-only HEAD` confirmed exactly these three files landed, nothing foreign.

## API
```ts
export function formatMoneyInputValue(rial: number | null | undefined, display: MoneyDisplay): string

// hooks/use-money.ts — added alongside the existing returns
moneyInputValue: (rial: number | null | undefined) => string
```

## Output format chosen (and why)
Plain ASCII digits, no unit label, no thousands grouping:
- `RIAL`: `String(rial)` — e.g. `12345` → `'12345'`, `-12345` → `'-12345'`.
- `TOMAN`: integer arithmetic mirroring `parseMoneyInput`'s own `TOMAN` branch in
  reverse — `intPart = trunc(abs(rial)/10)`, `decDigit = abs(rial) % 10`, joined as
  `"<sign><intPart>.<decDigit>"` and the `.<decDigit>` dropped entirely when it is
  `0` (so `12350` → `'1235'`, not `'1235.0'`; `12345` → `'1234.5'`).

Chosen over a `fa-IR`/grouped rendering (what `formatMoney` uses for *display*)
because `parseMoneyInput` under `TOMAN` only accepts `^(-?)(\d*)(?:\.(\d))?` — one
leading sign, digits, one optional decimal digit — read literally off the regex
rather than guessing a separator and hoping `normalizeNumeral` covers it. This also
matches what a real `<input type="text">` needs: a user editing `1234.5` should not
fight injected `٬`/Persian digits/a trailing unit label on every keystroke.

Integer arithmetic (`trunc`/`%`), not `(rial / 10).toString()`, so the inverse of
`parseMoneyInput`'s own integer math is exact by construction — no float
drift to rely on staying small, same reasoning card 03's report gave for the
parse-side NQ-3 branch.

## Round-trip proof
`parseMoneyInput(formatMoneyInputValue(x, d), d) === x` for every
`x ∈ {0, 10, 12345, 12350, 1_000_000_000, -12345}` × `{RIAL, TOMAN}` (12 cases,
via `it.each`), plus the keystroke case from the card's own bug report: under
`TOMAN`, typing `5` then `0` into an initially-empty field yields `50` rial then
`500` rial (not `50` then `5000`) — because `formatMoneyInputValue(50, TOMAN)`
renders `'5'`, not `'50'`, so the second keystroke's raw text is `'50'` not `'500'`.

## Deviations & improvements
- **`parseMoneyInput`'s `RIAL` branch now accepts a leading `-`.** It previously
  stripped `-` as a non-digit character (`normalized.replace(/[^\d]/g, '')`), so a
  negative rial value (e.g. `AssetDisposal.result`, which `formatMoney`'s own test
  suite already renders with a sign) could never round-trip back through an
  `<input>` shown under `RIAL`. The card's round-trip list included `-12345`
  conditionally ("if negatives are accepted") — card 03's own test for the
  negative case was `TOMAN`-only, so this gap was real, not hypothetical. Fixed
  minimally: detect `-` only via `normalized.trimStart().startsWith('-')`, applied
  *after* the existing all-digits extraction, so every existing unsigned call site
  (330 of them, per card 03's grep) is byte-for-byte unaffected — only a leading
  minus sign changes behavior, and previously that input had no sane interpretation
  (dropped silently) rather than a documented one.
- Not required by the card, but free given the above: `formatMoneyInputValue` and
  `parseMoneyInput` now round-trip negative values under **both** units, not just
  `TOMAN`.
- No separator extension to `parseMoneyInput` was needed — the digits-only output
  for `RIAL` and the `intPart(.decDigit)` output for `TOMAN` already sit inside
  what `parseMoneyInput` accepts without any grouping/locale characters, so NQ-3 =
  الف and `normalizeNumeral` were left untouched.

## Acceptance
```
cd apps/bazaar && npx vitest run lib/money
```
Result: 3 test files, **58 passed** (16 new: 2 null/empty + 2 zero + 6 RIAL
round-trip + 6 TOMAN round-trip + 2 format-shape + 1 keystroke region — card asked
for round-trip × 6 values × 2 units + the keystroke case; delivered that plus the
null/zero/shape checks already required by the "do" section).

```
cd apps/bazaar && npx tsc --noEmit | grep -E "lib/money/display|hooks/use-money"
```
Result: no output — zero errors in owned paths (full run still carries the
pre-existing unrelated error from card 03's report plus drift from other
in-flight cards; none in files this card owns).

```
cd apps/bazaar && npx eslint lib/money/display.ts lib/money/display.test.ts hooks/use-money.ts
```
Result: clean, 0 errors/warnings.

## Needed outside my paths
None — the three call sites already found in the shared worktree
(`pos/page.tsx`, `product-form-sheet.tsx`, `quick-add-panel.tsx`,
`capital-ledger-sheet.tsx`) already call `moneyInputValue(...)` with the exact
name/signature this card fixed; no further coordination needed.
