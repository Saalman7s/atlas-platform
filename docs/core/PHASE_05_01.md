# فاز 5: پیاده‌سازی ویژگی‌های App فیش حقوقی (Payroll)

بر اساس پروپوزال سامانه فیش حقوقی، این فاز شامل 7 بخش اصلی است:

---

## بخش 1: تنظیمات Database و Schema

### تسک 1.1: اضافه کردن Schema پیمان‌ها، پرسنل و فیش‌ها به Prisma

#### محتوای اضافه شدنی به `packages/database/prisma/schema.prisma`:

```prisma
// Contract (پیمان)
model Contract {
  id            String    @id @default(cuid())
  name          String
  city          String
  startDate     DateTime
  endDate       DateTime?
  isActive      Boolean   @default(true)
  financialManagerId String?
  financialManager   User?  @relation("ContractManager", fields: [financialManagerId], references: [id])
  personnel     Personnel[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  @@index([financialManagerId])
  @@index([isActive])
}

// Personnel (پرسنل)
model Personnel {
  id              String    @id @default(cuid())
  firstName       String
  lastName        String
  nationalCode    String    @unique
  mobile          String    @unique
  personnelCode   String
  contractId      String
  contract        Contract  @relation(fields: [contractId], references: [id])
  joinDate        DateTime
  leaveDate       DateTime?
  isActive        Boolean   @default(true)
  payslips        Payslip[]
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  @@index([contractId])
  @@index([nationalCode])
  @@index([personnelCode])
  @@index([mobile])
  @@index([isActive])
}

// Payslip (فیش حقوقی)
model Payslip {
  id            String    @id @default(cuid())
  personnelId   String
  personnel     Personnel @relation(fields: [personnelId], references: [id])
  month         Int       // 1-12
  year          Int
  fileUrl       String
  fileType      String    // 'image' or 'pdf'
  uploadedById  String
  uploadedBy    User      @relation("PayslipUploader", fields: [uploadedById], references: [id])
  uploadType    String    // 'single' or 'bulk'
  status        String    @default("success") // 'success', 'failed', 'unassigned'
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  @@unique([personnelId, month, year])
  @@index([personnelId])
  @@index([month, year])
  @@index([uploadedById])
}

// OTP for personnel login
model OTP {
  id          String    @id @default(cuid())
  mobile      String
  code        String
  expiresAt   DateTime
  attempts    Int       @default(0)
  isUsed      Boolean   @default(false)
  createdAt   DateTime  @default(now())

  @@index([mobile])
  @@index([expiresAt])
}
```

#### محتوای اضافه شدنی به model User (برای relations):

```prisma
model User {
  // ... فیلدهای موجود
  managedContracts  Contract[]  @relation("ContractManager")
  uploadedPayslips  Payslip[]   @relation("PayslipUploader")
}
```

#### دستورات:

```bash
cd core/packages/database

# باز کردن schema.prisma و اضافه کردن models بالا
# (این کار را دستی انجام بده یا با append)

# ایجاد migration
pnpm prisma migrate dev --name add_payroll_models

# تولید Prisma Client
pnpm prisma generate
```

#### چک‌لیست:
- [ ] Models به schema.prisma اضافه شدند
- [ ] Migration بدون خطا ایجاد شد
- [ ] Prisma Client تولید شد
- [ ] Relations به درستی تعریف شدند

#### کامیت:
```bash
git add .
git commit -m "feat(database): add payroll models (Contract, Personnel, Payslip, OTP)"
```

#### گزارش:
✅ تسک 1.1 انجام شد: Schema پیمان‌ها، پرسنل و فیش‌ها
💾 کامیت: feat(database): add payroll models
⏭️ تسک بعدی: Types مشترک


---

### تسک 1.2: اضافه کردن Types به @etebar/types

#### محتوای فایل `packages/types/src/payroll.ts`:

