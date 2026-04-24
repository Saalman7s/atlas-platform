# Payroll Management System - Next Steps

## Overview

This document outlines the continuation plan for the Payroll Management System. The foundation has been built with database schema, Excel parser, API endpoints, and basic UI pages following Metronic guidelines.

## Current State

### ✅ Completed Features

1. **Database Schema**
   - `MonthlyPayroll` model (month, year, workDays, status, contract)
   - `PayrollItem` model (50+ fields covering all wage components, benefits, deductions)
   - `PayrollConfig` model (calculation constants)
   - Schemas synced in both canonical (`packages/core/database/prisma/payroll/`) and app-local (`apps/payroll/prisma/`)

2. **Excel Import System**
   - Parser for "حقوق فروردین" sheet (62 columns: personnel data, wages, benefits, deductions)
   - Parser for "گازکارت فروردین" sheet (29 columns: food, transport, school allowances)
   - Auto-detection of month/year from header
   - Matching logic for gas card data by lastName

3. **API Endpoints**
   - `POST /api/monthly-payroll/import` - Import Excel with contract selection
   - `GET /api/monthly-payroll` - List with filters (month, year, status, contract)
   - `GET /api/monthly-payroll/[id]` - Detail with all payroll items
   - `PATCH /api/monthly-payroll/[id]` - Update status (draft → finalized → paid)
   - `DELETE /api/monthly-payroll/[id]` - Delete draft records

4. **UI Pages (Metronic-compliant)**
   - `/dashboard/monthly-payroll` - List page with cards, status badges, filters
   - `/dashboard/monthly-payroll/[id]` - Detail page with KPI cards and personnel table
   - Import sheet component with drag-and-drop upload
   - All components copied from Metronic with proper source comments

## Setup Instructions

### 1. Database Migration

```bash
# From repo root
cd /home/saeed/projects/atlas-platform

# Generate Prisma client
pnpm --filter @atlas/database db:generate:payroll

# Push schema to database (dev environment)
pnpm --filter @atlas/database db:push:payroll

# Verify migration
pnpm --filter @atlas/database db:studio:payroll
```

**Environment Variables Required:**
```env
# In apps/payroll/.env.local
PAYROLL_DATABASE_URL="postgresql://user:password@localhost:5432/payroll_db"
NEXTAUTH_SECRET="your-32-char-secret-here"
NEXTAUTH_URL="http://localhost:3000"
```

### 2. Testing Import Functionality

```bash
# Start dev server
pnpm dev:payroll

# Navigate to http://localhost:3000/dashboard/monthly-payroll
# Click "وارد کردن فایل اکسل"
# Upload: docs/payroll/فایل حقوق 140501 فروردین1405- 106355.xlsx
# Select contract from dropdown
# Click "وارد کردن"
```

**Expected Result:**
- MonthlyPayroll record created (month: 1, year: 1405, workDays: 30)
- 161 PayrollItem records created (one per personnel)
- Status: "draft"
- Redirect to detail page showing KPI cards and personnel table

### 3. Verify Data Integrity

```bash
# Check database records
pnpm --filter @atlas/database db:studio:payroll

# Verify:
# - MonthlyPayroll.month = 1 (فروردین)
# - MonthlyPayroll.year = 1405
# - PayrollItem count = 161
# - Gas card allowances populated (foodAllowance, transportAllowance, schoolAllowance)
# - All wage components present (basicWage, housingAllowance, childAllowance, etc.)
```

## Feature Roadmap

### Phase 1: Core Functionality (Priority: High)

#### 1.1 Excel Export
**Goal:** Export monthly payroll to Excel matching original format

