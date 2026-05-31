# Prompt for Task 3 Implementation

## Context
You are implementing **Task 3: Dynamic Payroll Import with Multi-Sheet & Column Mapping** for the Atlas Platform payroll system.

## Your Mission
Build a complete Excel import system that:
- Accepts multi-sheet Excel files (process all sheets in one transaction)
- Dynamically maps columns (any Excel structure accepted)
- Creates new PayrollItem fields on-the-fly
- Uses fuzzy matching when nationalCode is missing
- Auto-creates personnel if needed

## Files to Read First
1. **Start here**: `docs/payroll/TASK3_IMPLEMENTATION_GUIDE.md` (181 lines, quick overview)
2. **Reference**: `docs/payroll/TASK3_DETAILED_CONTEXT.md` (694 lines, complete details with code samples)
3. **Working example**: `apps/payroll/app/dashboard/personnel/bulk-import/*` (copy and adapt from this)

## What You Need to Build
Create these 5 files:

### API Routes (3 files)
1. `apps/payroll/app/api/payroll-import/route.ts`
   - POST: Upload Excel → parse all sheets → return sheet list
   - GET: List import history

2. `apps/payroll/app/api/payroll-import/[id]/route.ts`
   - GET: Return import details + PayrollConfig + sheet data

3. `apps/payroll/app/api/payroll-import/[id]/process/route.ts`
   - POST: Process selected sheets → create PayrollItems → update PayrollConfig
   - **Critical**: Use Prisma transaction for atomicity

### UI Pages (2 files)
4. `apps/payroll/app/dashboard/monthly-payroll/bulk-import/page.tsx`
   - Select: contract, year, month
   - Upload: drag & drop Excel
   - Submit → redirect to mapping page

5. `apps/payroll/app/dashboard/monthly-payroll/bulk-import/[id]/page.tsx`
   - Sheet selection (checkboxes)
   - Per-sheet column mapping (tabs)
   - Unmapped columns → map | create new field | ignore
   - Options: auto-create personnel, fuzzy matching
   - Process button

## Implementation Strategy

### Step 1: Copy Base Files
```bash
# Copy personnel import as template
cp -r apps/payroll/app/dashboard/personnel/bulk-import apps/payroll/app/dashboard/monthly-payroll/bulk-import
cp -r apps/payroll/app/api/personnel/bulk-import apps/payroll/app/api/payroll-import
```

### Step 2: Adapt for Multi-Sheet
- Change single sheet parsing → parse all sheets
- Store all sheets in `PayrollImport.report.sheets[]`
- Add sheet selection UI (checkboxes)
- Add per-sheet column mapping (tabs)

### Step 3: Add Dynamic Columns
- Add "Create New Field" button
- Dialog: field label + category selection
- Update `PayrollConfig` with new columns
- Add new field to mapping dropdown

### Step 4: Add Fuzzy Matching
- Install: `pnpm add fuzzball`
- Implement fuzzy match logic (see TASK3_DETAILED_CONTEXT.md)
- Add checkbox for enabling fuzzy match

### Step 5: Test
- Use test file: `docs/payroll/farvardin-tadil.xlsx`
- Test multi-sheet import
- Test dynamic column creation
- Test fuzzy matching with "حقوق عوامل" sheet

## Key Technical Points

### 1. Multi-Sheet Data Structure
```typescript
// PayrollImport.report
{
  sheets: [
    { name: "حقوق فروردین", headers: [...], rows: [[...], ...] },
    { name: "گازکارت فروردین", headers: [...], rows: [[...], ...] }
  ]
}
```

### 2. Column Mapping Structure
```typescript
// Per-sheet mapping
columnMapping: {
  "حقوق فروردین": {
    "کد ملی": "nationalCode",
    "مزد مبنا": "baseWage",
    "حق مسکن": "housing"
  },
  "گازکارت فروردین": {
    "کد ملی": "nationalCode",
    "گاز کارت": "gasCard1"
  }
}
```

### 3. Auto-Detect Logic
```typescript
const AUTO_DETECT: Record<string, string> = {
  'کد ملی': 'nationalCode',
  'نام': 'firstName',
  'نام خانوادگی': 'lastName',
  'مزد مبنا': 'baseWage',
  'اضافه کار': 'overtime',
  'حق مسکن': 'housing',
  'مالیات': 'tax',
  'بیمه تامین اجتماعی': 'insurance',
  'خالص پرداختی': 'netPayable'
};
```

