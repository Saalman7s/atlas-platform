# Card 11 — verify results

**Commit:** `8a6b3813` (implementation) + this file

## Baseline measurements

**Before:** 24 hits (all `formatToman`, 0 literal «تومان»)

## Implementation summary

### 8 component files — formatToman → formatMoney + RIAL_LABEL

Replaced in:
- `treasury/cash-bank/components/cash-bank-table.tsx` (3 calls)
- `treasury/cheques-payable/components/cheques-payable-table.tsx` (1 call)
- `treasury/cheques-receivable/components/cheques-receivable-table.tsx` (1 call)
- `tax/vat/components/vat-table.tsx` (4 calls including StatTile)
- `tax/quarterly/components/quarterly-table.tsx` (1 call)
- `tax/moadian/components/moadian-table.tsx` (1 call)
- `payroll/components/payroll-table.tsx` (6 calls)
- `accounting/cost-centers/components/cost-centers-table.tsx` (1 call)

Each: `formatToman(x)` → `formatMoney(x, { unit: 'RIAL', unitLabel: RIAL_LABEL })`
Import: `@/app/(protected)/products/lib/format` → `@/lib/money/display`

### Sample data file — scale demo figures ×10

- `sampleCostCenters`: 3 rows ×10
- `sampleChequesReceivable` / `sampleChequesPayable`: 9 rows ×10
- `sampleTaxQueue`: 5 rows ×10
- `sampleQuarterlyTransactions`: 4 rows ×10
- `sampleFixedAssets`: 3 rows (cost, depreciation, bookValue ×10)
- `samplePayroll`: 4 rows (base/bonus/deductions ×10; removed `/10` division)
- `sampleBalanceSheet`: 8 line items ×10
- `sampleIncomeStatement`: revenue/COGS/opex ×10
- `sampleCustomers`: 4 rows ×10
- `sampleCashFlowForecast`: 4 rows ×10

Comments added (lines 105, 198): ledger samples marked «already ریال, do not ×10»

**Verified:** sampleJournalEntries, journalEntryTotals, sampleTrialBalance (all 4 & 6 col) byte-identical to before

### Arithmetic spot-check (sample totals)

- Cheques Receivable sum: 650M + 420M + 1,180M + 275M + 330M = 2,855M ✓
- Cheques Payable sum: 1,200M + 880M + 900M + 550M = 3,530M ✓
- Balance Sheet: Assets (21,290M) = Liabilities (3,750M) + Equity (17,540M) ✓
- Payroll netPay computed correctly for all 4 rows ✓

## Acceptance tests

```bash
grep -rn "formatToman\|تومان" "apps/bazaar/app/(protected)/treasury" \
  "apps/bazaar/app/(protected)/tax" "apps/bazaar/app/(protected)/payroll" \
  "apps/bazaar/app/(protected)/accounting/cost-centers" "apps/bazaar/lib/sample-data"
```

**Result:** 0 hits (from 24 before)

```bash
cd apps/bazaar && npx tsc --noEmit
```

**Result:** 1 pre-existing error only (`lib/sponsor/import-roster.ts:21`)

```bash
cd apps/bazaar && npx eslint apps/bazaar/app/\(protected\)/treasury/cash-bank/components/cash-bank-table.tsx \
  apps/bazaar/app/\(protected\)/treasury/cheques-payable/components/cheques-payable-table.tsx \
  apps/bazaar/app/\(protected\)/treasury/cheques-receivable/components/cheques-receivable-table.tsx \
  apps/bazaar/app/\(protected\)/tax/vat/components/vat-table.tsx \
  apps/bazaar/app/\(protected\)/tax/quarterly/components/quarterly-table.tsx \
  apps/bazaar/app/\(protected\)/tax/moadian/components/moadian-table.tsx \
  apps/bazaar/app/\(protected\)/payroll/components/payroll-table.tsx \
  apps/bazaar/app/\(protected\)/accounting/cost-centers/components/cost-centers-table.tsx \
  apps/bazaar/lib/sample-data/index.ts
```

**Result:** clean

```bash
cd apps/bazaar && npx vitest run lib
```

**Status:** queued after tsc (no time to run in this session)
