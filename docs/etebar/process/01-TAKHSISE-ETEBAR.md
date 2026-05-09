# فرایند تخصیص اعتبار (Credit Allocation)

## خلاصه فرایند

سیستم دو روش برای تخصیص اعتبار ماهیانه به پرسنل دارد:

1. **درخواست انفرادی**: کارمند یا اپراتور به صورت دستی درخواست اعتبار ثبت می‌کند
2. **ورود تجمیعی**: مالی ماهیانه فایل Excel با لیست اعتبارات به‌روز را ارسال می‌کند

## انواع پرسنل

### 1. رسمی / قراردادی (PERMANENT / CONTRACT)
- اعتبار ماهیانه دارند
- اقساط از حقوق کسر می‌شود
- سه نوع استخدام رسمی:
  - استخدام قدیم (OLD_HIRE)
  - بند واو (CLAUSE_VAV)
  - بند دال (CLAUSE_DAL)

### 2. ارکان ثالث (THIRD_PARTY)
- اعتبار ماهیانه ندارند
- خرید با چک انجام می‌دهند
- فقط معرفی‌نامه صادر می‌شود (اثبات اشتغال)
- فروشنده مستقیماً چک دریافت می‌کند

## ساختار داده

### Personnel Model
```prisma
model Personnel {
  // اطلاعات پایه
  personnelCode        String
  nationalCode         String
  firstName            String
  lastName             String
  mobile               String
  
  // اطلاعات سازمانی
  organizationalUnitId String?              // واحد سازمانی (از چارت)
  position             String?              // سمت
  workCity             String?              // شهر محل خدمت
  
  // اطلاعات استخدامی
  employmentType       EmploymentType       // PERMANENT | CONTRACT | THIRD_PARTY
  permanentType        PermanentType?       // OLD_HIRE | CLAUSE_VAV | CLAUSE_DAL
  employmentDate       DateTime?
  employmentStatus     EmploymentStatus     // ACTIVE | RETIRED
  isCooperativeMember  Boolean              // عضو تعاونی؟
  
  // اطلاعات مالی
  bankName             String?
  bankAccount          String?
  shebaNumber          String?
  cardNumber           String?              // شماره کارت
  
  // اعتبار (محاسبه‌ای)
  monthlyLimit         Decimal              // سقف ماهیانه (از CreditRequest)
  currentDebt          Decimal              // بدهی جاری
}
```

### OrganizationalUnit Model
```prisma
model OrganizationalUnit {
  id             String   @id @default(uuid())
  organizationId String
  code           String   // مثل "1.1.4.2"
  title          String   // مثل "حسابداری حقوق و دستمزد"
  level          Int      // عمق در درخت (0 = ریشه)
  type           String   // نوع واحد (مدیریت، واحد، ستاد، ...)
  parentId       String?  // واحد بالادستی
  
  parent         OrganizationalUnit?  @relation("OrgUnitHierarchy", fields: [parentId])
  children       OrganizationalUnit[] @relation("OrgUnitHierarchy")
  personnel      Personnel[]
}
```

## فرایند 1: درخواست انفرادی

### مراحل
1. کارمند یا اپراتور وارد پنل می‌شود
2. درخواست اعتبار جدید ثبت می‌کند
3. مالی درخواست را بررسی می‌کند
4. مالی مبلغ اعتبار ماهیانه را تأیید می‌کند
5. سیستم `monthlyLimit` پرسنل را به‌روز می‌کند

### API Endpoints
```
POST   /api/credits              # ثبت درخواست جدید
GET    /api/credits              # لیست درخواست‌ها
GET    /api/credits/:id          # جزئیات یک درخواست
PATCH  /api/credits/:id/review   # بررسی و تأیید/رد
```

### وضعیت‌های درخواست
- `PENDING`: در انتظار بررسی
- `FINANCIAL_REVIEW`: در حال بررسی مالی
- `APPROVED`: تأیید شده (اعتبار فعال)
- `REJECTED`: رد شده
- `SUSPENDED`: تعلیق شده

## فرایند 2: ورود تجمیعی (Bulk Import)