```typescript
export interface Contract {
  id: string
  name: string
  city: string
  startDate: Date
  endDate?: Date | null
  isActive: boolean
  financialManagerId?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface Personnel {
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

export interface Payslip {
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

export interface CreateContractInput {
  name: string
  city: string
  startDate: Date
  endDate?: Date
  financialManagerId?: string
}

export interface CreatePersonnelInput {
  firstName: string
  lastName: string
  nationalCode: string
  mobile: string
  personnelCode: string
  contractId: string
  joinDate: Date
}

export interface UploadPayslipInput {
  personnelId: string
  month: number
  year: number
  file: File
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
  }>
}
```

#### دستورات:

```bash
cd core/packages/types

cat > src/payroll.ts << 'EOF'
[محتوای بالا]
EOF

# آپدیت index.ts
echo "export * from './payroll'" >> src/index.ts
```

#### کامیت:
```bash
git add .
git commit -m "feat(types): add payroll types"
```

#### گزارش:
✅ تسک 1.2 انجام شد: Types پیمان‌ها، پرسنل و فیش‌ها
💾 کامیت: feat(types): add payroll types
⏭️ بخش بعدی: API Routes


---

## بخش 2: API Routes برای مدیریت پیمان‌ها

### تسک 2.1: API لیست و ایجاد پیمان

#### محتوای فایل `apps/payroll/app/api/contracts/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@etebar/auth'
import { prisma } from '@etebar/database'

export async function GET(req: NextRequest) {
  const session = await getServerSession()
  
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const contracts = await prisma.contract.findMany({
    where: session.user.role === 'FINANCIAL_MANAGER' 
      ? { financialManagerId: session.user.id }
      : {},
    include: {
      financialManager: {
        select: { name: true, email: true }
      },
      _count: {
        select: { personnel: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return NextResponse.json(contracts)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession()
  
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { name, city, startDate, endDate, financialManagerId } = body

  const contract = await prisma.contract.create({
    data: {
      name,
      city,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      financialManagerId
    }
  })

  return NextResponse.json(contract, { status: 201 })
}
```

#### دستورات:

```bash
cd core/apps/payroll

mkdir -p app/api/contracts

cat > app/api/contracts/route.ts << 'EOF'
[محتوای بالا]
EOF
```

#### کامیت:
```bash
git add app/api/contracts
git commit -m "feat(payroll): add contracts API endpoints"
```

#### گزارش:
✅ تسک 2.1 انجام شد: API لیست و ایجاد پیمان
💾 کامیت: feat(payroll): add contracts API endpoints
⏭️ تسک بعدی: API ویرایش پیمان


---

### تسک 2.2: API ویرایش و غیرفعال‌سازی پیمان

#### محتوای فایل `apps/payroll/app/api/contracts/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@etebar/auth'
import { prisma } from '@etebar/database'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession()
  
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { name, city, startDate, endDate, financialManagerId, isActive } = body

  const contract = await prisma.contract.update({
    where: { id: params.id },
    data: {
      ...(name && { name }),
      ...(city && { city }),
      ...(startDate && { startDate: new Date(startDate) }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      ...(financialManagerId !== undefined && { financialManagerId }),
      ...(isActive !== undefined && { isActive })
    }
  })

  return NextResponse.json(contract)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession()
  
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await prisma.contract.update({
    where: { id: params.id },
    data: { isActive: false }
  })

  return NextResponse.json({ success: true })
}
```

#### دستورات:

```bash
mkdir -p app/api/contracts/[id]

cat > app/api/contracts/[id]/route.ts << 'EOF'
[محتوای بالا]
EOF
```

#### کامیت:
```bash
git add app/api/contracts/[id]
git commit -m "feat(payroll): add contract update/deactivate endpoints"
```

#### گزارش:
✅ تسک 2.2 انجام شد: API ویرایش و غیرفعال‌سازی پیمان
💾 کامیت: feat(payroll): add contract update/deactivate endpoints
⏭️ بخش بعدی: API پرسنل
