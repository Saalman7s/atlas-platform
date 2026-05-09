# فرایند تخصیص اعتبار (Credit Allocation Process)

## نمای کلی

این سند فرایند تخصیص و به‌روزرسانی اعتبار ماهیانه پرسنل را شرح می‌دهد. دو مسیر اصلی وجود دارد:

1. **درخواست انفرادی (Manual Request)**: کارمند یا اپراتور به صورت دستی درخواست اعتبار ثبت می‌کند
2. **ورود تجمیعی (Bulk Import)**: مالی ماهیانه فایل Excel با لیست اعتبارات به‌روز ارسال می‌کند

---

## انواع پرسنل و قوانین اعتبار

### 1. رسمی / قراردادی (PERMANENT / CONTRACT)
- **دارای اعتبار ماهیانه**: بله
- **نحوه پرداخت اقساط**: کسر از حقوق
- **انواع استخدام رسمی**:
  - `OLD_HIRE`: استخدام قدیم
  - `CLAUSE_VAV`: بند واو
  - `CLAUSE_DAL`: بند دال

### 2. ارکان ثالث (THIRD_PARTY)
- **دارای اعتبار ماهیانه**: خیر
- **نحوه پرداخت**: چک (مستقیم به فروشنده)
- **نقش سیستم**: صدور معرفی‌نامه (اثبات اشتغال)
- **نمایش اقساط**: فقط برای اطلاع فروشنده (تأیید پرداخت توسط فروشگاه)

---

## ساختار داده‌ها

### Personnel Model (Updated)
```prisma
model Personnel {
  // شناسایی
  personnelCode        String   @unique
  nationalCode         String   @unique
  firstName            String
  lastName             String
  mobile               String   @unique
  
  // سازمانی
  organizationalUnitId String?
  position             String?
  workCity             String?              // از لیست شهرهای خراسان رضوی
  
  // استخدامی
  employmentType       EmploymentType       // PERMANENT | CONTRACT | THIRD_PARTY
  permanentType        PermanentType?       // OLD_HIRE | CLAUSE_VAV | CLAUSE_DAL
  employmentDate       DateTime?
  employmentStatus     EmploymentStatus     // ACTIVE | RETIRED
  isCooperativeMember  Boolean @default(false)
  
  // مالی
  bankName             String?
  bankAccount          String?
  shebaNumber          String?
  cardNumber           String?
  
  // اعتبار (محاسبه‌ای)
  monthlyLimit         Decimal @default(0)  // سقف ماهیانه (از مالی)
  currentDebt          Decimal @default(0)  // بدهی جاری
  
  // روابط
  organizationalUnit   OrganizationalUnit? @relation(...)
  creditRequests       CreditRequest[]
  installments         Installment[]
}
```

### OrganizationalUnit Model (New)
```prisma
model OrganizationalUnit {
  id             String   @id @default(uuid())
  organizationId String
  code           String   // مثل "1.1.4.2"
  title          String   // مثل "حسابداری حقوق و دستمزد"
  level          Int      // عمق در درخت (0 = ریشه)
  type           String   // نوع: مدیریت، واحد، ستاد، پروژه، ...
  parentId       String?
  
  parent         OrganizationalUnit?  @relation("OrgUnitHierarchy")
  children       OrganizationalUnit[] @relation("OrgUnitHierarchy")
  personnel      Personnel[]
  
  @@unique([organizationId, code])
}
```

### CreditImport Model (To Be Created)
```prisma
model CreditImport {
  id             String    @id @default(uuid())
  organizationId String
  fileName       String
  fileSize       Int
  status         ImportStatus  // PENDING | PROCESSING | COMPLETED | FAILED
  uploadedById   String
  uploadedAt     DateTime  @default(now())
  processedAt    DateTime?
  summary        Json?     // {total, updated, unchanged, notFound, ...}
  report         Json?     // آرایه details
  errorMessage   String?
  
  uploadedBy     User      @relation(...)
  organization   Organization @relation(...)
}

enum ImportStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}
```

---

## فرایند 1: درخواست انفرادی (Manual Credit Request)

