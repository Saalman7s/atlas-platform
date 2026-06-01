# Dynamic Payroll Columns - Implementation Plan

## Overview
Enable users to create custom payroll columns in the UI and assign them to categories (benefits, deductions, etc.). Custom columns are stored in database and rendered dynamically in payroll tables.

**Important:** Existing PayrollItem fields remain unchanged. We only add a configuration layer to control which columns are visible/active per contract.

## Database Schema

### New Model: PayrollColumnConfig

```prisma
model PayrollColumnConfig {
  id          String   @id @default(cuid())
  contractId  String   // Per-contract configuration
  fieldName   String   // camelCase (e.g., "customBonus1")
  fieldLabel  String   // Persian label (e.g., "پاداش ویژه")
  category    String   // benefits | salaryDeductions | additionalBenefits | benefitDeductions | payment
  dataType    String   @default("number") // number | text
  isActive    Boolean  @default(true)
  isCustom    Boolean  @default(false) // true = user-created, false = system default
  sortOrder   Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  contract    PayrollContract @relation(fields: [contractId], references: [id], onDelete: Cascade)
  
  @@unique([contractId, fieldName])
  @@index([contractId, isActive])
  @@index([contractId, category])
}
```

### Update PayrollContract Model

```prisma
model PayrollContract {
  // ... existing fields
  columnConfigs PayrollColumnConfig[]
}
```

## Migration Steps

1. Create migration file:
   ```bash
   mkdir -p packages/core/database/prisma/payroll/migrations/$(date +%Y%m%d%H%M%S)_add_payroll_column_config
   ```

2. Write SQL (idempotent):
   ```sql
   -- CreateTable
   CREATE TABLE IF NOT EXISTS "PayrollColumnConfig" (
       "id" TEXT NOT NULL,
       "contractId" TEXT NOT NULL,
       "fieldName" TEXT NOT NULL,
       "fieldLabel" TEXT NOT NULL,
       "category" TEXT NOT NULL,
       "dataType" TEXT NOT NULL DEFAULT 'number',
       "isActive" BOOLEAN NOT NULL DEFAULT true,
       "isCustom" BOOLEAN NOT NULL DEFAULT false,
       "sortOrder" INTEGER NOT NULL DEFAULT 0,
       "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
       "updatedAt" TIMESTAMP(3) NOT NULL,
       
       CONSTRAINT "PayrollColumnConfig_pkey" PRIMARY KEY ("id")
   );
   
   -- CreateIndex
   CREATE UNIQUE INDEX IF NOT EXISTS "PayrollColumnConfig_contractId_fieldName_key" 
   ON "PayrollColumnConfig"("contractId", "fieldName");
   
   CREATE INDEX IF NOT EXISTS "PayrollColumnConfig_contractId_isActive_idx" 
   ON "PayrollColumnConfig"("contractId", "isActive");
   
   CREATE INDEX IF NOT EXISTS "PayrollColumnConfig_contractId_category_idx" 
   ON "PayrollColumnConfig"("contractId", "category");
   
   -- AddForeignKey
   DO $$ 
   BEGIN
       IF NOT EXISTS (
           SELECT 1 FROM pg_constraint WHERE conname = 'PayrollColumnConfig_contractId_fkey'
       ) THEN
           ALTER TABLE "PayrollColumnConfig" ADD CONSTRAINT "PayrollColumnConfig_contractId_fkey" 
           FOREIGN KEY ("contractId") REFERENCES "PayrollContract"("id") 
           ON DELETE CASCADE ON UPDATE CASCADE;
       END IF;
   END $$;
   ```

3. Run migration:
   ```bash
   pnpm --filter @atlas/database db:generate:payroll
   docker exec atlas-payroll-dev bash -c "cd /app/packages/core/database && \
     pnpm exec prisma migrate dev --schema prisma/payroll/schema.prisma --name add_payroll_column_config"
   ```

## Seed Default Columns

Create seed script to populate all existing PayrollItem fields as default columns:

**File:** `packages/core/database/prisma/payroll/seed-columns.ts`