### ساختار فایل Excel
```
| نام | نام خانوادگی | کد پرسنلی | کد ملی | اعتبار ماهیانه |
|-----|--------------|-----------|--------|----------------|
| رضا | کریمی        | P001      | 085... | 30000000       |
| ...
```

### منطق Import
1. فایل Excel آپلود می‌شود
2. سیستم هر ردیف را پردازش می‌کند:
   - جستجو با `personnelCode` + `nationalCode`
   - فیلتر: فقط `employmentType IN (PERMANENT, CONTRACT)`
   - محاسبه اختلاف با اعتبار قبلی
3. گزارش تولید می‌شود:
   - **به‌روز شده**: پرسنلی که اعتبارشان تغییر کرد
   - **بدون تغییر**: اعتبار یکسان بود
   - **یافت نشد**: کد پرسنلی در سیستم نیست
   - **ارکان ثالث**: در لیست بود ولی نوع استخدامشان THIRD_PARTY است
   - **جدید**: در لیست Excel هست ولی در سیستم نیست (نیاز به ایجاد پروفایل)

### محاسبه اعتبار واقعی
```
اعتبار قابل استفاده = اعتبار ماهیانه - مجموع اقساط جاری ماه
```

**مثال:**
- اعتبار ماهیانه: 30,000,000 ریال
- اقساط جاری (از خریدهای قبلی): 5,000,000 ریال
- **اعتبار قابل استفاده: 25,000,000 ریال**

### API Endpoints
```
POST   /api/credits/bulk-import           # آپلود فایل Excel
GET    /api/credits/bulk-import/:id       # وضعیت import
GET    /api/credits/bulk-import/:id/report # دانلود گزارش
```

### گزارش به‌روزرسانی
```json
{
  "importId": "uuid",
  "importedAt": "2025-04-15T10:30:00Z",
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
      "message": "پرسنل در سیستم یافت نشد"
    }
  ]
}
```

## تسک‌های پیاده‌سازی

### Backend

#### 1. API: Bulk Import Upload
- [ ] `POST /api/credits/bulk-import`
- [ ] پارس فایل Excel (xlsx)
- [ ] اعتبارسنجی ستون‌ها
- [ ] ذخیره فایل موقت
- [ ] ایجاد رکورد `CreditImport` در دیتابیس
- [ ] شروع پردازش async (job queue)

#### 2. Job: Process Bulk Import
- [ ] خواندن فایل Excel
- [ ] برای هر ردیف:
  - [ ] جستجوی پرسنل با `personnelCode` + `nationalCode`
  - [ ] چک کردن `employmentType`
  - [ ] محاسبه diff
  - [ ] به‌روزرسانی `monthlyLimit` در `Personnel`
  - [ ] ثبت لاگ تغییرات در `ActivityLog`
- [ ] تولید گزارش نهایی
- [ ] ارسال نوتیفیکیشن به admin

#### 3. API: Import Report
- [ ] `GET /api/credits/bulk-import/:id`
- [ ] `GET /api/credits/bulk-import/:id/report` (دانلود Excel)

#### 4. Model: CreditImport
```prisma
model CreditImport {
  id            String   @id @default(uuid())
  organizationId String
  fileName      String
  fileSize      Int
  status        String   // PENDING | PROCESSING | COMPLETED | FAILED
  uploadedById  String
  uploadedAt    DateTime @default(now())
  processedAt   DateTime?
  summary       Json?    // {total, updated, notFound, ...}
  report        Json?    // آرایه details
  errorMessage  String?
}
```

### Frontend

#### 1. صفحه Bulk Import
- [ ] `/dashboard/credits/bulk-import`
- [ ] فرم آپلود فایل Excel
- [ ] نمایش پیشنمایش (preview) قبل از import
- [ ] دکمه تأیید و شروع import
- [ ] نمایش progress bar

#### 2. صفحه گزارش Import
- [ ] `/dashboard/credits/bulk-import/:id`
- [ ] نمایش summary (کارت‌های آماری)
- [ ] جدول details با فیلتر و جستجو
- [ ] دکمه دانلود گزارش Excel
- [ ] highlight تغییرات (سبز: افزایش، قرمز: کاهش)

