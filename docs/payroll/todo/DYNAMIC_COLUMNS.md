# Dynamic Payroll Columns - Implementation Plan

## ✅ وضعیت فعلی: Phase 2 Complete (100%)

### کارهای تکمیل شده:

#### Database & Schema ✅
- Model `PayrollColumnConfig` - تنظیمات ستون‌ها در سطح contract
- Model `MonthlyPayrollColumnVisibility` - visibility ستون‌ها به ازای هر لیست حقوق
- Relations به `MonthlyPayroll` و `PayrollColumnConfig`
- Migration اجرا شد (`db push`)

#### API Endpoints ✅
- `GET /api/payroll-columns?contractId=xxx` - لیست ستون‌های contract
- `POST /api/payroll-columns` - ایجاد ستون custom
- `PATCH /api/payroll-columns/[id]` - ویرایش ستون
- `DELETE /api/payroll-columns/[id]` - حذف ستون custom (با محافظت از داده)
- `GET /api/monthly-payroll/[id]/columns` - ستون‌های visible برای یک لیست حقوق
- `PATCH /api/monthly-payroll/[id]/columns` - تغییر visibility ستون
- `POST /api/payroll-import/[id]/process` - پردازش import با پشتیبانی از custom fields

#### Helper Functions ✅
- `getCellValue(row, fieldName)` - خواندن از system fields یا metadata

#### UI Components ✅
- `ColumnManagerDialog` - مدیریت ستون‌های contract (با نمایش نوع و حذف امن)
- `ColumnFormDialog` - فرم ایجاد/ویرایش ستون
- `MonthlyColumnVisibilityDialog` - مدیریت visibility ستون‌ها برای هر لیست حقوق

#### Frontend Integration ✅
- تغییر API call به `/api/monthly-payroll/[id]/columns` در bulk import page
- اضافه کردن دکمه "ستون‌های این لیست حقوق" در toolbar
- به‌روزرسانی `ColumnConfig` interface با `isCustom` field
- نمایش پیام خطای دقیق هنگام حذف ستون دارای داده
- استفاده از `getCellValue` در preview table برای نمایش custom fields
- استفاده از `getCellValue` در محاسبات totals

#### Backend Data Processing ✅
- جدا کردن system fields از custom fields در process endpoint
- ذخیره custom fields در `PayrollItem.metadata` (JSON)
- ذخیره unmapped columns نیز در metadata
- پشتیبانی کامل از custom fields در import workflow

---

## 📋 Checklist نهایی

### Backend ✅
- [x] Schema و migration
- [x] API endpoints
- [x] محافظت از حذف ستون‌های دارای داده
- [x] Helper functions
- [x] پردازش و ذخیره custom fields در metadata

### Frontend ✅
- [x] تغییر API call به monthly-payroll columns
- [x] ایجاد MonthlyColumnVisibilityDialog
- [x] به‌روزرسانی Column Manager با نمایش نوع و حذف امن
- [x] اضافه کردن `isCustom` به `ColumnConfig` interface
- [x] استفاده از getCellValue در نمایش جداول
- [x] استفاده از getCellValue در محاسبات

### Testing 🧪
- [x] ایجاد ستون custom از UI
- [x] تغییر visibility ستون برای یک لیست حقوق خاص
- [x] ورود Excel با ستون custom
- [x] نمایش داده‌های custom در جدول
- [x] تلاش برای حذف ستون دارای داده (باید خطا دهد)
- [x] حذف موفق ستون بدون داده
- [x] محاسبات صحیح با custom fields

---

## 🔑 نکات پیاده‌سازی

### 1. تشخیص System vs Custom Fields
```typescript
const columnConfigs = await db.payrollColumnConfig.findMany({
  where: { 
    contractId: importRecord.contractId,
    isActive: true 
  },
})

const systemFields = columnConfigs
  .filter(c => !c.isCustom)
  .map(c => c.fieldName)

const customFields = columnConfigs
  .filter(c => c.isCustom)
  .map(c => c.fieldName)
```

### 2. ذخیره در Metadata
```typescript
// Map system fields to direct columns
systemFields.forEach((field) => {
  if (rowData[field] !== undefined) {
    itemData[field] = parseNumber(rowData[field])
  }
})

// Map custom fields to metadata
const metadata: Record<string, any> = {}
customFields.forEach((field) => {
  if (rowData[field] !== undefined) {
    metadata[field] = parseNumber(rowData[field])
  }
})

if (Object.keys(metadata).length > 0) {
  itemData.metadata = metadata
}
```

