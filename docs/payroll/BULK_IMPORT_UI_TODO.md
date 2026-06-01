# TODO: بهبود UI ورود دسته‌ای پرسنل

## وضعیت فعلی

### ✅ کارهای انجام شده

1. **صفحه اول (`/dashboard/personnel/bulk-import/page.tsx`)**
   - ساده‌سازی شد: فقط انتخاب پیمان + آپلود فایل
   - فیلدهای "شیت" و "ردیف عناوین" حذف شدند
   - این تنظیمات به صفحه دوم منتقل می‌شوند

2. **API Route (`/api/personnel/bulk-import/route.ts`)**
   - دیگر `sheetName` و `headerRow` دریافت نمی‌کند
   - لیست شیت‌های موجود را استخراج می‌کند
   - 10 ردیف اول شیت اول را برای پیش‌نمایش ذخیره می‌کند
   - کل workbook را به صورت base64 در `summary.workbookData` ذخیره می‌کند

3. **API Process Route (`/api/personnel/bulk-import/[id]/process/route.ts`)**
   - اعتبارسنجی: کد ملی و کد پرسنلی باید عدد باشند
   - پیام‌های خطا به فارسی (نام، نام خانوادگی، کد ملی، کد پرسنلی)
   - مشکل Prisma با `mobile: null` در query حل شد

---

## 🚧 کار باقی‌مانده: بازنویسی صفحه دوم

### فایل: `apps/payroll/app/dashboard/personnel/bulk-import/[id]/page.tsx`

این صفحه باید کاملاً بازنویسی شود با این ویژگی‌ها:

### مرحله 1: انتخاب شیت
```tsx
<Select value={selectedSheet} onValueChange={setSelectedSheet}>
  <SelectTrigger>
    <SelectValue placeholder="شیت را انتخاب کنید" />
  </SelectTrigger>
  <SelectContent>
    {data.summary.availableSheets.map((sheet) => (
      <SelectItem key={sheet} value={sheet}>
        {sheet}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

### مرحله 2: انتخاب ردیف عناوین ستون‌ها

**به جای input عددی، یک Select با محتوای 10 ردیف اول:**

```tsx
<Select value={headerRowIndex} onValueChange={setHeaderRowIndex}>
  <SelectTrigger>
    <SelectValue placeholder="ردیف عناوین ستون‌ها را انتخاب کنید" />
  </SelectTrigger>
  <SelectContent>
    {previewRows.map((row, index) => (
      <SelectItem key={index} value={String(index)}>
        <div className="flex gap-2 text-xs">
          <span className="font-bold">ردیف {row.rowNumber}:</span>
          <span className="text-muted-foreground">
            {row.cells.slice(0, 5).join(' | ')}
            {row.cells.length > 5 && ' | ...'}
          </span>
        </div>
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

### مرحله 3: استخراج ستون‌ها بعد از انتخاب

وقتی کاربر شیت و ردیف عناوین را انتخاب کرد:

1. از `summary.workbookData` (base64) workbook را بازیابی کن
2. شیت انتخاب شده را بخوان
3. ردیف انتخاب شده را به عنوان header استخراج کن
4. تمام ردیف‌های بعد از header را بخوان و در state ذخیره کن

```tsx
useEffect(() => {
  if (!selectedSheet || headerRowIndex === null || !data) return
  
  // Decode workbook from base64
  const workbookData = data.summary.workbookData
  const buffer = Buffer.from(workbookData, 'base64')
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  
  // Get selected sheet
  const worksheet = workbook.Sheets[selectedSheet]
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null })
  
  // Extract headers from selected row
  const headers = jsonData[headerRowIndex]
    .map(h => String(h || '').trim())
    .filter(h => h !== '')
  
  // Extract all data rows after header
  const dataRows = jsonData.slice(headerRowIndex + 1).map(row => {
    const obj = {}
    headers.forEach((header, index) => {
      obj[header] = row[index]
    })
    return obj
  })
  
  setHeaders(headers)
  setDataRows(dataRows)
  
  // Auto-detect column mapping
  autoDetectMapping(headers)
}, [selectedSheet, headerRowIndex, data])
```

### مرحله 4: تطبیق ستون‌ها (با تشخیص خودکار)

```tsx
const autoDetectMapping = (headers: string[]) => {
  const mapping: Record<string, string> = {}
  
  headers.forEach((header, index) => {
    const normalized = header.trim()
    const uniqueValue = `${header}__${index}` // Unique identifier
    
    if (normalized === 'نام' || normalized === 'نام کارمند') {
      mapping['firstName'] = uniqueValue
    } else if (normalized === 'نام خانوادگی' || normalized === 'نام خانوادگي') {
      mapping['lastName'] = uniqueValue
    } else if (normalized === 'کد ملی' || normalized === 'کد ملي') {
      mapping['nationalCode'] = uniqueValue
    } else if (normalized === 'موبایل' || normalized === 'شماره موبایل') {
      mapping['mobile'] = uniqueValue
    } else if (normalized === 'کد پرسنلی' || normalized === 'کد پرسنلي') {
      mapping['personnelCode'] = uniqueValue
    } else if (normalized === 'تاریخ استخدام') {
      mapping['joinDate'] = uniqueValue
    }
  })
  
  setColumnMapping(mapping)
}
```

### مرحله 5: نمایش تطبیق ستون‌ها

برای هر فیلد سیستم، یک Select نشان بده که کاربر بتواند ستون Excel را انتخاب کند:

```tsx
{FIELD_DEFINITIONS.map((field) => (
  <div key={field.key} className="flex flex-col gap-2">
    <Label>
      {field.label}
      {field.required && <span className="text-destructive">*</span>}
    </Label>
    <Select
      value={columnMapping[field.key] || '__NONE__'}
      onValueChange={(value) => {
        setColumnMapping((prev) => ({
          ...prev,
          [field.key]: value === '__NONE__' ? '' : value,
        }))
      }}
    >
      <SelectTrigger>
        <SelectValue placeholder="ستون را انتخاب کنید" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__NONE__">-- انتخاب نشده --</SelectItem>
        {headers.map((header, index) => (
          <SelectItem key={index} value={`${header}__${index}`}>
            {header}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
))}
```

### مرحله 6: ارسال برای پردازش

وقتی کاربر دکمه "شروع پردازش" را زد:

```tsx
const handleProcess = async () => {
  // Validate required fields
  const missingFields = FIELD_DEFINITIONS.filter(
    (field) => field.required && !columnMapping[field.key]
  )
  
  if (missingFields.length > 0) {
    toast.error(`فیلدهای الزامی: ${missingFields.map(f => f.label).join('، ')}`)
    return
  }
  
  // Send to process API
  const res = await fetch(`/api/personnel/bulk-import/${importId}/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      selectedSheet,
      headerRowIndex: parseInt(headerRowIndex),
      columnMapping,
      importMode,
      overwriteExisting,
    }),
  })
  
  // Handle response...
}
```

---

## تغییرات لازم در API Process Route

فایل: `apps/payroll/app/api/personnel/bulk-import/[id]/process/route.ts`

باید این فیلدهای جدید را دریافت کند:

```typescript
const body = await req.json()
const { 
  selectedSheet,        // نام شیت انتخاب شده
  headerRowIndex,       // ایندکس ردیف عناوین (0-based)
  columnMapping,        // تطبیق ستون‌ها
  importMode, 
  overwriteExisting 
} = body
```

سپس:
1. از `importRecord.summary.workbookData` workbook را بازیابی کند
2. شیت انتخاب شده را بخواند
3. ردیف‌های بعد از header را پردازش کند

---

## نکات مهم

### 1. استفاده از XLSX در Client-Side
در صفحه `[id]/page.tsx` باید `xlsx` را import کنی:
```tsx
import * as XLSX from 'xlsx'
```

### 2. Buffer در Client-Side
برای تبدیل base64 به buffer در مرورگر:
```tsx
const binaryString = atob(workbookData) // base64 to binary
const bytes = new Uint8Array(binaryString.length)
for (let i = 0; i < binaryString.length; i++) {
  bytes[i] = binaryString.charCodeAt(i)
}
const workbook = XLSX.read(bytes, { type: 'array' })
```

### 3. State Management
State های لازم:
```tsx
const [selectedSheet, setSelectedSheet] = useState<string>('')
const [headerRowIndex, setHeaderRowIndex] = useState<string | null>(null)
const [headers, setHeaders] = useState<string[]>([])
const [dataRows, setDataRows] = useState<any[]>([])
const [columnMapping, setColumnMapping] = useState<Record<string, string>>({})
```

### 4. UI Flow
```
1. کاربر وارد صفحه می‌شود
   ↓
