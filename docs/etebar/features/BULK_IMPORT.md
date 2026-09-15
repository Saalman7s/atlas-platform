# راهنمای پیاده‌سازی Bulk Import (ورود دسته‌ای)

این سند نحوه پیاده‌سازی کامل ورود دسته‌ای (Bulk Import) از فایل اکسل را توضیح می‌دهد.

## معماری کلی

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐
│   Frontend  │─────▶│  API Route   │─────▶│  Database   │
│  (Upload)   │      │  (Process)   │      │ (ImportLog) │
└─────────────┘      └──────────────┘      └─────────────┘
       │                     │                     │
       │                     ▼                     │
       │            ┌──────────────┐               │
       └───────────▶│ Import Logs  │◀──────────────┘
                    │   (Detail)   │
                    └──────────────┘
```

## مدل دیتابیس

### ImportLog (Generic)

```prisma
model ImportLog {
  id             String       @id @default(uuid())
  organizationId String
  type           ImportType   // PERSONNEL | CREDIT | SUPPLIER | EXPENSE | STORE
  fileName       String
  fileSize       Int
  status         ImportStatus @default(PENDING)
  uploadedById   String
  uploadedAt     DateTime     @default(now())
  processedAt    DateTime?
  totalRows      Int          @default(0)
  successCount   Int          @default(0)
  failureCount   Int          @default(0)
  summary        Json?        // { duration, startRow, mappings, ... }
  errors         Json?        // [{ row, data, message }, ...]
  
  organization   Organization @relation(fields: [organizationId], references: [id])
  uploadedBy     User         @relation("ImportLogUploadedBy", fields: [uploadedById], references: [id])
  
  @@index([organizationId])
  @@index([uploadedById])
  @@index([type])
  @@index([status])
  @@index([uploadedAt])
}

enum ImportType {
  PERSONNEL
  CREDIT
  SUPPLIER
  EXPENSE
  STORE
}

enum ImportStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}
```

### ساختار فیلد errors

```typescript
type ImportError = {
  row: number          // شماره ردیف در اکسل
  data: any           // داده‌های ردیف
  message: string     // پیام خطا
}

// مثال:
{
  "errors": [
    {
      "row": 5,
      "data": {
        "firstName": "علی",
        "lastName": "احمدی",
        "nationalCode": "1234567890",
        "mobile": "09121234567"
      },
      "message": "کد ملی تکراری: 1234567890"
    }
  ]
}
```

## پیاده‌سازی Backend

### 1. API Route: `/api/[entity]/bulk-import/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { importAndValidateExcelData, type ColumnMapping } from '@atlas/excel-import'
import { z } from 'zod'
import { ImportStatus, ImportType } from '@prisma/etebar-client'

// 1. تعریف schema validation
const entityImportSchema = z.object({
  field1: z.string().min(1, 'فیلد 1 الزامی است'),
  field2: z.string().optional().nullable(),
  // ... سایر فیلدها
})

