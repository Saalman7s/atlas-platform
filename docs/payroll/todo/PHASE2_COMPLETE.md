# Phase 2: Custom Columns with Per-MonthlyPayroll Visibility - COMPLETE ✅

## 🎯 هدف Phase 2
پیاده‌سازی سیستم ستون‌های custom با قابلیت:
1. ✅ هر لیست حقوق می‌تواند ستون‌های خاص خود را داشته باشد
2. ✅ ستون‌های custom فقط در صورت عدم استفاده قابل حذف هستند
3. ✅ فعال/غیرفعال کردن ستون‌ها به ازای هر لیست حقوق

## 📊 تغییرات Database Schema

### Model جدید: MonthlyPayrollColumnVisibility
```prisma
model MonthlyPayrollColumnVisibility {
  id              String   @id @default(cuid())
  monthlyPayrollId String
  columnConfigId  String
  isVisible       Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  monthlyPayroll  MonthlyPayroll @relation(fields: [monthlyPayrollId], references: [id], onDelete: Cascade)
  columnConfig    PayrollColumnConfig @relation(fields: [columnConfigId], references: [id], onDelete: Cascade)
  
  @@unique([monthlyPayrollId, columnConfigId])
  @@index([monthlyPayrollId])
  @@index([columnConfigId])
}
```

### Relations اضافه شده:
- `MonthlyPayroll.columnVisibility` → `MonthlyPayrollColumnVisibility[]`
- `PayrollColumnConfig.columnVisibility` → `MonthlyPayrollColumnVisibility[]`

## 🔧 API Endpoints جدید

### 1. GET /api/monthly-payroll/[id]/columns
دریافت لیست ستون‌های قابل نمایش برای یک لیست حقوق خاص

**Response:**
```json
{
  "columns": [
    {
      "id": "col_123",
      "fieldName": "monthlySalary",
      "fieldLabel": "مزد ماهانه",
      "category": "benefits",
      "isCustom": false,
      "isActive": true,
      "isVisible": true,  // ← visibility برای این لیست حقوق
      "sortOrder": 1
    }
  ]
}
```

**Logic:**
- اگر visibility setting وجود دارد → از آن استفاده می‌کند
- اگر وجود ندارد → از `isActive` ستون استفاده می‌کند (default)

### 2. PATCH /api/monthly-payroll/[id]/columns
تغییر visibility یک ستون برای یک لیست حقوق خاص

**Request:**
```json
{
  "columnConfigId": "col_123",
  "isVisible": false
}
```

**Response:**
```json
{
  "visibility": {
    "id": "vis_456",
    "monthlyPayrollId": "mp_789",
    "columnConfigId": "col_123",
    "isVisible": false
  }
}
```

## 🛡️ محافظت از حذف ستون‌های Custom

### DELETE /api/payroll-columns/[id] - به‌روزرسانی شده

**قوانین حذف:**
1. ✅ فقط ستون‌های custom قابل حذف هستند (`isCustom: true`)
2. ✅ ستون‌های system فقط قابل غیرفعال کردن هستند
3. ✅ قبل از حذف، چک می‌کند که آیا داده‌ای در `metadata` وجود دارد

**پیام‌های خطا:**
- ستون system: `"Cannot delete system columns. You can only deactivate them."`
- داده موجود: `"Cannot delete column. Data exists in payroll records. Please deactivate instead."`

**Query برای چک کردن داده:**
```typescript
const itemsWithData = await db.payrollItem.findFirst({
  where: {
    AND: [
      { metadata: { not: Prisma.DbNull } },
      {
        metadata: {
          path: [existing.fieldName],
          not: Prisma.JsonNull
        }
      }
    ]
  }
})
```

## 📝 Helper Function: getCellValue

```typescript
const getCellValue = (row: any, fieldName: string): any => {
  // System field (direct property)
  if (fieldName in row && fieldName !== 'metadata') {
    return row[fieldName]
  }
  
  // Custom field (stored in metadata)
  if (row.metadata && typeof row.metadata === 'object') {
    return row.metadata[fieldName] ?? null
  }
  
  return null
}
```

**استفاده:**
```typescript
// System field
const salary = getCellValue(payrollItem, 'monthlySalary')

// Custom field
const customBonus = getCellValue(payrollItem, 'customBonus1')
```

## 🔄 Workflow کامل

### 1. ایجاد ستون Custom
```typescript
POST /api/payroll-columns
{
  "contractId": "contract_123",
  "fieldName": "projectBonus",
  "fieldLabel": "پاداش پروژه",
  "category": "benefits",
  "dataType": "number"
}
```

### 2. تنظیم Visibility برای لیست حقوق خاص
```typescript
PATCH /api/monthly-payroll/mp_789/columns
{
  "columnConfigId": "col_new",
  "isVisible": true
}
```

### 3. ذخیره داده در Bulk Import
```typescript
// در processing bulk import
const customValue = parseFloat(row[customColumnIndex])

await db.payrollItem.create({
  data: {
    // ... system fields
    metadata: {
      projectBonus: customValue  // ← ذخیره در metadata
    }
  }
})
```

### 4. نمایش در جدول
```typescript
// استفاده از getCellValue
const value = getCellValue(payrollItem, 'projectBonus')
```

### 5. حذف ستون (اگر داده ندارد)
```typescript
DELETE /api/payroll-columns/col_new
// ✅ موفق: اگر هیچ داده‌ای در metadata نباشد
// ❌ خطا: اگر داده وجود داشته باشد
```

## ✅ مزایای این معماری

1. **جداسازی کامل**: هر لیست حقوق می‌تواند ستون‌های خاص خود را داشته باشد
2. **امنیت داده**: ستون‌های دارای داده قابل حذف نیستند
3. **انعطاف‌پذیری**: می‌توان ستون‌های جدید اضافه کرد بدون تغییر schema
4. **Backward Compatible**: ستون‌های system همچنان مستقیماً در `PayrollItem` هستند
5. **Performance**: فقط ستون‌های custom در JSON ذخیره می‌شوند

## 📋 Checklist تکمیل

- [x] Schema: `MonthlyPayrollColumnVisibility` model
- [x] Migration: `db push` اجرا شد
- [x] API: GET `/api/monthly-payroll/[id]/columns`
- [x] API: PATCH `/api/monthly-payroll/[id]/columns`
- [x] API: DELETE `/api/payroll-columns/[id]` با محافظت
- [x] Helper: `getCellValue` function
- [x] TypeCheck: بدون خطا
- [ ] UI: Integration در bulk import page
- [ ] UI: Column visibility toggle per monthly payroll
- [ ] Test: End-to-end workflow

## 🎯 مراحل بعدی (UI Integration)

1. به‌روزرسانی bulk import page برای استفاده از `/api/monthly-payroll/[id]/columns`
2. اضافه کردن toggle برای visibility ستون‌ها در هر لیست حقوق
3. استفاده از `getCellValue` در processing و نمایش
4. تست کامل workflow

---
**تاریخ:** 2025-06-02  
**وضعیت:** Phase 2 Backend Complete ✅  
**پیشرفت:** 90% (فقط UI integration باقی مانده)