### مراحل
1. **ثبت درخواست**: کارمند یا اپراتور درخواست اعتبار جدید ایجاد می‌کند
2. **بررسی مالی**: واحد مالی درخواست را بررسی می‌کند
3. **تأیید/رد**: مالی مبلغ اعتبار ماهیانه را تأیید یا رد می‌کند
4. **به‌روزرسانی**: در صورت تأیید، `Personnel.monthlyLimit` به‌روز می‌شود

### API Endpoints (Existing)
```
POST   /api/credits              # ثبت درخواست جدید
GET    /api/credits              # لیست درخواست‌ها
GET    /api/credits/:id          # جزئیات یک درخواست
PATCH  /api/credits/:id/review   # بررسی و تأیید/رد
```

### وضعیت‌های CreditRequest
- `PENDING`: در انتظار بررسی
- `FINANCIAL_REVIEW`: در حال بررسی مالی
- `APPROVED`: تأیید شده → `Personnel.monthlyLimit` به‌روز شد
- `REJECTED`: رد شده
- `SUSPENDED`: تعلیق شده

---

## فرایند 2: ورود تجمیعی (Bulk Import)

### ساختار فایل Excel ورودی
```
| نام | نام خانوادگی | کد پرسنلی | کد ملی     | اعتبار ماهیانه |
|-----|--------------|-----------|------------|----------------|
| رضا | کریمی        | P001      | 0851234567 | 30000000       |
| مریم| احمدی        | P002      | 0852345678 | 25000000       |
```

**ستون‌های الزامی:**
- نام
- نام خانوادگی
- کد پرسنلی
- کد ملی
- اعتبار ماهیانه

### منطق پردازش

#### مرحله 1: Validation
```typescript
for (const row of excelRows) {
  // 1. جستجوی پرسنل
  const personnel = await db.personnel.findFirst({
    where: {
      personnelCode: row.personnelCode,
      nationalCode: row.nationalCode,
    },
  })
  
  // 2. چک نوع استخدام
  if (personnel && personnel.employmentType === 'THIRD_PARTY') {
    results.push({ ...row, status: 'third_party_skipped' })
    continue
  }
  
  if (!personnel) {
    results.push({ ...row, status: 'not_found' })
    continue
  }
  
  // 3. محاسبه diff
  const oldLimit = personnel.monthlyLimit
  const newLimit = row.monthlyLimit
  const diff = newLimit - oldLimit
  
  if (diff === 0) {
    results.push({ ...row, status: 'unchanged' })
  } else {
    // 4. به‌روزرسانی
    await db.personnel.update({
      where: { id: personnel.id },
      data: { monthlyLimit: newLimit },
    })
    
    // 5. ثبت لاگ
    await db.activityLog.create({
      data: {
        action: 'UPDATE_CREDIT',
        entity: 'Personnel',
        entityId: personnel.id,
        description: `به‌روزرسانی اعتبار: ${oldLimit} ← ${newLimit} (تفاوت: ${diff})`,
        metadata: { importId, oldLimit, newLimit, diff },
      },
    })
    
    results.push({ ...row, status: 'updated', oldLimit, newLimit, diff })
  }
}
```

#### مرحله 2: گزارش‌گیری
```json
{
  "importId": "uuid",
  "importedAt": "2025-05-09T10:30:00Z",
  "importedBy": "admin@etebar.local",
  "summary": {
    "total": 150,
    "updated": 120,
    "unchanged": 20,
    "notFound": 5,
    "thirdPartySkipped": 3,
    "newPersonnel": 2
  },
  "details": [
    {
      "personnelCode": "P001",
      "nationalCode": "0851234567",
      "name": "رضا کریمی",
      "status": "updated",
      "oldLimit": "25000000",
      "newLimit": "30000000",
      "diff": "+5000000"
    },
    {
      "personnelCode": "P999",
      "nationalCode": "0859999999",
      "name": "علی احمدی",
      "status": "not_found",
      "message": "پرسنل در سیستم یافت نشد - نیاز به ایجاد پروفایل"
    },
    {
      "personnelCode": "P050",
      "nationalCode": "0855555555",
      "name": "حسین رضایی",
      "status": "third_party_skipped",
      "message": "پرسنل ارکان ثالث - اعتبار ماهیانه ندارد"
    }
  ]
}
```

### محاسبه اعتبار قابل استفاده

**فرمول:**
```
اعتبار قابل استفاده = monthlyLimit - SUM(installments.monthAmount WHERE status=ACTIVE)
```