export async function POST(req: NextRequest) {
  try {
    const startTime = Date.now()
    
    // 2. احراز هویت
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    // 3. دریافت user و organizationId
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, organizationId: true },
    })

    if (!user || !['SUPER_ADMIN', 'ADMIN', 'OPERATOR'].includes(user.role)) {
      return NextResponse.json(
        { error: 'شما دسترسی لازم برای این عملیات را ندارید' },
        { status: 403 }
      )
    }

    let organizationId: string | null = null
    
    if (user.role === 'SUPER_ADMIN') {
      organizationId = req.headers.get('x-organization-id')
      if (!organizationId) {
        return NextResponse.json(
          { error: 'لطفاً سازمان را انتخاب کنید' },
          { status: 400 }
        )
      }
    } else {
      organizationId = user.organizationId
      if (!organizationId) {
        return NextResponse.json(
          { error: 'سازمان یافت نشد' },
          { status: 400 }
        )
      }
    }

    // 4. دریافت فایل و mappings
    const formData = await req.formData()
    const file = formData.get('file') as File
    const mappingsStr = formData.get('mappings') as string
    const startRowStr = formData.get('startRow') as string

    if (!file) {
      return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 400 })
    }

    const mappings: Record<number, string> = JSON.parse(mappingsStr)
    const startRow = parseInt(startRowStr, 10)
    const fileSize = file.size

    // 5. تبدیل mappings به ColumnMapping[]
    const columnMappings: ColumnMapping[] = Object.entries(mappings)
      .filter(([_, dbField]) => dbField && dbField !== '__SKIP__')
      .map(([colIndex, dbField]) => ({
        excelColumnIndex: parseInt(colIndex, 10),
        dbField,
        transform: (value: any) => {
          if (value === null || value === undefined || value === '') {
            return null
          }
          return value
        },
      }))

    // 6. خواندن و اعتبارسنجی داده‌ها
    const buffer = Buffer.from(await file.arrayBuffer())
    const result = await importAndValidateExcelData(
      buffer,
      {
        mappings: columnMappings,
        startRow,
      },
      entityImportSchema
    )

    // 7. وارد کردن داده‌های معتبر
    const createdRecords = []
    const errors: Array<{ row: number; data: any; message: string }> = []
    
    for (const data of result.data) {
      try {
        const record = await db.entity.create({
          data: {
            organizationId,
            ...data,
          },
        })
        createdRecords.push(record)
      } catch (error: any) {
        let errorMessage = 'خطا در ذخیره'
        
        // بررسی خطای unique constraint
        if (error.code === 'P2002') {
          const target = error.meta?.target
          if (target?.includes('field1')) {
            errorMessage = `فیلد 1 تکراری: ${data.field1}`
          } else {
            errorMessage = 'اطلاعات تکراری'
          }
        } else {
          errorMessage = error.message || 'خطای نامشخص'
        }
        
        errors.push({
          row: result.data.indexOf(data) + startRow,
          data,
          message: errorMessage,
        })
      }
    }
    
    const processedAt = new Date()
    const duration = Date.now() - startTime

    // 8. ثبت ImportLog
    const importLog = await db.importLog.create({
      data: {
        organizationId,
        type: ImportType.PERSONNEL, // تغییر دهید: CREDIT, SUPPLIER, EXPENSE, STORE
        fileName: file.name,
        fileSize,
        status: errors.length === 0 ? ImportStatus.COMPLETED : ImportStatus.FAILED,
        uploadedById: session.user.id,
        processedAt,
        totalRows: result.data.length,
        successCount: createdRecords.length,
        failureCount: errors.length,
        summary: {
          duration,
          startRow,
          mappings,
        },
        errors: errors.length > 0 ? errors : null,
      },
    })

    // 9. برگرداندن نتیجه
    return NextResponse.json({
      successCount: createdRecords.length,
      failureCount: errors.length,
      importLogId: importLog.id,
    })
  } catch (error: any) {
    console.error('Bulk import error:', error)
    return NextResponse.json(
      { error: error.message || 'خطای سرور' },
      { status: 500 }
    )
  }
}
```

### نکات مهم Backend

1. **Import از `@prisma/etebar-client`** نه `@prisma/client`
2. **ثبت ImportLog** حتماً قبل از return
3. **خطاها را با جزئیات ذخیره کنید** (row, data, message)
4. **duration را محاسبه کنید** برای آمار
5. **status را بر اساس تعداد خطا تعیین کنید**

## پیاده‌سازی Frontend

### 1. صفحه Upload: `/dashboard/[entity]/bulk-import/page.tsx`

```typescript
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/page.tsx

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileUploadZone, ColumnMappingTable, PreviewTable } from './components'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keenicons'
import { analyzeExcelFile, type DetectedColumn } from '@atlas/excel-import'
import { Alert, AlertDescription } from '@/components/ui/alert'

const ENTITY_FIELDS = [
  { value: 'field1', label: 'فیلد 1', required: true },
  { value: 'field2', label: 'فیلد 2', required: false },
  // ... سایر فیلدها
]

type Step = 'upload' | 'mapping' | 'preview'