**Implementation:**
```typescript
// File: apps/payroll/lib/excel-exporter.ts
import * as XLSX from 'xlsx'

export async function exportMonthlyPayroll(monthlyPayrollId: string) {
  // Fetch data with all payroll items
  const data = await fetch(`/api/monthly-payroll/${monthlyPayrollId}`)
  const { monthlyPayroll, items } = await data.json()
  
  // Create workbook with 3 sheets:
  // 1. "حقوق [ماه]" - Main payroll data (62 columns)
  // 2. "گازکارت [ماه]" - Gas card allowances (29 columns)
  // 3. "فیش حقوقی" - Payslip template
  
  const wb = XLSX.utils.book_new()
  
  // Sheet 1: Main payroll
  const payrollSheet = createPayrollSheet(items, monthlyPayroll)
  XLSX.utils.book_append_sheet(wb, payrollSheet, `حقوق ${getMonthName(monthlyPayroll.month)}`)
  
  // Sheet 2: Gas card
  const gasCardSheet = createGasCardSheet(items, monthlyPayroll)
  XLSX.utils.book_append_sheet(wb, gasCardSheet, `گازکارت ${getMonthName(monthlyPayroll.month)}`)
  
  // Sheet 3: Payslip template
  const payslipSheet = createPayslipTemplate()
  XLSX.utils.book_append_sheet(wb, payslipSheet, 'فیش حقوقی')
  
  // Write file
  XLSX.writeFile(wb, `payroll_${monthlyPayroll.year}_${monthlyPayroll.month}.xlsx`)
}
```

**API Endpoint:**
```typescript
// File: apps/payroll/app/api/monthly-payroll/[id]/export/route.ts
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const monthlyPayroll = await prisma.monthlyPayroll.findUnique({
    where: { id: params.id },
    include: { items: true }
  })
  
  const buffer = await exportMonthlyPayroll(monthlyPayroll)
  
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="payroll_${monthlyPayroll.year}_${monthlyPayroll.month}.xlsx"`
    }
  })
}
```

**UI Integration:**
```typescript
// Add to apps/payroll/app/dashboard/monthly-payroll/[id]/page.tsx
<Button
  variant="outline"
  onClick={() => window.location.href = `/api/monthly-payroll/${id}/export`}
>
  <KeenIcon icon="file-down" className="me-2" />
  دانلود فایل اکسل
</Button>
```

#### 1.2 Detailed Payslip View
**Goal:** Show individual payslip matching "فیش حقوقی" sheet format

**Metronic Reference:**
- `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/`
- Use card layout with sections for income, deductions, net pay

**Implementation:**
```typescript
// File: apps/payroll/app/dashboard/monthly-payroll/[id]/items/[itemId]/page.tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/