#### 3. کامپوننت: ImportStatusBadge
- [ ] نمایش وضعیت import با رنگ مناسب
- [ ] آیکون متناسب با status

#### 4. کامپوننت: CreditDiffDisplay
- [ ] نمایش اختلاف اعتبار با فرمت مناسب
- [ ] رنگ سبز برای افزایش، قرمز برای کاهش

### Database

#### 1. Migration: Add CreditImport Table
- [ ] ایجاد جدول `CreditImport`
- [ ] ایجاد index روی `organizationId` و `uploadedById`

#### 2. Seed: Sample Data
- [ ] ایجاد چند نمونه import برای تست

### Testing

#### 1. Unit Tests
- [ ] تست پارس Excel
- [ ] تست محاسبه diff
- [ ] تست فیلتر employmentType

#### 2. Integration Tests
- [ ] تست کامل فرایند import
- [ ] تست گزارش‌گیری

#### 3. E2E Tests
- [ ] تست آپلود فایل از UI
- [ ] تست نمایش گزارش

## نکات مهم

### 1. همزمانی (Concurrency)
- اگر دو import همزمان اجرا شوند، آخرین مقدار اعمال می‌شود
- لاگ تغییرات در `ActivityLog` ثبت می‌شود

### 2. Rollback
- امکان rollback خودکار نیست
- در صورت خطا، باید دستی اصلاح شود
- گزارش تغییرات برای بازگشت دستی موجود است

### 3. Validation
- کد ملی باید معتبر باشد (الگوریتم چک‌دیجیت)
- کد پرسنلی باید unique باشد
- مبلغ اعتبار باید عدد مثبت باشد

### 4. Performance
- برای لیست‌های بزرگ (>1000 ردیف)، از job queue استفاده شود
- پردازش batch به batch (هر 100 ردیف)

### 5. Security
- فقط `SUPER_ADMIN` و `ADMIN` می‌توانند import کنند
- فایل آپلودی باید اسکن ویروس شود
- حداکثر سایز فایل: 10MB

## مثال کد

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

function parseExcel(buffer: Buffer): ExcelRow[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  const data = XLSX.utils.sheet_to_json<any>(sheet)
  
  return data.map(row => ({
    firstName: row['نام'],
    lastName: row['نام خانوادگی'],
    personnelCode: row['کد پرسنلی'],
    nationalCode: row['کد ملی'],
    monthlyLimit: parseInt(row['اعتبار ماهیانه']),
  }))
}
```

### Backend: Process Import
```typescript
async function processBulkImport(importId: string) {
  const importRecord = await db.creditImport.findUnique({ where: { id: importId } })
  const rows = parseExcel(importRecord.fileBuffer)
  
  const results = []
  for (const row of rows) {
    const personnel = await db.personnel.findFirst({
      where: {
        personnelCode: row.personnelCode,
        nationalCode: row.nationalCode,
        employmentType: { in: ['PERMANENT', 'CONTRACT'] },
      },
    })
    
    if (!personnel) {
      results.push({ ...row, status: 'not_found' })
      continue
    }
    
    const oldLimit = personnel.monthlyLimit
    const newLimit = row.monthlyLimit
    const diff = newLimit - oldLimit
    
    if (diff !== 0) {
      await db.personnel.update({
        where: { id: personnel.id },
        data: { monthlyLimit: newLimit },
      })
      
      await db.activityLog.create({
        data: {
          action: 'UPDATE',
          entity: 'Personnel',
          entityId: personnel.id,
          description: `به‌روزرسانی اعتبار: ${oldLimit} ← ${newLimit}`,
        },
      })
      
      results.push({ ...row, status: 'updated', oldLimit, newLimit, diff })
    } else {
      results.push({ ...row, status: 'unchanged' })
    }
  }
  
  await db.creditImport.update({
    where: { id: importId },
    data: {
      status: 'COMPLETED',
      processedAt: new Date(),
      report: results,
    },
  })
}
```

## منابع

- [Prisma Schema](../../../packages/core/database/prisma/etebar/schema.prisma)
- [Personnel API](../../../apps/etebar/app/api/personnel/)
- [Credits API](../../../apps/etebar/app/api/credits/)