2. لیست شیت‌ها و 10 ردیف اول نمایش داده می‌شود
   ↓
3. کاربر شیت را انتخاب می‌کند
   ↓
4. کاربر ردیف عناوین را از select انتخاب می‌کند
   ↓
5. ستون‌ها استخراج می‌شوند و تشخیص خودکار اعمال می‌شود
   ↓
6. کاربر تطبیق ستون‌ها را بررسی/تصحیح می‌کند
   ↓
7. دکمه "شروع پردازش" را می‌زند
   ↓
8. داده‌ها پردازش می‌شوند و نتیجه نمایش داده می‌شود
```

---

## فایل‌های مرتبط

- `apps/payroll/app/dashboard/personnel/bulk-import/page.tsx` ✅ (تکمیل شده)
- `apps/payroll/app/dashboard/personnel/bulk-import/[id]/page.tsx` ❌ (نیاز به بازنویسی)
- `apps/payroll/app/api/personnel/bulk-import/route.ts` ✅ (تکمیل شده)
- `apps/payroll/app/api/personnel/bulk-import/[id]/process/route.ts` ⚠️ (نیاز به تغییرات جزئی)
- `apps/payroll/app/api/personnel/bulk-import/[id]/route.ts` (GET endpoint - احتمالاً نیاز به تغییر ندارد)

---

## تخمین زمان

- بازنویسی صفحه `[id]/page.tsx`: ~2-3 ساعت
- تست و debug: ~1 ساعت
- **جمع**: 3-4 ساعت کار

---

## چک‌لیست نهایی

- [ ] بازنویسی کامل `[id]/page.tsx`
- [ ] اضافه کردن state های جدید
- [ ] پیاده‌سازی select برای شیت
- [ ] پیاده‌سازی select برای ردیف عناوین (با نمایش محتوا)
- [ ] استخراج ستون‌ها بعد از انتخاب
- [ ] تشخیص خودکار ستون‌ها
- [ ] UI تطبیق ستون‌ها
- [ ] تغییر API process route برای دریافت فیلدهای جدید
- [ ] تست کامل flow
- [ ] Typecheck
- [ ] Commit

---

**یادداشت**: این فایل برای ادامه کار در session بعدی آماده شده است.