export default async function PayslipDetailPage({
  params
}: {
  params: { id: string; itemId: string }
}) {
  const item = await prisma.payrollItem.findUnique({
    where: { id: params.itemId },
    include: { monthlyPayroll: { include: { contract: true } } }
  })
  
  return (
    <div className="container-fixed">
      {/* Header Card */}
      <Card>
        <CardHeader>
          <CardTitle>فیش حقوقی - {item.firstName} {item.lastName}</CardTitle>
          <CardDescription>
            {getMonthName(item.monthlyPayroll.month)} {item.monthlyPayroll.year}
          </CardDescription>
        </CardHeader>
      </Card>
      
      {/* Income Section */}
      <Card className="mt-5">
        <CardHeader>
          <CardTitle>درآمدها</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <PayslipRow label="حقوق پایه" value={item.basicWage} />
            <PayslipRow label="حق مسکن" value={item.housingAllowance} />
            <PayslipRow label="حق اولاد" value={item.childAllowance} />
            {/* ... all income fields */}
          </div>
          <Separator className="my-4" />
          <PayslipRow label="جمع درآمد" value={item.totalIncome} bold />
        </CardContent>
      </Card>
      
      {/* Deductions Section */}
      <Card className="mt-5">
        <CardHeader>
          <CardTitle>کسورات</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <PayslipRow label="بیمه" value={item.insurance} />
            <PayslipRow label="مالیات" value={item.tax} />
            {/* ... all deduction fields */}
          </div>
          <Separator className="my-4" />
          <PayslipRow label="جمع کسورات" value={item.totalDeductions} bold />
        </CardContent>
      </Card>
      
      {/* Net Pay Section */}
      <Card className="mt-5">
        <CardContent className="pt-6">
          <div className="flex justify-between items-center text-2xl font-bold">
            <span>خالص پرداختی</span>
            <span className="text-success">{item.netPay.toLocaleString('fa-IR')} ریال</span>
          </div>
        </CardContent>
      </Card>
      
      {/* Print Button */}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={() => window.print()}>
          <KeenIcon icon="printer" className="me-2" />
          چاپ فیش
        </Button>
        <Button onClick={() => downloadPayslipPDF(item.id)}>
          <KeenIcon icon="file-down" className="me-2" />
          دانلود PDF
        </Button>
      </div>
    </div>
  )
}
```

**Helper Component:**
```typescript
// File: apps/payroll/components/payslip-row.tsx
function PayslipRow({ 
  label, 
  value, 
  bold = false 
}: { 
  label: string
  value: number
  bold?: boolean 
}) {
  return (
    <div className={`flex justify-between ${bold ? 'font-bold' : ''}`}>
      <span>{label}</span>
      <span>{value.toLocaleString('fa-IR')} ریال</span>
    </div>
  )
}
```

#### 1.3 Edit Payroll Items
**Goal:** Allow manual adjustment of individual payroll items

**Metronic Reference:**
- `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/`
- Use form with sections matching payslip structure

**Implementation:**
```typescript
// File: apps/payroll/app/dashboard/monthly-payroll/[id]/items/[itemId]/edit/page.tsx
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const payrollItemSchema = z.object({
  basicWage: z.number().min(0),
  housingAllowance: z.number().min(0),
  childAllowance: z.number().min(0),
  // ... all 50+ fields
})