**مثال:**
- اعتبار ماهیانه (از مالی): `30,000,000` ریال
- اقساط جاری این ماه: `5,000,000` ریال
- **اعتبار قابل استفاده: `25,000,000` ریال**

**نکته مهم:** اگر کارمند در طی ماه از طریق مالی شرکت وام بگیرد، اعتبار ماهیانه‌اش کاهش می‌یابد. در اوایل ماه بعد که مالی لیست جدید می‌دهد، این تغییرات اعمال می‌شود.

---

## تسک‌های پیاده‌سازی

### Phase 1: Backend - Bulk Import Core

#### ✅ Completed (Schema & Seed)
- [x] Update Personnel schema (organizationalUnitId, permanentType, etc.)
- [x] Create OrganizationalUnit model
- [x] Load organizational chart (91 units)
- [x] Add Khorasan cities list
- [x] Fix TypeScript errors in API routes

#### ✅ Completed: Database
- [x] **Migration**: Create `CreditImport` table
  ```sql
  CREATE TABLE "CreditImport" (
    "id" TEXT PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP DEFAULT NOW(),
    "processedAt" TIMESTAMP,
    "summary" JSONB,
    "report" JSONB,
    "errorMessage" TEXT,
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id"),
    FOREIGN KEY ("uploadedById") REFERENCES "User"("id")
  );
  ```
- [x] Add indexes: `organizationId`, `uploadedById`, `status`

#### ✅ Completed: API Routes (Backend)

**1. Upload Endpoint**
- [x] `POST /api/credits/bulk-import`
  - [x] Accept `multipart/form-data` (Excel file)
  - [x] Validate file type (`.xlsx`, `.xls`)
  - [x] Validate file size (max 10MB)
  - [x] Parse Excel using `xlsx` library
  - [x] Validate required columns
  - [x] Create `CreditImport` record with status `PENDING`
  - [x] Process synchronously (async job optional for later)
  - [x] Return `importId`

**2. Processing Job**
- [x] Processing logic (inline in route handler)
  - [x] Update status to `PROCESSING`
  - [x] For each row:
    - [x] Find personnel by `personnelCode` + `nationalCode`
    - [x] Check `employmentType` (skip THIRD_PARTY)
    - [x] Calculate diff
    - [x] Update `Personnel.monthlyLimit`
    - [x] Create `ActivityLog` entry
  - [x] Generate summary & detailed report
  - [x] Update status to `COMPLETED` or `FAILED`
  - [x] Send notification to uploader

**3. Report Endpoints**
- [x] `GET /api/credits/bulk-import` - List all imports
- [x] `GET /api/credits/bulk-import/:id` - Get import details
- [ ] `GET /api/credits/bulk-import/:id/report` - Download Excel report

#### ✅ Completed: Utilities
- [x] Excel parsing (inline with `xlsx` library)
- [x] Row validation (inline)
- [x] Diff calculation (inline)

**Note:** Utilities are currently inline in the route handler. Can be extracted to separate files if needed for reusability.

### Phase 2: Frontend - Bulk Import UI

#### ✅ Completed: Pages

**1. Upload Page**
- [x] `/dashboard/credits/bulk-import`
  - [x] File upload dropzone (custom component)
  - [x] Validation errors display
  - [x] Submit button
  - [x] Progress indicator
  - [x] Help guide sidebar

**2. Import List Page**
- [x] `/dashboard/credits/bulk-import/history`
  - [x] Table with: fileName, uploadedAt, status, summary
  - [x] DataGrid with pagination
  - [x] Link to detail page

**3. Import Detail Page**
- [x] `/dashboard/credits/bulk-import/[id]`
  - [x] Summary cards (total, updated, unchanged, notFound, etc.)
  - [x] Detailed table with filters:
    - [x] Status filter (updated, unchanged, not_found, etc.)
    - [x] Search by personnelCode, name
  - [x] Diff highlighting (green: increase, red: decrease)
  - [ ] Download report button (Excel) - TODO for later

#### ✅ Completed: Components

**1. FileUploadZone**
- [x] File drag & drop support
- [x] File validation (type, size)
- [x] Error display
- [x] Selected file preview
- [x] Help text with guidelines