```typescript
import { PrismaClient as PayrollPrismaClient } from '@prisma/payroll-client'

const prisma = new PayrollPrismaClient()

const DEFAULT_COLUMNS = [
  // Benefits (حقوق و مزایا)
  { fieldName: 'monthlySalary', fieldLabel: 'مزد ماهانه', category: 'benefits', sortOrder: 1 },
  { fieldName: 'workerBenefit', fieldLabel: 'بن کارگری', category: 'benefits', sortOrder: 2 },
  { fieldName: 'housingBenefit', fieldLabel: 'حق مسکن', category: 'benefits', sortOrder: 3 },
  { fieldName: 'childrenBenefit', fieldLabel: 'حق اولاد', category: 'benefits', sortOrder: 4 },
  { fieldName: 'overtimeAmount', fieldLabel: 'اضافه کار', category: 'benefits', sortOrder: 5 },
  { fieldName: 'marriageBenefit', fieldLabel: 'حق تاهل', category: 'benefits', sortOrder: 6 },
  { fieldName: 'attractionBonus', fieldLabel: 'فوق العاده جذب', category: 'benefits', sortOrder: 7 },
  { fieldName: 'attraction45', fieldLabel: 'حق جذب 45%', category: 'benefits', sortOrder: 8 },
  { fieldName: 'attraction35', fieldLabel: 'حق جذب 35%', category: 'benefits', sortOrder: 9 },
  { fieldName: 'fridayWorkAmount', fieldLabel: 'جمعه کاری', category: 'benefits', sortOrder: 10 },
  { fieldName: 'holidayWorkAmount', fieldLabel: 'تعطیل کاری', category: 'benefits', sortOrder: 11 },
  { fieldName: 'missionAmount', fieldLabel: 'ماموریت بی توقف', category: 'benefits', sortOrder: 12 },
  { fieldName: 'miscellaneous', fieldLabel: 'متفرقه', category: 'benefits', sortOrder: 13 },

  // Additional Benefits (مزایای اضافی)
  { fieldName: 'foodSupplement', fieldLabel: 'متمم غذا', category: 'additionalBenefits', sortOrder: 14 },
  { fieldName: 'foodAllowance', fieldLabel: 'کمک هزینه غذا', category: 'additionalBenefits', sortOrder: 15 },
  { fieldName: 'sportsAllowance', fieldLabel: 'سرانه ورزش', category: 'additionalBenefits', sortOrder: 16 },
  { fieldName: 'transportAllowance', fieldLabel: 'ایاب و ذهاب', category: 'additionalBenefits', sortOrder: 17 },
  { fieldName: 'schoolAllowance', fieldLabel: 'بازگشایی مدارس', category: 'additionalBenefits', sortOrder: 18 },
  { fieldName: 'kindergartenAllowance', fieldLabel: 'مهد کودک', category: 'additionalBenefits', sortOrder: 19 },
  { fieldName: 'birthBonus', fieldLabel: 'پاداش فرزندآوری', category: 'additionalBenefits', sortOrder: 20 },
  { fieldName: 'religiousBonus', fieldLabel: 'اعیاد شعبانیه', category: 'additionalBenefits', sortOrder: 21 },
  { fieldName: 'bonCardTotal', fieldLabel: 'بن کارت', category: 'additionalBenefits', sortOrder: 22 },
  { fieldName: 'culturalBonus', fieldLabel: 'شورای فرهنگی', category: 'additionalBenefits', sortOrder: 23 },

  // Salary Deductions (کسورات حقوق)
  { fieldName: 'incomeTax', fieldLabel: 'مالیات', category: 'salaryDeductions', sortOrder: 24 },
  { fieldName: 'socialInsurance', fieldLabel: 'بیمه تامین اجتماعی', category: 'salaryDeductions', sortOrder: 25 },
  { fieldName: 'assistance', fieldLabel: 'مساعده', category: 'salaryDeductions', sortOrder: 26 },
  { fieldName: 'clothingDeduction', fieldLabel: 'کسورات البسه', category: 'salaryDeductions', sortOrder: 27 },
  { fieldName: 'alimony', fieldLabel: 'مهریه', category: 'salaryDeductions', sortOrder: 28 },
  { fieldName: 'childSupport', fieldLabel: 'نفقه', category: 'salaryDeductions', sortOrder: 29 },
  { fieldName: 'supplementaryInsuranceVoluntary', fieldLabel: 'بیمه تکمیلی غیرتعهدی', category: 'salaryDeductions', sortOrder: 30 },
  { fieldName: 'supplementaryInsuranceCommitted', fieldLabel: 'بیمه تکمیلی تعهدی', category: 'salaryDeductions', sortOrder: 31 },

  // Benefit Deductions (کسورات مزایا)
  { fieldName: 'gasCardTax', fieldLabel: 'مالیات گاز کارت', category: 'benefitDeductions', sortOrder: 32 },

  // Payment (پرداخت)
  { fieldName: 'totalIncome', fieldLabel: 'کل دریافتی', category: 'payment', sortOrder: 33 },
  { fieldName: 'totalDeductions', fieldLabel: 'جمع کسورات', category: 'payment', sortOrder: 34 },
  { fieldName: 'netPay', fieldLabel: 'خالص پرداختی', category: 'payment', sortOrder: 35 },
  { fieldName: 'gasCardGrandTotal', fieldLabel: 'جمع مزایا', category: 'payment', sortOrder: 36 },
  { fieldName: 'gasCardNet', fieldLabel: 'پرداختی مزایا', category: 'payment', sortOrder: 37 },
]

async function seedColumns() {
  console.log('🌱 Seeding default payroll columns...')

  const contracts = await prisma.payrollContract.findMany({
    select: { id: true, name: true }
  })

  if (contracts.length === 0) {
    console.log('⚠️  No contracts found. Skipping seed.')
    return
  }

  for (const contract of contracts) {
    console.log(`📋 Seeding columns for contract: ${contract.name}`)
    
    const data = DEFAULT_COLUMNS.map(col => ({
      ...col,
      contractId: contract.id,
      isCustom: false,
      isActive: true,
      dataType: 'number',
    }))

    const result = await prisma.payrollColumnConfig.createMany({
      data,
      skipDuplicates: true,
    })

    console.log(`   ✅ Created ${result.count} columns`)
  }

  console.log('✅ Seed completed!')
}

seedColumns()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

**Run seed:**
```bash
pnpm tsx packages/core/database/prisma/payroll/seed-columns.ts
```

## API Endpoints

### 1. GET `/api/payroll-columns?contractId=xxx`
- Fetch all column configs for a contract
- Returns: `{ columns: PayrollColumnConfig[] }`

### 2. POST `/api/payroll-columns`
- Create new custom column
- Body: `{ contractId, fieldName, fieldLabel, category, dataType }`
- Validates: unique fieldName per contract

### 3. PATCH `/api/payroll-columns/[id]`
- Update column (label, category, isActive, sortOrder)
- Cannot change fieldName (data integrity)

### 4. DELETE `/api/payroll-columns/[id]`
- Soft delete: set `isActive = false`
- Hard delete only if no data exists in PayrollItem.metadata

## UI Components

### 1. Column Manager Dialog
**Location:** `apps/payroll/app/dashboard/monthly-payroll/components/column-manager-dialog.tsx`

**Features:**
- List all columns (system + custom)
- Toggle active/inactive
- Drag & drop to reorder (updates sortOrder)
- Edit button → opens edit dialog
- Delete button (with confirmation)
- "Add Column" button → opens create dialog

### 2. Create/Edit Column Dialog
**Location:** `apps/payroll/app/dashboard/monthly-payroll/components/column-form-dialog.tsx`

**Fields:**
- fieldName (disabled in edit mode)
- fieldLabel (Persian)
- category (select)
- dataType (select: number | text)

**Validation:**
- fieldName: alphanumeric, camelCase, unique
- fieldLabel: required, Persian text
- category: required enum

### 3. Update Bulk Import Page
**Location:** `apps/payroll/app/dashboard/monthly-payroll/bulk-import/[id]/page.tsx`

**Changes:**
- Fetch column configs from API
- Filter by `isActive = true`
- Render columns dynamically based on config
- Read custom column values from `PayrollItem.metadata`

## Data Flow

### Storage Strategy
- **System columns:** Direct fields in PayrollItem model (unchanged)
- **Custom columns:** Stored in `PayrollItem.metadata` JSON field

### Example PayrollItem:
```json
{
  "monthlySalary": 5000000,
  "workerBenefit": 1000000,
  "metadata": {
    "customBonus1": 500000,
    "projectAllowance": 200000
  }
}
```

### Reading Values:
```typescript
const getCellValue = (row: PayrollItem, fieldName: string) => {
  // System field
  if (fieldName in row && fieldName !== 'metadata') {
    return row[fieldName]
  }
  // Custom field
  return row.metadata?.[fieldName] ?? null
}
```

## Testing Checklist

- [ ] Migration runs without errors
- [ ] Seed populates default columns for all contracts
- [ ] API endpoints return correct data
- [ ] Create custom column via UI
- [ ] Custom column appears in bulk import table
- [ ] Custom column values saved to metadata
- [ ] Edit column label/category
- [ ] Deactivate column (hides from UI)
- [ ] Reorder columns via drag & drop
- [ ] Delete custom column (soft delete)
- [ ] TypeCheck passes: `cd apps/payroll && npx tsc --noEmit`

## Files to Create/Modify

**Create:**
1. `packages/core/database/prisma/payroll/migrations/YYYYMMDDHHMMSS_add_payroll_column_config/migration.sql`
2. `packages/core/database/prisma/payroll/seed-columns.ts`
3. `apps/payroll/app/api/payroll-columns/route.ts`
4. `apps/payroll/app/api/payroll-columns/[id]/route.ts`
5. `apps/payroll/app/dashboard/monthly-payroll/components/column-manager-dialog.tsx`
6. `apps/payroll/app/dashboard/monthly-payroll/components/column-form-dialog.tsx`

**Modify:**
1. `packages/core/database/prisma/payroll/schema.prisma` (add PayrollColumnConfig model)
2. `apps/payroll/prisma/schema.prisma` (sync copy)
3. `apps/payroll/app/dashboard/monthly-payroll/bulk-import/[id]/page.tsx` (integrate column configs)

## Implementation Sessions

**Session 1: Database & API**
- Add schema model
- Create migration
- Generate Prisma client
- Create seed script
- Implement API routes

**Session 2: UI Components**
- Column manager dialog
- Column form dialog
- Integration with bulk import page

**Session 3: Testing & Polish**
- Run seed for existing contracts
- End-to-end testing
- Bug fixes

---
**Created:** 2025-06-01  
**Status:** TODO  
**Estimated Effort:** 3 sessions
