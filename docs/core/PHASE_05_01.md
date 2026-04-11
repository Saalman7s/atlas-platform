# فاز 5 — بخش 1: Database Schema و Types

## وضعیت پروژه قبل از شروع این فاز

### ساختار فعلی
```
/home/saeed/projects/atlas-platform/
├── core/
│   ├── apps/
│   │   ├── etebar/        ← سامانه کسر از حقوق — در حال اجرا روی port 3002
│   │   └── payroll/       ← سامانه فیش حقوقی — skeleton آماده، روی port 3003
│   └── packages/
│       ├── database/      ← Prisma schema مشترک
│       ├── auth/          ← NextAuth + RBAC
│       ├── types/         ← TypeScript types مشترک
│       ├── config/
│       └── ui/
├── docker-compose.dev.yml     ← هر دو app تعریف شده‌اند
└── node_modules/          ← root — هر دو app از اینجا resolve می‌کنند
```

### نکات فنی حیاتی قبل از شروع

#### ⚠️ تداخل نام مدل‌ها در Schema
در `packages/core/database/prisma/schema.prisma` مدل‌های زیر **از قبل وجود دارند** و با etebar کار می‌کنند:
- `model Contract` ← قرارداد اعتبار etebar (با supplierId، organizationId) — **کاملاً متفاوت**
- `model Personnel` ← پرسنل سازمان etebar (با organizationId) — **کاملاً متفاوت**

بنابراین مدل‌های payroll باید با پیشوند `Payroll` نامگذاری شوند:
- `PayrollContract` ← پیمان فیش حقوقی
- `PayrollPersonnel` ← پرسنل فیش حقوقی  
- `Payslip` ← فیش حقوقی
- `OTP` ← کد یکبارمصرف برای ورود پرسنل

#### ⚠️ Role های موجود در Schema
```
enum Role {
  SUPER_ADMIN
  ADMIN
  OPERATOR
  SUPPLIER
  ORGANIZATION_ADMIN
  PERSONNEL
}
```
> **`FINANCIAL_MANAGER` در Role enum وجود ندارد.** برای مدیر مالی از `ADMIN` یا `ORGANIZATION_ADMIN` استفاده کن.
> در این فاز مدیریت پیمان‌ها فقط توسط `ADMIN` و `SUPER_ADMIN` انجام می‌شود.

#### ⚠️ نحوه صحیح getServerSession در API routes
```ts
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

const session = await getServerSession(authOptions)
```
> تابع `getServerSession()` بدون پارامتر از `@atlas/auth` **کار نمی‌کند** — باید `authOptions` پاس شود.

#### ⚠️ import از @atlas/database در API routes
```ts
import { prisma } from '@atlas/database'
// یا
import { db } from '@/lib/db'  // که خودش re-export از @atlas/database است
```

---

## تسک 1.1: اضافه کردن مدل‌های Payroll به Schema

### فایل: `packages/core/database/prisma/schema.prisma`

مدل‌های زیر را به **انتهای فایل** اضافه کن (بعد از مدل Promotion):

```prisma
// ─── Payroll Models ──────────────────────────────────────────

// PayrollContract (پیمان فیش حقوقی)
// نکته: نام PayrollContract است نه Contract — چون Contract از etebar قبلاً وجود دارد
model PayrollContract {
  id                 String             @id @default(cuid())
  name               String
  city               String
  startDate          DateTime
  endDate            DateTime?
  isActive           Boolean            @default(true)
  managerUserId      String?
  managerUser        User?              @relation("PayrollContractManager", fields: [managerUserId], references: [id])
  personnel          PayrollPersonnel[]
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

  @@index([managerUserId])
  @@index([isActive])
}

// PayrollPersonnel (پرسنل فیش حقوقی)
// نکته: نام PayrollPersonnel است نه Personnel — چون Personnel از etebar قبلاً وجود دارد
model PayrollPersonnel {
  id             String           @id @default(cuid())
  firstName      String
  lastName       String
  nationalCode   String           @unique
  mobile         String           @unique
  personnelCode  String
  contractId     String
  contract       PayrollContract  @relation(fields: [contractId], references: [id])
  joinDate       DateTime
  leaveDate      DateTime?
  isActive       Boolean          @default(true)
  payslips       Payslip[]
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt

  @@index([contractId])
  @@index([nationalCode])
  @@index([personnelCode])
  @@index([mobile])
  @@index([isActive])
}

// Payslip (فیش حقوقی)
model Payslip {
  id            String           @id @default(cuid())
  personnelId   String
  personnel     PayrollPersonnel @relation(fields: [personnelId], references: [id])
  month         Int
  year          Int
  fileUrl       String
  fileType      String           // 'image' | 'pdf'
  uploadedById  String
  uploadedBy    User             @relation("PayslipUploader", fields: [uploadedById], references: [id])
  uploadType    String           // 'single' | 'bulk'
  status        String           @default("success") // 'success' | 'failed' | 'unassigned'
  createdAt     DateTime         @default(now())
  updatedAt     DateTime         @updatedAt

  @@unique([personnelId, month, year])
  @@index([personnelId])
  @@index([month, year])
  @@index([uploadedById])
}

// OTP (کد یکبارمصرف برای ورود پرسنل)
model OTP {
  id        String   @id @default(cuid())
  mobile    String
  code      String
  expiresAt DateTime
  attempts  Int      @default(0)
  isUsed    Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([mobile])
  @@index([expiresAt])
}
```