**2. ImportStatusBadge**
- [x] Status labels in Persian
- [x] Color variants: PENDING=warning, PROCESSING=info, COMPLETED=success, FAILED=destructive

**3. CreditDiffDisplay**
- [x] Old value with strikethrough
- [x] New value highlighted
- [x] Diff badge with arrow (green for increase, red for decrease)
- [x] Persian number formatting

**4. ImportSummaryCards**
- [x] 6 KPI cards: Total, Updated, Unchanged, Not Found, Third Party Skipped, Errors
- [x] Icon + color coding
- [x] Persian number formatting

#### 📝 Notes
- All components follow Metronic UI patterns from `vendor/metronic/`
- Source references added to all files
- RTL support with `start`/`end` classes
- Persian dates with `toJalaliDateTime`
- TypeScript strict mode: ✅ No errors

### Phase 3: Testing & Validation

#### 🔲 TODO: Unit Tests
- [ ] `excel-parser.test.ts` - Test Excel parsing
- [ ] `credit-diff-calculator.test.ts` - Test diff calculation
- [ ] `credit-import-validator.test.ts` - Test validation logic

#### 🔲 TODO: Integration Tests
- [ ] `bulk-import.test.ts` - Test full import flow
- [ ] Test scenarios:
  - [ ] Valid file with all updates
  - [ ] File with not_found personnel
  - [ ] File with THIRD_PARTY personnel
  - [ ] File with invalid data
  - [ ] Large file (1000+ rows)

#### 🔲 TODO: E2E Tests
- [ ] Upload file from UI
- [ ] View import progress
- [ ] Download report
- [ ] Verify Personnel.monthlyLimit updated

### Phase 4: Documentation & Deployment

#### 🔲 TODO: Documentation
- [ ] API documentation (Swagger/OpenAPI)
- [ ] User guide (how to prepare Excel file)
- [ ] Admin guide (how to review imports)

#### 🔲 TODO: Deployment
- [ ] Add environment variables
- [ ] Configure file storage (S3 or local)
- [ ] Set up job queue (BullMQ or similar)
- [ ] Add monitoring/alerts

---

## نکات مهم

### 1. همزمانی (Concurrency)
- اگر دو import همزمان اجرا شوند، آخرین مقدار اعمال می‌شود
- تمام تغییرات در `ActivityLog` ثبت می‌شوند
- امکان بازگشت (rollback) از طریق لاگ‌ها

### 2. Validation Rules
- **کد ملی**: باید معتبر باشد (الگوریتم چک‌دیجیت)
- **کد پرسنلی**: باید در سیستم موجود باشد
- **اعتبار ماهیانه**: باید عدد مثبت باشد
- **نوع استخدام**: فقط PERMANENT و CONTRACT

### 3. Performance
- برای لیست‌های بزرگ (>1000 ردیف): استفاده از job queue
- پردازش batch به batch (هر 100 ردیف)
- Timeout: 5 دقیقه برای هر import

### 4. Security
- فقط `SUPER_ADMIN` و `ADMIN` می‌توانند import کنند
- فایل آپلودی باید اسکن ویروس شود
- حداکثر سایز فایل: 10MB
- فایل‌های آپلود شده پس از 30 روز حذف می‌شوند

### 5. Error Handling
- خطاهای پارس Excel: نمایش خط و ستون خطا
- خطاهای validation: نمایش لیست خطاها
- خطاهای دیتابیس: rollback و retry
- خطاهای timeout: ذخیره وضعیت و ادامه بعداً

---

## مثال‌های کد

### Backend: Parse Excel
```typescript
import * as XLSX from 'xlsx'

interface ExcelRow {
  firstName: string
  lastName: string
  personnelCode: string
  nationalCode: string
  monthlyLimit: number
}

export function parseExcel(buffer: Buffer): ExcelRow[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  const data = XLSX.utils.sheet_to_json<any>(sheet)
  
  return data.map((row, index) => {
    if (!row['نام'] || !row['کد پرسنلی']) {
      throw new Error(`ردیف ${index + 2}: ستون‌های الزامی خالی است`)
    }
    
    return {
      firstName: row['نام'],
      lastName: row['نام خانوادگی'],
      personnelCode: row['کد پرسنلی'],
      nationalCode: row['کد ملی'],
      monthlyLimit: parseInt(row['اعتبار ماهیانه']),
    }
  })
}
```