export default function EditPayrollItemPage() {
  const form = useForm({
    resolver: zodResolver(payrollItemSchema),
    defaultValues: { /* fetch from API */ }
  })
  
  const onSubmit = async (data: z.infer<typeof payrollItemSchema>) => {
    await fetch(`/api/monthly-payroll/${id}/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    })
    toast.custom((t) => (
      <Alert variant="success">
        <KeenIcon icon="check-circle" />
        <AlertDescription>تغییرات با موفقیت ذخیره شد</AlertDescription>
      </Alert>
    ))
  }
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {/* Income Section */}
        <Card>
          <CardHeader>
            <CardTitle>درآمدها</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <FormField name="basicWage" label="حقوق پایه" />
              <FormField name="housingAllowance" label="حق مسکن" />
              {/* ... all income fields */}
            </div>
          </CardContent>
        </Card>
        
        {/* Deductions Section */}
        <Card className="mt-5">
          <CardHeader>
            <CardTitle>کسورات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <FormField name="insurance" label="بیمه" />
              <FormField name="tax" label="مالیات" />
              {/* ... all deduction fields */}
            </div>
          </CardContent>
        </Card>
        
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            انصراف
          </Button>
          <Button type="submit">
            ذخیره تغییرات
          </Button>
        </div>
      </form>
    </Form>
  )
}
```

**API Endpoint:**
```typescript
// File: apps/payroll/app/api/monthly-payroll/[id]/items/[itemId]/route.ts
export async function PATCH(
  request: Request,
  { params }: { params: { id: string; itemId: string } }
) {
  const body = await request.json()
  
  // Recalculate totals
  const totalIncome = calculateTotalIncome(body)
  const totalDeductions = calculateTotalDeductions(body)
  const netPay = totalIncome - totalDeductions
  
  const updated = await prisma.payrollItem.update({
    where: { id: params.itemId },
    data: {
      ...body,
      totalIncome,
      totalDeductions,
      netPay
    }
  })
  
  return Response.json(updated)
}
```

### Phase 2: Workflow & Automation (Priority: Medium)

#### 2.1 Status Workflow
**Goal:** Implement draft → finalized → paid workflow with validation

**Rules:**
- Draft: Can edit, delete, import
- Finalized: Read-only, can export, can mark as paid
- Paid: Fully locked, archive only

**Implementation:**
```typescript
// File: apps/payroll/lib/payroll-workflow.ts
export async function finalizePayroll(monthlyPayrollId: string) {
  // Validation checks
  const payroll = await prisma.monthlyPayroll.findUnique({
    where: { id: monthlyPayrollId },
    include: { items: true }
  })
  
  if (payroll.items.length === 0) {
    throw new Error('حداقل یک آیتم حقوقی باید وجود داشته باشد')
  }
  
  // Check for negative net pay
  const negativeItems = payroll.items.filter(item => item.netPay < 0)
  if (negativeItems.length > 0) {
    throw new Error(`${negativeItems.length} پرسنل دارای خالص پرداختی منفی هستند`)
  }
  
  // Update status
  await prisma.monthlyPayroll.update({
    where: { id: monthlyPayrollId },
    data: { status: 'finalized' }
  })
}
```

**UI Integration:**
```typescript
// Add to detail page
{status === 'draft' && (
  <Button onClick={() => finalizePayroll(id)}>
    <KeenIcon icon="check-circle" className="me-2" />
    نهایی کردن
  </Button>
)}

{status === 'finalized' && (
  <Button onClick={() => markAsPaid(id)}>
    <KeenIcon icon="dollar" className="me-2" />
    ثبت پرداخت
  </Button>
)}
```

#### 2.2 Bulk Operations
**Goal:** Apply changes to multiple payroll items at once

**Features:**
- Bulk increase/decrease (percentage or fixed amount)
- Bulk update specific field
- Bulk delete

**Implementation:**
```typescript
// File: apps/payroll/app/api/monthly-payroll/[id]/bulk/route.ts
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { operation, itemIds, field, value } = await request.json()
  
  switch (operation) {
    case 'increase':
      await prisma.payrollItem.updateMany({
        where: { id: { in: itemIds } },
        data: {
          [field]: { increment: value }
        }
      })
      break
    
    case 'set':
      await prisma.payrollItem.updateMany({
        where: { id: { in: itemIds } },
        data: { [field]: value }
      })
      break
    
    case 'delete':
      await prisma.payrollItem.deleteMany({
        where: { id: { in: itemIds } }
      })
      break
  }
  
  return Response.json({ success: true })
}
```

#### 2.3 Calculation Engine
**Goal:** Auto-calculate fields based on PayrollConfig rules

**Implementation:**
```typescript
// File: apps/payroll/lib/payroll-calculator.ts
export async function calculatePayrollItem(
  baseData: Partial<PayrollItem>,
  config: PayrollConfig
) {
  // Example: Calculate insurance (7% of basic wage)
  const insurance = baseData.basicWage * 0.07
  
  // Example: Calculate tax based on brackets
  const taxableIncome = calculateTaxableIncome(baseData)
  const tax = calculateTax(taxableIncome, config)
  
  // Calculate totals
  const totalIncome = calculateTotalIncome(baseData)
  const totalDeductions = calculateTotalDeductions({ ...baseData, insurance, tax })
  const netPay = totalIncome - totalDeductions
  
  return {
    ...baseData,
    insurance,
    tax,
    totalIncome,
    totalDeductions,
    netPay
  }
}
```

### Phase 3: Reporting & Analytics (Priority: Low)

#### 3.1 Comparison Reports
**Goal:** Compare payroll across months/years

**Features:**
- Month-over-month comparison
- Year-over-year comparison
- Personnel-level trends

#### 3.2 Export to Accounting Systems
**Goal:** Generate files for accounting software integration

**Formats:**
- CSV for import to accounting systems
- PDF reports for management
- Bank transfer files

#### 3.3 Dashboard Analytics
**Goal:** Add payroll KPIs to main dashboard

**Metrics:**
- Total payroll cost per month
- Average salary
- Deduction breakdown
- Cost per department/contract

## Testing Checklist

### Import Testing
- [ ] Upload Excel file with 161 rows
- [ ] Verify all 62 columns parsed correctly
- [ ] Verify gas card data matched by lastName
- [ ] Check month/year auto-detection
- [ ] Test with missing gas card data
- [ ] Test with duplicate personnel names

### API Testing
- [ ] List endpoint with filters (month, year, status)
- [ ] Detail endpoint returns all items
- [ ] Update status (draft → finalized → paid)
- [ ] Delete draft record
- [ ] Prevent delete of finalized record

### UI Testing
- [ ] List page shows cards with correct data
- [ ] Status badges use correct variants (success/warning/info)
- [ ] Detail page KPI cards calculate correctly
- [ ] Personnel table shows all columns
- [ ] Import sheet opens and closes
- [ ] Toast notifications appear on success/error

### Data Integrity
- [ ] Total income = sum of all income fields
- [ ] Total deductions = sum of all deduction fields
- [ ] Net pay = total income - total deductions
- [ ] Gas card allowances match Excel data
- [ ] Contract relation preserved

## Code Quality Standards

### Metronic Compliance
- [ ] All pages copied from Metronic reference
- [ ] Source comments present in all files
- [ ] No removed Metronic elements (commented if unused)
- [ ] Design tokens used (no hardcoded colors)
- [ ] RTL classes (ps-4, me-2, not pl-4, mr-2)

### TypeScript
- [ ] Zero errors in `npx tsc --noEmit`
- [ ] Proper types for all API responses
- [ ] Zod schemas for all forms
- [ ] Prisma types used correctly

### Persian/Jalali
- [ ] All dates use `@atlas/persian-date`
- [ ] Month names from array (not hardcoded)
- [ ] No `toLocaleDateString('fa-IR')`

### Performance
- [ ] React Query for all data fetching
- [ ] Proper loading states
- [ ] Error boundaries
- [ ] Optimistic updates where appropriate

## Common Issues & Solutions

### Issue: Prisma client not found
```bash
pnpm --filter @atlas/database db:generate:payroll
```

### Issue: Database connection error
Check `PAYROLL_DATABASE_URL` in `.env.local`

### Issue: Excel parsing fails
- Verify sheet names match exactly: "حقوق فروردین", "گازکارت فروردین"
- Check column headers match expected format
- Ensure month/year in header row

### Issue: TypeScript errors after schema change
```bash
pnpm --filter @atlas/database db:generate:payroll
cd apps/payroll && npx tsc --noEmit
```

### Issue: UI not matching Metronic
- Re-read `docs/core/TEMPLATE.md`
- Find exact Metronic reference page
- Copy structure verbatim, only replace content

## Resources

### Documentation
- **Metronic Guide**: `docs/core/TEMPLATE.md` (1765 lines)
- **Agent Template**: `docs/core/AGENT_TEMPLATE.md` (50 lines, quick reference)
- **Excel Sample**: `docs/payroll/فایل حقوق 140501 فروردین1405- 106355.xlsx`

### Metronic References
- List page: `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/`
- Detail page: `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/`
- Profile page: `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/`
- Data table: `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/`

### Key Files
- **Schema**: `packages/core/database/prisma/payroll/schema.prisma`
- **Parser**: `apps/payroll/lib/excel-parser.ts`
- **API**: `apps/payroll/app/api/monthly-payroll/`
- **Pages**: `apps/payroll/app/dashboard/monthly-payroll/`

## Next Session Commands

```bash
# Start dev server
pnpm dev:payroll

# Open in browser
# http://localhost:3000/dashboard/monthly-payroll

# Run database studio
pnpm --filter @atlas/database db:studio:payroll

# Check types
cd apps/payroll && npx tsc --noEmit

# Run linter
cd apps/payroll && pnpm lint
```

## Contact & Support

For questions or issues, refer to:
- Main AGENTS.md: `/home/saeed/projects/atlas-platform/AGENTS.md`
- Etebar docs: `docs/etebar/README.md`
- Core template: `docs/core/TEMPLATE.md`