### 4. Fuzzy Matching
```typescript
import * as fuzzball from 'fuzzball';

// Try nationalCode first, then fuzzy match by name
if (!personnel && useFuzzyMatch && firstName && lastName) {
  const candidates = await db.payrollPersonnel.findMany({
    where: { contractId, firstName: { contains: firstName }, lastName: { contains: lastName } }
  });
  
  const searchName = `${firstName} ${lastName}`;
  let bestMatch = null;
  let bestScore = 0;
  
  for (const candidate of candidates) {
    const candidateName = `${candidate.firstName} ${candidate.lastName}`;
    const score = fuzzball.ratio(searchName, candidateName);
    if (score > bestScore && score >= 80) {
      bestScore = score;
      bestMatch = candidate;
    }
  }
  
  personnel = bestMatch;
}
```

### 5. Transaction Pattern
```typescript
await db.$transaction(async (tx) => {
  // 1. Update PayrollConfig with new columns
  await tx.payrollConfig.update({ ... });
  
  // 2. Process all sheets
  for (const sheetName of selectedSheets) {
    for (const row of sheetData) {
      // Find/create personnel
      // Create PayrollItem
    }
  }
  
  // 3. Create/update MonthlyPayroll
  await tx.monthlyPayroll.upsert({ ... });
  
  // 4. Update PayrollImport status
  await tx.payrollImport.update({ ... });
});
```

## Validation & Testing

### Before Submitting
- [ ] TypeCheck passes: `cd apps/payroll && npx tsc --noEmit`
- [ ] Can upload Excel with multiple sheets
- [ ] Sheet selection works
- [ ] Column mapping works per sheet
- [ ] Auto-detect works for common columns
- [ ] Can create new fields dynamically
- [ ] Fuzzy matching works (test with "حقوق عوامل" sheet)
- [ ] Auto-create personnel works
- [ ] All sheets processed in one transaction
- [ ] PayrollItems created successfully
- [ ] MonthlyPayroll created/updated
- [ ] Import status updated to COMPLETED

### Test File
Use `docs/payroll/farvardin-tadil.xlsx`:
- 11 sheets total
- Main sheet: "حقوق فروردین" (63 columns, 161 rows)
- Gas card sheet: "گازکارت فروردین" (1 column, 150 rows)
- Staff sheet: "حقوق عوامل" (46 columns, 10 rows, no nationalCode)

## Common Pitfalls to Avoid

1. **Don't forget transaction**: All operations must be in one transaction
2. **Don't hardcode fields**: System must be dynamic
3. **Don't skip fuzzy matching**: Some sheets don't have nationalCode
4. **Don't process sheets separately**: All sheets in one transaction
5. **Don't forget metadata**: Store unmapped columns in PayrollItem.metadata
6. **Don't skip auto-detect**: Makes UX much better
7. **Don't forget validation**: Check required fields before processing

## Success Criteria

✅ Upload Excel → see all sheets with preview
✅ Select sheets → see per-sheet column mapping
✅ Auto-detect works for common columns
✅ Can create new fields with category selection
✅ Fuzzy matching finds personnel by name
✅ Auto-create personnel works
✅ Process button → all sheets processed in one transaction
✅ PayrollItems created with correct data
✅ MonthlyPayroll created/updated
✅ Import status = COMPLETED
✅ TypeCheck passes with zero errors

## Need Help?

- **Quick reference**: `TASK3_IMPLEMENTATION_GUIDE.md`
- **Detailed guide**: `TASK3_DETAILED_CONTEXT.md`
- **Working example**: `apps/payroll/app/dashboard/personnel/bulk-import/*`
- **Test file**: `docs/payroll/farvardin-tadil.xlsx`

## Start Command

```bash
# Make sure you're in the project root
cd /home/saeed/projects/atlas-platform

# Read the guides first
cat docs/payroll/TASK3_IMPLEMENTATION_GUIDE.md
cat docs/payroll/TASK3_DETAILED_CONTEXT.md

# Then start implementing
# Step 1: Copy base files
# Step 2: Adapt for multi-sheet
# Step 3: Add dynamic columns
# Step 4: Add fuzzy matching
# Step 5: Test with farvardin-tadil.xlsx
```

Good luck! 🚀