### Backend: Process Import
```typescript
export async function processBulkImport(importId: string) {
  const importRecord = await db.creditImport.findUnique({ 
    where: { id: importId },
    include: { uploadedBy: true },
  })
  
  await db.creditImport.update({
    where: { id: importId },
    data: { status: 'PROCESSING' },
  })
  
  try {
    const rows = parseExcel(importRecord.fileBuffer)
    const results = []
    
    for (const row of rows) {
      const personnel = await db.personnel.findFirst({
        where: {
          personnelCode: row.personnelCode,
          nationalCode: row.nationalCode,
        },
      })
      
      if (!personnel) {
        results.push({ ...row, status: 'not_found' })
        continue
      }
      
      if (personnel.employmentType === 'THIRD_PARTY') {
        results.push({ ...row, status: 'third_party_skipped' })
        continue
      }
      
      const oldLimit = personnel.monthlyLimit.toNumber()
      const newLimit = row.monthlyLimit
      const diff = newLimit - oldLimit
      
      if (diff !== 0) {
        await db.personnel.update({
          where: { id: personnel.id },
          data: { monthlyLimit: newLimit },
        })
        
        await db.activityLog.create({
          data: {
            userId: importRecord.uploadedById,
            action: 'UPDATE_CREDIT',
            entity: 'Personnel',
            entityId: personnel.id,
            description: `به‌روزرسانی اعتبار: ${oldLimit.toLocaleString('fa-IR')} ← ${newLimit.toLocaleString('fa-IR')}`,
            metadata: { importId, oldLimit, newLimit, diff },
          },
        })
        
        results.push({ ...row, status: 'updated', oldLimit, newLimit, diff })
      } else {
        results.push({ ...row, status: 'unchanged' })
      }
    }
    
    const summary = {
      total: results.length,
      updated: results.filter(r => r.status === 'updated').length,
      unchanged: results.filter(r => r.status === 'unchanged').length,
      notFound: results.filter(r => r.status === 'not_found').length,
      thirdPartySkipped: results.filter(r => r.status === 'third_party_skipped').length,
    }
    
    await db.creditImport.update({
      where: { id: importId },
      data: {
        status: 'COMPLETED',
        processedAt: new Date(),
        summary,
        report: results,
      },
    })
    
    // Send notification
    await db.notification.create({
      data: {
        userId: importRecord.uploadedById,
        type: 'IMPORT_COMPLETED',
        title: 'ورود تجمیعی اعتبارات تکمیل شد',
        message: `${summary.updated} پرسنل به‌روز شد، ${summary.notFound} یافت نشد`,
        link: `/dashboard/credits/bulk-import/${importId}`,
      },
    })
    
  } catch (error) {
    await db.creditImport.update({
      where: { id: importId },
      data: {
        status: 'FAILED',
        errorMessage: error.message,
      },
    })
    throw error
  }
}
```

### Frontend: Upload Page
```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export default function BulkImportPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  
  const handleUpload = async () => {
    if (!file) return
    
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    
    try {
      const res = await fetch('/api/credits/bulk-import', {
        method: 'POST',
        body: formData,
      })
      
      const data = await res.json()
      
      if (data.success) {
        router.push(`/dashboard/credits/bulk-import/${data.importId}`)
      }
    } catch (error) {
      console.error(error)
    } finally {
      setUploading(false)
    }
  }
  
  return (
    <div className="container mx-auto p-6">
      <Card className="p-6">
        <h1 className="text-2xl font-bold mb-4">ورود تجمیعی اعتبارات</h1>
        
        <div className="mb-4">
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>
        
        <Button onClick={handleUpload} disabled={!file || uploading}>
          {uploading ? 'در حال آپلود...' : 'آپلود و پردازش'}
        </Button>
      </Card>
    </div>
  )
}
```

---

## منابع

- [Prisma Schema](../../../packages/core/database/prisma/etebar/schema.prisma)
- [Personnel API](../../../apps/etebar/app/api/personnel/)
- [Credits API](../../../apps/etebar/app/api/credits/)
- [CHANGELOG](../CHANGELOG.md)
- [PROJECT_CONTEXT](../PROJECT_CONTEXT.md)
