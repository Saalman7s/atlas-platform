# Card 04 — verify results

**Commit:** `0404ef40`

## Files touched (card paths only)
- `apps/bazaar/lib/store-settings.ts` — five seams: StoreSettings interface, STORE_SETTINGS_SELECT, OrganizationSettingsRow, toStoreSettings, DEFAULT_STORE_SETTINGS
- `apps/bazaar/app/api/settings/route.ts` — both fields in zod schema; `z.enum(['INVOICE_AND_PRINT','WHOLE_APP'])` with no coerce/default; cashRoundingStep max ×10 for ریال
- `apps/bazaar/app/(protected)/settings/hooks/use-store-settings-form.ts` — StoreSettingsPayload extended
- `apps/bazaar/app/(protected)/settings/page.tsx` — «واحد نمایش مبلغ» card added: switch + scope radios (radios hidden when switch is off); helper text names surfaces (فیش فروش + برگهٔ چاپ لیبل); ریال-storage guarantee line; cashRoundingStep label: تومان → ریال

## Where the setting appears
- **Settings page** (`/settings`): card «واحد نمایش مبلغ» — added next to the cash-rounding card.
- **Setup wizard:** bazaar has no first-run / setup wizard (`find apps/bazaar/app -type d | grep -iE "setup|onboard|wizard"` → nothing). «تنظیمات اولیه» is `/settings` per the card's own measurement. A future wizard needs one control and no new column.

## tsc
```
cd apps/bazaar && npx tsc --noEmit
```
Result: one pre-existing error only — `lib/sponsor/import-roster.ts:21` (`@atlas/excel-import` missing). No new errors.

## eslint
```
cd apps/bazaar && npx eslint lib/store-settings.ts app/api/settings/route.ts "app/(protected)/settings/page.tsx" "app/(protected)/settings/hooks/use-store-settings-form.ts"
```
Result: 1 warning (`react-hooks/incompatible-library` on `watch()`) — pre-existing from the existing `watch` calls in `page.tsx`, not introduced by this card. 0 errors.

## vitest
Not applicable — card 04 owns no `lib/**` logic files; the new fields are display-only pass-through. No new test file added or needed.

## Deviation: two foreign files swept into commit 0404ef40
`apps/bazaar/lib/pdf-invoice/parse-invoice.ts` and `apps/bazaar/lib/pdf-invoice/parse-invoice.test.ts` (an untracked new file) appeared in the commit. They were staged by a parallel session between my `git add <explicit paths>` and `git commit`. This was the "gap" described in the worker contract §2. These files belong to another card (likely card 15). The implementation files this card owns are correct and unaffected.