export default function EntityBulkImportPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [step, setStep] = useState<Step>('upload')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [importing, setImporting] = useState(false)
  
  const [analysisResult, setAnalysisResult] = useState<{
    columns: DetectedColumn[]
    sampleRows: any[][]
    totalRows: number
    dataStartRow: number
  } | null>(null)
  
  const [mappings, setMappings] = useState<Record<number, string>>({})

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    setAnalysisResult(null)
    setMappings({})
    setStep('upload')
  }

  const handleAnalyze = async () => {
    if (!selectedFile) {
      toast.error('لطفاً ابتدا فایل را انتخاب کنید')
      return
    }

    setAnalyzing(true)

    try {
      const result = await analyzeExcelFile(selectedFile)
      setAnalysisResult(result)
      setStep('mapping')
      toast.success(`فایل تحلیل شد: ${result.totalRows} ردیف داده`)
    } catch (error: any) {
      toast.error(error.message || 'خطا در تحلیل فایل')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleMappingChange = (columnIndex: number, dbField: string) => {
    setMappings((prev) => ({
      ...prev,
      [columnIndex]: dbField,
    }))
  }

  const handlePreview = () => {
    const requiredFields = ENTITY_FIELDS.filter((f) => f.required).map((f) => f.value)
    const mappedFields = Object.values(mappings).filter(v => v && v !== '__SKIP__')
    const missingRequired = requiredFields.filter((f) => !mappedFields.includes(f))

    if (missingRequired.length > 0) {
      toast.error(`فیلدهای ضروری نگاشت نشده‌اند: ${missingRequired.join(', ')}`)
      return
    }

    setStep('preview')
  }

  const handleImport = async () => {
    if (!selectedFile || !analysisResult) return

    setImporting(true)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('mappings', JSON.stringify(mappings))
      formData.append('startRow', String(analysisResult.dataStartRow))

      const headers: HeadersInit = {}
      if (session?.user?.organizationId) {
        headers['x-organization-id'] = session.user.organizationId
      }

      const res = await fetch('/api/entity/bulk-import', {
        method: 'POST',
        headers,
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'خطا در وارد کردن داده‌ها')
      }

      toast.success(
        `${data.successCount} رکورد با موفقیت وارد شد${
          data.failureCount > 0 ? ` (${data.failureCount} خطا)` : ''
        }`
      )
      
      // redirect به صفحه جزئیات import log
      if (data.importLogId) {
        router.push(`/dashboard/import-logs/${data.importLogId}`)
      } else {
        router.push('/dashboard/entity')
      }
    } catch (error: any) {
      toast.error(error.message || 'خطا در وارد کردن داده‌ها')
    } finally {
      setImporting(false)
    }
  }

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>ورود دسته‌ای</ToolbarTitle>
          <p className="text-sm text-muted-foreground">
            آپلود فایل اکسل و نگاشت ستون‌ها
          </p>
        </ToolbarHeading>
        <ToolbarActions>
          {/* دکمه‌های مرحله‌بندی */}
        </ToolbarActions>
      </Toolbar>

      {/* محتوای صفحه بر اساس step */}
    </Container>
  )
}
```

### نکات مهم Frontend

1. **حتماً `useSession` استفاده کنید** برای ارسال `x-organization-id`
2. **3 مرحله:** upload → mapping → preview
3. **Redirect به import log** بعد از موفقیت
4. **Toast برای feedback** به کاربر

## صفحات مشترک

### لیست Import Logs: `/dashboard/import-logs`

این صفحه برای **همه** انواع import مشترک است:
- فیلتر بر اساس `type` (PERSONNEL, CREDIT, SUPPLIER, ...)
- فیلتر بر اساس `status` (COMPLETED, FAILED, ...)
- جستجو در `fileName`
- نمایش آمار: successCount, failureCount, totalRows

### جزئیات Import Log: `/dashboard/import-logs/[id]`

نمایش:
- اطلاعات فایل (نام، حجم، تاریخ)
- آمار (کل، موفق، خطا)
- وضعیت (COMPLETED, FAILED, ...)
- **لیست کامل خطاها** با جزئیات هر ردیف

## کامپوننت‌های مشترک

### FileUploadZone

```typescript
// apps/etebar/app/dashboard/[entity]/bulk-import/components/file-upload-zone.tsx

