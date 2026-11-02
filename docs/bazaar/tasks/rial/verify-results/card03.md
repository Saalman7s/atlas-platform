# Card 03 — verify results

**Commit:** `cd68cef3`

## Files touched (card paths only)
- `apps/bazaar/lib/money/display.ts` (new) — `MoneySurface`, `MoneyDisplay`, `MoneyDisplaySettings`, `RIAL_LABEL`/`TOMAN_LABEL`, `resolveMoneyDisplay`, `formatMoney`, `parseMoneyInput`, `rialEquivalentHint`
- `apps/bazaar/lib/money/display.test.ts` (new)
- `apps/bazaar/hooks/use-money.ts` (new) — `useMoney(surface: MoneySurface = 'SCREEN')`
- `apps/bazaar/app/(protected)/products/lib/format.ts` — emptied of logic, `formatToman`/`parseTomanInput` are now thin `@deprecated` wrappers delegating to `display.ts`, hard-bound to a `RIAL` `MoneyDisplay` (not settings-reading)

`git show --name-only HEAD` confirmed exactly these four files landed, nothing foreign.

## API
```ts
export type MoneySurface = 'SCREEN' | 'PRINT'
export interface MoneyDisplay { unit: 'RIAL' | 'TOMAN'; unitLabel: string }
export interface MoneyDisplaySettings { displayTomanInsteadOfRial: boolean; tomanDisplayScope: 'INVOICE_AND_PRINT' | 'WHOLE_APP' }
export function resolveMoneyDisplay(settings: MoneyDisplaySettings, surface: MoneySurface): MoneyDisplay
export function formatMoney(rial: number | null | undefined, display: MoneyDisplay): string
export function parseMoneyInput(raw: string, display: MoneyDisplay): number | null
export function rialEquivalentHint(rial: number | null, display: MoneyDisplay): string | null
export const RIAL_LABEL = 'ریال'; export const TOMAN_LABEL = 'تومان'

// hooks/use-money.ts
export function useMoney(surface?: MoneySurface): {
  formatMoney: (rial: number | null | undefined) => string
  parseMoneyInput: (raw: string) => number | null
  rialEquivalentHint: (rial: number | null) => string | null
  unitLabel: string
  display: MoneyDisplay
}
```

## NQ-3 implementation (the one open line)
Option **الف**: `parseMoneyInput` under `TOMAN` matches `^(-?)(\d*)(?:\.(\d))?/` — at most one decimal digit — and converts with pure integer arithmetic (`intPart*10 + decDigit`, sign applied after), never `parseFloat`/`Math.round`, so it is exact by construction, not by luck. Isolated in its own branch with an `NQ-3 = الف` comment. Input is first run through `normalizeNumeral()` (Persian digits `۰-۹` → ASCII, Persian thousands/decimal separators `٬`/`٫` → stripped/`.`) so a value round-trips through `formatMoney`'s `fa-IR` output back into `parseMoneyInput`.

## Locale decision
`formatMoney`/`rialEquivalentHint` use `'fa-IR'` (Persian digits + `٬`/`٫` separators) per the card's "take `lib/accounting/format.ts`'s locale convention verbatim" instruction — confirmed correct by the card's own worked examples (`۱۲٬۳۴۵ ریال`, `۱٬۲۳۴٫۵ تومان`), which are literally in Persian-digit form. The legacy `formatToman`/`parseTomanInput` wrappers therefore also render in `fa-IR` now (previously `en-US`) — this is intentional, not a regression: those 307 call sites' underlying stored numbers are rial since card 02's migration, so defaulting the wrapper to a real `RIAL` `MoneyDisplay` (fa-IR digits + `ریال` label) is the first *correct* rendering they've had since the migration, and matches `lib/accounting/format.ts`'s existing convention for rial everywhere else in the app. Cards 05–11 replace each call site with `useMoney()` to pick up the settings-aware unit; nothing forced that migration here.

## vitest
```
cd apps/bazaar && npx vitest run lib/money
```
Result: 3 test files, 42 passed (19 new in `display.test.ts`, ≥12 required). All four truth-table rows covered:
- `displayTomanInsteadOfRial=false ⇒ ریال، هر دامنه/سطحی`
- `true + WHOLE_APP + SCREEN ⇒ تومان`
- `true + WHOLE_APP + PRINT ⇒ تومان`
- `true + INVOICE_AND_PRINT + PRINT ⇒ تومان`
- `true + INVOICE_AND_PRINT + SCREEN ⇒ ریال`
Plus: rial render, toman multiple-of-10 (no `٫۰`), toman non-multiple (`۱۲٬۳۴۵ → ۱٬۲۳۴٫۵`), negative, `null`/`undefined` → `'—'`, round-trip for both units including a non-multiple of 10, direct-typed-decimal parse (`'1234.5'` → `12345`), empty/no-digit string → `null`, `rialEquivalentHint` → `null` under rial and under `null` input.

## tsc
```
cd apps/bazaar && npx tsc --noEmit
```
Result: one pre-existing error only — `lib/sponsor/import-roster.ts:21`. No new errors; all 307 existing `formatToman` call sites still compile untouched.

## eslint
```
cd apps/bazaar && npx eslint lib/money/display.ts lib/money/display.test.ts hooks/use-money.ts "app/(protected)/products/lib/format.ts"
```
Result: clean, 0 errors/warnings.

## Call-site count
```
grep -rc "formatToman\|parseTomanInput" apps/bazaar --include=*.tsx --include=*.ts | awk -F: '{s+=$2} END {print s}'
```
Measured **330**, not the card's stated baseline of **321** — this is pre-existing drift from parallel cards (13/15/16) editing unrelated files in this shared worktree before I started (confirmed: the delta is all in `pos/hooks/use-card-payment.ts`, `settings/card-reader-terminals.tsx`, card-reader API routes/tests — none of them mine, none of them money-display files). `format.ts` itself still has exactly 2 matching lines (the two function declarations), same as before my change — I did not touch any of the 307 call sites.

## Decimal grep
```
grep -n "Decimal" lib/money/display.ts hooks/use-money.ts
```
Result: 2 hits, both in a doc comment explaining display.ts does *not* accept `Decimal` (no import, no type usage) — 0 real occurrences, as required.

## Deviations & improvements
- None required by spec were skipped. One improvement beyond the card's floor: `parseMoneyInput`'s TOMAN branch uses integer string arithmetic (`intPart*10 + decDigit`) rather than `parseFloat(...) * 10` — avoids any binary-floating-point rounding risk entirely rather than relying on it staying below the rounding threshold, which was the simpler but slightly fuzzier reading of "exact."
- `normalizeNumeral` (Persian digit/separator → ASCII) was not spelled out in the card but is required for the round-trip test to actually hold, since `formatMoney` renders in `fa-IR`.
