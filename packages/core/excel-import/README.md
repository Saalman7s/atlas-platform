# @atlas/excel-import

پکیج عمومی برای وارد کردن داده‌ها از فایل‌های اکسل با قابلیت تحلیل خودکار، نگاشت ستون‌ها و اعتبارسنجی.

## ویژگی‌ها

- 📊 تحلیل خودکار فایل اکسل و تشخیص نوع داده‌های ستون‌ها
- 🔄 نگاشت انعطاف‌پذیر ستون‌های اکسل به فیلدهای دیتابیس
- ✅ اعتبارسنجی داده‌ها با Zod
- 🌐 پشتیبانی از Browser و Node.js
- 🎯 تبدیل خودکار داده‌ها
- 📝 گزارش خطاهای دقیق برای هر ردیف

## نصب

این پکیج به صورت workspace package در monorepo استفاده می‌شود:

```json
{
  "dependencies": {
    "@atlas/excel-import": "workspace:*"
  }
}
```

## استفاده

### 1. تحلیل فایل اکسل

```typescript
import { analyzeExcelFile } from '@atlas/excel-import'

const file = // File object from input
const result = await analyzeExcelFile(file)

console.log(result.totalRows) // تعداد کل ردیف‌ها
console.log(result.columns) // لیست ستون‌ها با نوع داده و نمونه مقادیر
console.log(result.sampleRows) // نمونه ردیف‌ها
```

### 2. وارد کردن داده‌ها با نگاشت

```typescript
import { importExcelData, type ColumnMapping } from '@atlas/excel-import'

const mappings: ColumnMapping[] = [
  { excelColumnIndex: 0, dbField: 'firstName' },
  { excelColumnIndex: 1, dbField: 'lastName' },
  { 
    excelColumnIndex: 2, 
    dbField: 'email',
    transform: (value) => value?.toLowerCase()
  }
]

const result = await importExcelData(file, {
  mappings,
  startRow: 1, // ردیف شروع داده‌ها (بعد از هدر)
})

console.log(result.successCount) // تعداد موفق
console.log(result.data) // داده‌های پردازش شده
console.log(result.errors) // خطاها
```

### 3. وارد کردن با اعتبارسنجی Zod

```typescript
import { importAndValidateExcelData } from '@atlas/excel-import'
import { z } from 'zod'

const schema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional(),
})

const result = await importAndValidateExcelData(file, {
  mappings,
  startRow: 1,
}, schema)

// فقط داده‌های معتبر در result.data قرار می‌گیرند
// خطاهای اعتبارسنجی در result.errors
```

## API

### `analyzeExcelFile(file: File | Buffer): Promise<ExcelAnalysisResult>`

تحلیل فایل اکسل و استخراج اطلاعات ستون‌ها.

**بازگشتی:**
```typescript
{
  totalRows: number
  dataStartRow: number
  columns: DetectedColumn[]
  sampleRows: any[][]
}
```

### `importExcelData<T>(file, config): Promise<ImportResult<T>>`

وارد کردن داده‌ها با اعمال نگاشت.

**پارامترها:**
- `file`: فایل اکسل (File یا Buffer)
- `config.mappings`: نگاشت ستون‌ها
- `config.startRow`: ردیف شروع (پیش‌فرض: 1)
- `config.maxRows`: حداکثر تعداد ردیف (اختیاری)

### `importAndValidateExcelData<T>(file, config, schema): Promise<ImportResult<T>>`

وارد کردن داده‌ها با اعتبارسنجی Zod.

## مثال کامل (Next.js API Route)

```typescript
// app/api/personnel/bulk-import/route.ts
import { importAndValidateExcelData } from '@atlas/excel-import'
import { z } from 'zod'

const schema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email().optional(),
})

export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const file = formData.get('file') as File
  const mappings = JSON.parse(formData.get('mappings') as string)
  
  const buffer = Buffer.from(await file.arrayBuffer())
  
  const result = await importAndValidateExcelData(
    buffer,
    { mappings, startRow: 1 },
    schema
  )
  
  // ذخیره result.data در دیتابیس
  
  return NextResponse.json({
    successCount: result.successCount,
    failureCount: result.failureCount,
    errors: result.errors
  })
}
```

## نوع داده‌ها

### `DetectedColumn`

```typescript
{
  excelHeader: string        // نام ستون در اکسل
  columnIndex: number        // ایندکس ستون (0-based)
  type: ColumnType          // 'string' | 'number' | 'date' | 'boolean'
  sampleValues: any[]       // نمونه مقادیر (حداکثر 3)
}
```

### `ColumnMapping`

```typescript
{
  excelColumnIndex: number
  dbField: string
  transform?: (value: any) => any  // تابع تبدیل اختیاری
}
```

### `ImportResult<T>`

```typescript
{
  successCount: number
  failureCount: number
  data: T[]
  errors: Array<{
    row: number
    message: string
    data?: any
  }>
}
```

## وابستگی‌ها

- `xlsx`: خواندن فایل‌های اکسل
- `zod`: اعتبارسنجی (peer dependency)

## لایسنس

Private - Atlas Platform