'use client'

import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileUp, X } from 'lucide-react'

interface FileUploadZoneProps {
  file: File | null
  onFileSelect: (file: File) => void
  onFileRemove: () => void
}

export function FileUploadZone({ file, onFileSelect, onFileRemove }: FileUploadZoneProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0])
    }
  }, [onFileSelect])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxFiles: 1,
  })

  if (file) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileUp className="size-8 text-primary" />
              <div>
                <div className="font-medium">{file.name}</div>
                <div className="text-sm text-muted-foreground">
                  {(file.size / 1024).toFixed(2)} کیلوبایت
                </div>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={onFileRemove}>
              <X className="size-4 me-1" />
              حذف
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-12">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
          }`}
        >
          <input {...getInputProps()} />
          <FileUp className="size-12 text-muted-foreground mx-auto mb-4" />
          <div className="text-lg font-medium mb-2">
            {isDragActive ? 'فایل را اینجا رها کنید' : 'فایل اکسل را بکشید و رها کنید'}
          </div>
          <div className="text-sm text-muted-foreground mb-4">
            یا کلیک کنید تا فایل را انتخاب کنید
          </div>
          <div className="text-xs text-muted-foreground">
            فرمت‌های پشتیبانی شده: .xlsx, .xls
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
```

### ColumnMappingTable

```typescript
// نمایش ستون‌های اکسل و نگاشت به فیلدهای دیتابیس
// استفاده از Select برای انتخاب فیلد
// نمایش sample data برای هر ستون
```

### PreviewTable

```typescript
// نمایش پیش‌نمایش داده‌ها قبل از import
// نمایش 10-20 ردیف اول
// نمایش فیلدهای نگاشت شده
```

## Package: @atlas/excel-import

### analyzeExcelFile

```typescript
import { analyzeExcelFile } from '@atlas/excel-import'

const result = await analyzeExcelFile(file)
// result: {
//   columns: DetectedColumn[]
//   sampleRows: any[][]
//   totalRows: number
//   dataStartRow: number
// }
```

### importAndValidateExcelData

```typescript
import { importAndValidateExcelData, type ColumnMapping } from '@atlas/excel-import'

const columnMappings: ColumnMapping[] = [
  {
    excelColumnIndex: 0,
    dbField: 'firstName',
    transform: (value) => value?.toString().trim() || null,
  },
]

const result = await importAndValidateExcelData(
  buffer,
  { mappings: columnMappings, startRow: 2 },
  zodSchema
)
// result: {
//   data: any[]
//   failureCount: number
//   errors: Array<{ row: number; message: string; data: any }>
// }
```

## چک‌لیست پیاده‌سازی

### Backend
- [ ] API route: `/api/[entity]/bulk-import/route.ts`
- [ ] Zod schema برای validation
- [ ] Import از `@prisma/etebar-client`
- [ ] دریافت `organizationId` (SUPER_ADMIN از هدر)
- [ ] ثبت `ImportLog` با جزئیات کامل
- [ ] برگرداندن `importLogId`

### Frontend
- [ ] صفحه upload: `/dashboard/[entity]/bulk-import/page.tsx`
- [ ] کامپوننت‌ها: FileUploadZone, ColumnMappingTable, PreviewTable
- [ ] ارسال هدر `x-organization-id`
- [ ] Redirect به `/dashboard/import-logs/[id]`
- [ ] Toast برای feedback

### Database
- [ ] مدل `ImportLog` در schema
- [ ] Migration ایجاد شده
- [ ] Prisma client generate شده

### Menu
- [ ] لینک به `/dashboard/import-logs` در منو

## مثال‌های واقعی

