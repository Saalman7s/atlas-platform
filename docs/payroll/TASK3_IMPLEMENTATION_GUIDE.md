# Task 3: Dynamic Payroll Import (Multi-Sheet + Column Mapping)

## Reference
- **Model**: `PayrollImport` (exists in schema)
- **Base**: `apps/payroll/app/dashboard/personnel/bulk-import/*`

## Goal
- Multi-sheet Excel import (process all sheets in one transaction)
- Dynamic column mapping + creation (add new fields to PayrollConfig)
- Fuzzy name matching when nationalCode missing
- Auto-create personnel option

## Key Differences from Personnel Import

| Aspect | Personnel | Payroll |
|--------|-----------|---------|
| Sheets | Single | Multi-sheet |
| Fields | 6 fixed | 60+ dynamic |
| Matching | nationalCode | nationalCode + fuzzy name |
| Input | contractId | contractId + month + year |
| Output | Personnel list | MonthlyPayroll + items |

## Multi-Sheet Example

```
farvardin-tadil.xlsx:
├── حقوق فروردین (63 cols, 161 rows)
├── گازکارت فروردین (1 col, 150 rows)
└── حقوق عوامل (46 cols, 10 rows) ← no nationalCode, use fuzzy match
```

**Flow**: Upload → select sheets → map columns → process all in one transaction

## Dynamic Columns

### PayrollConfig Structure
```typescript
{
  salaryColumns: string[]      // ["baseWage", "overtime"]
  benefitColumns: string[]     // ["housing", "children"]
  deductionColumns: string[]   // ["tax", "insurance"]
  gasCardColumns: string[]
  bonCardColumns: string[]
}
```

**Variability**: Each month may have different columns (12-63 observed). Categories stable.

### Mapping Flow
1. Auto-detect common columns (کد ملی → nationalCode)
2. Show unmapped → user: map | create new field (choose category) | ignore
3. New fields → add to PayrollConfig
4. Unmapped extras → store in `PayrollItem.metadata` (JSON)

## Fuzzy Matching

```typescript
// 1. Try nationalCode
let personnel = await db.payrollPersonnel.findUnique({ where: { nationalCode } });

// 2. Fuzzy match by name (use fuzzball lib)
if (!personnel && firstName && lastName) {
  const candidates = await db.payrollPersonnel.findMany({
    where: { contractId, firstName: { contains: firstName }, lastName: { contains: lastName } }
  });
  personnel = findBestMatch(candidates, firstName, lastName);
}

// 3. Auto-create
if (!personnel && autoCreatePersonnel) {
  personnel = await db.payrollPersonnel.create({ data: { ... } });
}
```

**Lib**: `pnpm add fuzzball`

## Implementation

### 1. API Upload
`apps/payroll/app/api/payroll-import/route.ts`

```typescript
POST /api/payroll-import
Input: FormData { file, contractId, month, year }
Output: { importId, sheets: [{ name, headers, rowCount }] }
Logic: Parse all sheets → store in PayrollImport.report → PENDING
```

### 2. API Detail
`apps/payroll/app/api/payroll-import/[id]/route.ts`

```typescript
GET /api/payroll-import/:id
Output: { import, config: PayrollConfig, sheets: [{ name, headers, sampleData }] }
```

### 3. API Process
`apps/payroll/app/api/payroll-import/[id]/process/route.ts`

```typescript
POST /api/payroll-import/:id/process
Input: {
  selectedSheets: string[]
  columnMapping: Record<sheetName, Record<excelCol, fieldKey>>
  newColumns: [{ key, label, category }]
  autoCreatePersonnel: boolean
  useFuzzyMatch: boolean
}

Steps:
1. Update PayrollConfig with newColumns
2. For each sheet: parse rows → find/create personnel → create PayrollItem
3. Create/update MonthlyPayroll
4. Update PayrollImport → COMPLETED
```

**Key**: Use Prisma transaction

### 4. UI Upload Page
`apps/payroll/app/dashboard/monthly-payroll/bulk-import/page.tsx`

- Select: contract, year, month
- Upload: drag & drop
- Submit → `/bulk-import/:id`

**Copy from**: `personnel/bulk-import/page.tsx` + add month/year

### 5. UI Mapping Page
`apps/payroll/app/dashboard/monthly-payroll/bulk-import/[id]/page.tsx`

**State**:
```typescript
selectedSheets: string[]
columnMapping: Record<sheet, Record<col, field>>
newColumns: [{ key, label, category }]
autoCreatePersonnel, useFuzzyMatch: boolean
```

**UI**:
1. Sheet selection (checkboxes)
2. Per-sheet mapping (tabs): Excel col → field (Select) | create new | ignore
3. Preview (5 rows per sheet)
4. Options: auto-create, fuzzy match
5. Process button

**New Column Dialog**: label (Persian) + category → generate key (slugify)

**Copy from**: `personnel/bulk-import/[id]/page.tsx` + add sheet selection + fuzzy option

## Technical Notes

### Auto-detect Map
```typescript
const AUTO_DETECT: Record<string, string> = {
  'کد ملی': 'nationalCode', 'نام': 'firstName', 'نام خانوادگی': 'lastName',
  'مزد مبنا': 'baseWage', 'اضافه کار': 'overtime', 'حق مسکن': 'housing',
  'مالیات': 'tax', 'بیمه تامین اجتماعی': 'insurance', 'خالص پرداختی': 'netPayable'
};
```

### Data Structures
```typescript
// PayrollImport.report
{ sheets: [{ name, headers, rows }, ...] }

// PayrollItem.metadata (unmapped columns)
{ "محل خدمت": "تهران", "شماره حساب": "1234567890" }
```

### Validation
- Required: `nationalCode` OR (`firstName` + `lastName`)
- Numeric fields default to 0

## Files to Create
1. `apps/payroll/app/api/payroll-import/route.ts`
2. `apps/payroll/app/api/payroll-import/[id]/route.ts`
3. `apps/payroll/app/api/payroll-import/[id]/process/route.ts`
4. `apps/payroll/app/dashboard/monthly-payroll/bulk-import/page.tsx`
5. `apps/payroll/app/dashboard/monthly-payroll/bulk-import/[id]/page.tsx`

**Start**: Copy from `personnel/bulk-import/*` + adapt