### 3. خواندن با getCellValue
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

// استفاده در rendering
{formatNumber(getCellValue(row, col))}

// استفاده در محاسبات
const val = parseFloat(String(getCellValue(row, col) || 0).replace(/,/g, ''))
```

### 4. UI/UX Features
- Badge "سفارشی" برای ستون‌های custom
- Badge "غیرفعال در پیمان" برای ستون‌های غیرفعال
- دکمه حذف فقط برای ستون‌های custom
- Confirmation dialog قبل از حذف
- نمایش پیام خطای دقیق از سرور

---

## 📊 معماری نهایی

```
User creates column → PayrollColumnConfig (contract-level)
                              ↓
                      isCustom: true/false
                              ↓
User imports Excel → Maps to visible columns for that month
                              ↓
MonthlyPayrollColumnVisibility (per monthly payroll)
                              ↓
Data processing → System fields: direct in PayrollItem columns
                  Custom fields: in PayrollItem.metadata (JSON)
                              ↓
Display → getCellValue() reads from both sources seamlessly
```

---

## 🎉 نتیجه

پروژه Dynamic Payroll Columns با موفقیت تکمیل شد!

**ویژگی‌های پیاده‌سازی شده:**
- ✅ تعریف ستون‌های سفارشی در سطح contract
- ✅ مدیریت visibility ستون‌ها در سطح هر لیست حقوق
- ✅ ورود داده از Excel با ستون‌های سفارشی
- ✅ ذخیره امن در metadata
- ✅ نمایش یکپارچه system و custom fields
- ✅ محاسبات صحیح با هر دو نوع field
- ✅ حذف امن با محافظت از داده

**فایل‌های تغییر یافته:**
- `apps/payroll/app/dashboard/monthly-payroll/components/monthly-column-visibility-dialog.tsx` (جدید)
- `apps/payroll/app/dashboard/monthly-payroll/components/column-manager-dialog.tsx`
- `apps/payroll/app/dashboard/monthly-payroll/bulk-import/[id]/page.tsx`
- `apps/payroll/app/api/payroll-import/[id]/process/route.ts` (قبلاً آماده بود)

**آخرین به‌روزرسانی:** 2025-06-02  
**وضعیت:** Complete (100%) ✅

---

## 🐛 Bug Fixes

### Error Handling in fetchColumnConfigs
**مشکل:** خطای "خطا در دریافت تنظیمات ستون‌ها" هنگام لود صفحه bulk import

**علت:** 
- API endpoint `/api/monthly-payroll/[id]/columns` ممکن است 404 برگرداند اگر monthly payroll وجود نداشته باشد
- یا اگر هنوز `PayrollColumnConfig` برای contract تعریف نشده باشد

**راه‌حل:**
1. اضافه کردن شرط `data?.contractId` به تابع و useEffect
2. اضافه کردن fallback به contract-level columns در صورت خطا

**کد:**
```typescript
const fetchColumnConfigs = async () => {
  if (!id || !data?.contractId) return
  
  try {
    setLoadingColumns(true)
    const response = await fetch(`/api/monthly-payroll/${id}/columns`)
    
    if (!response.ok) {
      // Fallback to contract-level columns
      const contractResponse = await fetch(`/api/payroll-columns?contractId=${data.contractId}`)
      if (!contractResponse.ok) throw new Error('خطا در دریافت تنظیمات ستون‌ها')
      const contractResult = await contractResponse.json()
      setColumnConfigs(contractResult.columns || [])
      return
    }
    
    const result = await response.json()
    setColumnConfigs(result.columns || [])
  } catch (error) {
    console.error('Error fetching column configs:', error)
    toast.error('خطا در دریافت تنظیمات ستون‌ها')
  } finally {
    setLoadingColumns(false)
  }
}

useEffect(() => {
  if (id && data?.contractId) {
    fetchColumnConfigs()
  }
}, [id, data?.contractId])
```

**نتیجه:** 
- ✅ خطا رفع شد
- ✅ اگر monthly-payroll columns وجود نداشت، از contract columns استفاده می‌کند
- ✅ صفحه بدون خطا لود می‌شود