### پرسنل (Personnel)
- **API:** `apps/etebar/app/api/personnel/bulk-import/route.ts`
- **Frontend:** `apps/etebar/app/dashboard/personnel/bulk-import/page.tsx`
- **Type:** `ImportType.PERSONNEL`

> ⚠️ **این را با «ورود لیست کارکنان و غیبت» اشتباه نگیرید** — از ۱۴۰۵/۰۶ یک wizard کاملاً جدا و
> اختصاصی است (`/dashboard/personnel/roster-import`)، نه گسترشی از این الگوی عمومی. سه قاعدهٔ
> خاص دارد که این الگوی generic پوشش نمی‌دهد: چند برگهٔ یک فایل با انواع لیست مختلف، فرمت نام
> «خانوادگی / نام»، و منطق **snapshot** (هر ورود لیست جدید کل نوع خودش را جایگزین می‌کند —
> کسی که در لیست جدید نباشد `REMOVED` می‌شود، نه حذف). خودش parse را از همان
> `@atlas/excel-import` (پایین همین سند) می‌گیرد، فقط تشخیص سرستون و ساخت plan را جدا پیاده
> می‌کند. جزئیات کامل: [`IDENTITY_VERIFICATION.md`](./IDENTITY_VERIFICATION.md) §۶.۱ و §۷.۱.

### اعتبارات (Credit)
```typescript
// API: /api/credits/bulk-import/route.ts
type: ImportType.CREDIT

// Schema
const creditImportSchema = z.object({
  personnelCode: z.string().min(1),
  monthlyLimit: z.number().positive(),
  // ...
})
```

### فروشگاه‌ها (Supplier)
```typescript
// API: /api/suppliers/bulk-import/route.ts
type: ImportType.SUPPLIER

// Schema
const supplierImportSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  // ...
})
```

### هزینه‌ها (Expense)
```typescript
// API: /api/expenses/bulk-import/route.ts
type: ImportType.EXPENSE

// Schema
const expenseImportSchema = z.object({
  personnelCode: z.string().min(1),
  amount: z.number().positive(),
  date: z.string(),
  // ...
})
```

## خطاهای رایج

### ❌ Import از `@prisma/client`
```typescript
import { ImportStatus } from '@prisma/client' // ❌ اشتباه
```

### ✅ Import از `@prisma/etebar-client`
```typescript
import { ImportStatus } from '@prisma/etebar-client' // ✅ درست
```

### ❌ فراموش کردن await params
```typescript
export async function GET(req, { params }: { params: { id: string } }) {
  const log = await db.importLog.findUnique({ where: { id: params.id } }) // ❌
}
```

### ✅ await params در Next.js 15
```typescript
export async function GET(req, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params // ✅
  const log = await db.importLog.findUnique({ where: { id } })
}
```

### ❌ فراموش کردن ارسال هدر
```typescript
fetch('/api/entity/bulk-import', {
  method: 'POST',
  body: formData, // ❌ بدون هدر
})
```

### ✅ ارسال هدر organizationId
```typescript
const headers: HeadersInit = {}
if (session?.user?.organizationId) {
  headers['x-organization-id'] = session.user.organizationId
}

fetch('/api/entity/bulk-import', {
  method: 'POST',
  headers, // ✅
  body: formData,
})
```

## منابع

- **مدل:** `packages/core/database/prisma/etebar/schema.prisma`
- **Package:** `packages/core/excel-import/`
- **API:** `apps/etebar/app/api/personnel/bulk-import/route.ts`
- **Frontend:** `apps/etebar/app/dashboard/personnel/bulk-import/page.tsx`
- **Import Logs:** `apps/etebar/app/dashboard/import-logs/`
- **Metronic:** `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/`
- **ورود لیست کارکنان و غیبت (wizard جدا، نه این الگو):** [`IDENTITY_VERIFICATION.md`](./IDENTITY_VERIFICATION.md) §۶.۱، §۷.۱ — `apps/etebar/lib/personnel/roster-import/`

---

**آخرین به‌روزرسانی:** 2025-01-15  
**نگهدارنده:** Atlas Platform Team