### Relations به User — اضافه کن به model User (در بخش relations):
```prisma
  // اضافه کردن به model User (بعد از آخرین relation موجود):
  managedPayrollContracts  PayrollContract[]  @relation("PayrollContractManager")
  uploadedPayslips         Payslip[]          @relation("PayslipUploader")
```

### دستورات اجرا (در container یا با prisma CLI):
```bash
# اجرا از root پروژه — از داخل container etebar
docker compose exec etebar-app sh -c "
  cd /app && \
  node_modules/.bin/prisma migrate dev \
    --schema=./packages/core/database/prisma/schema.prisma \
    --name add_payroll_models
"
```

### چک‌لیست:
- [x] مدل‌ها به انتهای schema.prisma اضافه شدند
- [x] Relations به model User اضافه شدند
- [x] Migration بدون خطا اجرا شد
- [x] Prisma Client تولید شد (migrate dev این کار را خودکار می‌کند)

### کامیت:
```bash
git add packages/core/database/prisma/
git commit -m "feat(database): add payroll models (PayrollContract, PayrollPersonnel, Payslip, OTP)"
```

---

## تسک 1.2: اضافه کردن Types به @atlas/types

### فایل جدید: `packages/core/types/payroll.ts`

```typescript
export interface PayrollContractType {
  id: string
  name: string
  city: string
  startDate: Date
  endDate?: Date | null
  isActive: boolean
  managerUserId?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface PayrollPersonnelType {
  id: string
  firstName: string
  lastName: string
  nationalCode: string
  mobile: string
  personnelCode: string
  contractId: string
  joinDate: Date
  leaveDate?: Date | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface PayslipType {
  id: string
  personnelId: string
  month: number
  year: number
  fileUrl: string
  fileType: 'image' | 'pdf'
  uploadedById: string
  uploadType: 'single' | 'bulk'
  status: 'success' | 'failed' | 'unassigned'
  createdAt: Date
  updatedAt: Date
}

export interface CreatePayrollContractInput {
  name: string
  city: string
  startDate: Date
  endDate?: Date
  managerUserId?: string
}

export interface CreatePayrollPersonnelInput {
  firstName: string
  lastName: string
  nationalCode: string
  mobile: string
  personnelCode: string
  contractId: string
  joinDate: Date
}

export interface BulkUploadResult {
  total: number
  success: number
  failed: number
  unassigned: number
  details: Array<{
    fileName: string
    status: 'success' | 'failed' | 'unassigned'
    message?: string
    personnelName?: string
  }>
}
```

### ویرایش `packages/core/types/index.ts`:
```typescript
// خط زیر را اضافه کن
export * from './payroll'
```

### دستورات:
```bash
cat > packages/core/types/payroll.ts << 'EOF'
[محتوای بالا]
EOF

echo "export * from './payroll'" >> packages/core/types/index.ts
```

### کامیت:
```bash
git add packages/core/types/
git commit -m "feat(types): add payroll types"
```

---

## خلاصه بخش 1

✅ مدل‌های Prisma با نام‌های صحیح (پیشوند `Payroll`) اضافه شدند  
✅ Migration اجرا شد  
✅ Types مشترک در `@atlas/types` اضافه شدند  
⏭️ بخش بعدی: فایل `PHASE_05_02.md` — API Routes پیمان‌ها و پرسنل
