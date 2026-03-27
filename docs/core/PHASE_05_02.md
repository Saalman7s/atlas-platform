# فاز 5 (ادامه): پیاده‌سازی ویژگی‌های App فیش حقوقی

---

## بخش 3: API Routes برای مدیریت پرسنل

### تسک 3.1: API لیست و ایجاد پرسنل

> **منبع:** پروپوزال صفحه ۲، بخش ۴.۳ — «افزودن پرسنل به پیمان توسط مدیر مالی (نام، نام خانوادگی، کد ملی، شماره موبایل، کد پرسنلی)» + «جستجو و فیلتر پرسنل بر اساس نام، کد ملی، کد پرسنلی و وضعیت»

#### محتوای فایل `apps/payroll/app/api/personnel/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@etebar/auth'
import { prisma } from '@etebar/database'

// GET /api/personnel?contractId=xxx&search=xxx&status=active|inactive&page=1&limit=20
export async function GET(req: NextRequest) {
  const session = await getServerSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const contractId = searchParams.get('contractId')
  const search = searchParams.get('search')
  const status = searchParams.get('status') // 'active' | 'inactive' | null (all)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const skip = (page - 1) * limit

  // مدیر مالی فقط پرسنل پیمان خودش را می‌بیند
  const contractFilter =
    session.user.role === 'FINANCIAL_MANAGER'
      ? { contractId: session.user.managedContractId }
      : contractId
        ? { contractId }
        : {}

  const statusFilter =
    status === 'active'
      ? { isActive: true }
      : status === 'inactive'
        ? { isActive: false }
        : {}

  // جستجو بر اساس نام، کد ملی، کد پرسنلی
  const searchFilter = search
    ? {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' as const } },
          { lastName: { contains: search, mode: 'insensitive' as const } },
          { nationalCode: { contains: search } },
          { personnelCode: { contains: search } },
        ],
      }
    : {}

  const where = {
    ...contractFilter,
    ...statusFilter,
    ...searchFilter,
  }

  const [personnel, total] = await Promise.all([
    prisma.personnel.findMany({
      where,
      include: {
        contract: {
          select: { id: true, name: true, city: true },
        },
        _count: {
          select: { payslips: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.personnel.count({ where }),
  ])

  return NextResponse.json({
    data: personnel,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
}

// POST /api/personnel
export async function POST(req: NextRequest) {
  const session = await getServerSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // فقط مدیر مالی و ادمین می‌توانند پرسنل اضافه کنند
  if (!['ADMIN', 'FINANCIAL_MANAGER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { firstName, lastName, nationalCode, mobile, personnelCode, contractId, joinDate } = body

  // Validation
  if (!firstName || !lastName || !nationalCode || !mobile || !personnelCode || !contractId || !joinDate) {
    return NextResponse.json(
      { error: 'تمام فیلدها الزامی هستند' },
      { status: 400 }
    )
  }

  // مدیر مالی فقط برای پیمان خودش می‌تواند پرسنل اضافه کند
  if (session.user.role === 'FINANCIAL_MANAGER') {
    const contract = await prisma.contract.findFirst({
      where: { id: contractId, financialManagerId: session.user.id },
    })
    if (!contract) {
      return NextResponse.json(
        { error: 'شما دسترسی به این پیمان ندارید' },
        { status: 403 }
      )
    }
  }

  // بررسی تکراری نبودن کد ملی
  const existingByNationalCode = await prisma.personnel.findUnique({
    where: { nationalCode },
  })
  if (existingByNationalCode) {
    return NextResponse.json(
      { error: 'پرسنلی با این کد ملی قبلاً ثبت شده است' },
      { status: 409 }
    )
  }

  // بررسی تکراری نبودن شماره موبایل
  const existingByMobile = await prisma.personnel.findUnique({
    where: { mobile },
  })
  if (existingByMobile) {
    return NextResponse.json(
      { error: 'پرسنلی با این شماره موبایل قبلاً ثبت شده است' },
      { status: 409 }
    )
  }

  const personnel = await prisma.personnel.create({
    data: {
      firstName,
      lastName,
      nationalCode,
      mobile,
      personnelCode,
      contractId,
      joinDate: new Date(joinDate),
    },
    include: {
      contract: {
        select: { id: true, name: true, city: true },
      },
    },
  })

  return NextResponse.json(personnel, { status: 201 })
}
```

#### دستورات:

```bash
cd core/apps/payroll

mkdir -p app/api/personnel

cat > app/api/personnel/route.ts << 'ROUTE_EOF'
# [محتوای بالا]
ROUTE_EOF
```

#### چک‌لیست:
- [ ] فایل `app/api/personnel/route.ts` ایجاد شد
- [ ] GET با فیلتر contractId، search، status، pagination کار می‌کند
- [ ] POST با validation کامل (فیلدهای الزامی، unique check) کار می‌کند
- [ ] دسترسی مدیر مالی محدود به پیمان خودش است
- [ ] Type check بدون خطا: `pnpm --filter payroll type-check`

#### کامیت:
```bash
git add .
git commit -m "feat(payroll): add personnel list/create API with search, filter & pagination"
```

#### گزارش:
✅ تسک 3.1 انجام شد: API لیست و ایجاد پرسنل
  - GET با جستجو (نام/کدملی/کدپرسنلی)، فیلتر وضعیت، صفحه‌بندی
  - POST با validation و بررسی تکراری بودن کدملی و موبایل
  - محدودیت دسترسی مدیر مالی به پیمان خودش
💾 کامیت: feat(payroll): add personnel list/create API
⏭️ تسک بعدی: API ویرایش و غیرفعال‌سازی پرسنل


---

### تسک 3.2: API ویرایش و غیرفعال‌سازی پرسنل

> **منبع:** پروپوزال صفحه ۲ — «ویرایش اطلاعات پرسنل» + «غیرفعالسازی پرسنل (خروج از پیمان) بدون حذف سوابق»

#### محتوای فایل `apps/payroll/app/api/personnel/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@etebar/auth'
import { prisma } from '@etebar/database'

// GET /api/personnel/:id — جزئیات یک پرسنل
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const personnel = await prisma.personnel.findUnique({
    where: { id: params.id },
    include: {
      contract: {
        select: { id: true, name: true, city: true, financialManagerId: true },
      },
      payslips: {
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        take: 12, // آخرین ۱۲ فیش
        select: {
          id: true,
          month: true,
          year: true,
          fileUrl: true,
          fileType: true,
          status: true,
          createdAt: true,
        },
      },
    },
  })

  if (!personnel) {
    return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })
  }

  // مدیر مالی فقط پرسنل پیمان خودش را می‌بیند
  if (
    session.user.role === 'FINANCIAL_MANAGER' &&
    personnel.contract.financialManagerId !== session.user.id
  ) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json(personnel)
}

// PATCH /api/personnel/:id — ویرایش اطلاعات پرسنل
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!['ADMIN', 'FINANCIAL_MANAGER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // بررسی وجود پرسنل و دسترسی مدیر مالی
  const existing = await prisma.personnel.findUnique({
    where: { id: params.id },
    include: {
      contract: { select: { financialManagerId: true } },
    },
  })

  if (!existing) {
    return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })
  }

  if (
    session.user.role === 'FINANCIAL_MANAGER' &&
    existing.contract.financialManagerId !== session.user.id
  ) {
    return NextResponse.json(
      { error: 'شما دسترسی به این پرسنل ندارید' },
      { status: 403 }
    )
  }

  const body = await req.json()
  const { firstName, lastName, mobile, personnelCode, joinDate, leaveDate } = body

  // بررسی تکراری نبودن شماره موبایل جدید
  if (mobile && mobile !== existing.mobile) {
    const mobileExists = await prisma.personnel.findFirst({
      where: { mobile, id: { not: params.id } },
    })
    if (mobileExists) {
      return NextResponse.json(
        { error: 'این شماره موبایل قبلاً ثبت شده است' },
        { status: 409 }
      )
    }
  }

  const personnel = await prisma.personnel.update({
    where: { id: params.id },
    data: {
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(mobile && { mobile }),
      ...(personnelCode && { personnelCode }),
      ...(joinDate && { joinDate: new Date(joinDate) }),
      ...(leaveDate !== undefined && {
        leaveDate: leaveDate ? new Date(leaveDate) : null,
      }),
    },
    include: {
      contract: { select: { id: true, name: true, city: true } },
    },
  })

  return NextResponse.json(personnel)
}

// DELETE /api/personnel/:id — غیرفعال‌سازی (نه حذف واقعی)
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!['ADMIN', 'FINANCIAL_MANAGER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const existing = await prisma.personnel.findUnique({
    where: { id: params.id },
    include: {
      contract: { select: { financialManagerId: true } },
    },
  })

  if (!existing) {
    return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })
  }

  if (
    session.user.role === 'FINANCIAL_MANAGER' &&
    existing.contract.financialManagerId !== session.user.id
  ) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // غیرفعال‌سازی + ثبت تاریخ خروج (بدون حذف سوابق)
  await prisma.personnel.update({
    where: { id: params.id },
    data: {
      isActive: false,
      leaveDate: new Date(),
    },
  })

  return NextResponse.json({
    success: true,
    message: 'پرسنل غیرفعال شد. سوابق فیش حقوقی حفظ شده است.',
  })
}
```

#### دستورات:

```bash
mkdir -p app/api/personnel/[id]

cat > app/api/personnel/[id]/route.ts << 'ROUTE_EOF'
# [محتوای بالا]
ROUTE_EOF
```

#### چک‌لیست:
- [ ] GET: جزئیات پرسنل + آخرین ۱۲ فیش
- [ ] PATCH: ویرایش با unique check موبایل
- [ ] DELETE: غیرفعال‌سازی + ثبت تاریخ خروج (بدون حذف سوابق)
- [ ] دسترسی مدیر مالی محدود به پیمان خودش
- [ ] Type check بدون خطا

#### کامیت:
```bash
git add .
git commit -m "feat(payroll): add personnel detail/update/deactivate API"
```

#### گزارش:
✅ تسک 3.2 انجام شد: API ویرایش و غیرفعال‌سازی پرسنل
  - GET جزئیات با آخرین فیش‌ها
  - PATCH با بررسی unique موبایل
  - DELETE: غیرفعال‌سازی + تاریخ خروج (سوابق حفظ می‌شود)
💾 کامیت: feat(payroll): add personnel detail/update/deactivate API
⏭️ بخش بعدی: ماژول بارگذاری فیش حقوقی


---

## بخش 4: ماژول بارگذاری فیش حقوقی (تکی و دسته‌ای)

> **منبع:** پروپوزال صفحه ۲، بخش ۴.۴ — «بارگذاری تکی: انتخاب پرسنل ← انتخاب ماه ← آپلود فایل فیش (تصویر یا PDF)»، «بارگذاری دسته‌ای: آپلود یکجای فایل‌ها با نام‌گذاری بر اساس شناسه مشترک (کد پرسنلی یا کد ملی) ← تخصیص خودکار به پرسنل مربوطه»، «نمایش وضعیت بارگذاری (موفق / ناموفق / تخصیص‌نیافته)»

### تسک 4.1: Utility — File Upload Helper

#### محتوای فایل `apps/payroll/lib/upload.ts`:

```typescript
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads/payslips'

export interface UploadResult {
  filePath: string
  fileName: string
  fileType: 'image' | 'pdf'
}

/**
 * ذخیره فایل آپلود شده در دیسک
 * ساختار: uploads/payslips/{contractId}/{year}/{month}/{fileName}
 */
export async function saveUploadedFile(
  file: File,
  contractId: string,
  year: number,
  month: number
): Promise<UploadResult> {
  const buffer = Buffer.from(await file.arrayBuffer())
  const ext = path.extname(file.name).toLowerCase()

  // تعیین نوع فایل
  const allowedImageExts = ['.jpg', '.jpeg', '.png', '.webp']
  const allowedPdfExts = ['.pdf']
  let fileType: 'image' | 'pdf'

  if (allowedImageExts.includes(ext)) {
    fileType = 'image'
  } else if (allowedPdfExts.includes(ext)) {
    fileType = 'pdf'
  } else {
    throw new Error(`فرمت فایل ${ext} پشتیبانی نمی‌شود. فقط تصویر و PDF مجاز است.`)
  }

  // ساخت مسیر ذخیره‌سازی
  const dirPath = path.join(UPLOAD_DIR, contractId, String(year), String(month))
  await mkdir(dirPath, { recursive: true })

  // نام یکتا برای فایل
  const uniqueName = `${Date.now()}_${file.name}`
  const filePath = path.join(dirPath, uniqueName)

  await writeFile(filePath, buffer)

  return {
    filePath,
    fileName: uniqueName,
    fileType,
  }
}

/**
 * استخراج شناسه (کد ملی یا کد پرسنلی) از نام فایل
 * قوانین نام‌گذاری پیشنهادی:
 *   - {کدملی}.pdf  →  مثل: 0012345678.pdf
 *   - {کدملی}_{سال}{ماه}.pdf  →  مثل: 0012345678_140301.pdf
 *   - {کدپرسنلی}.pdf  →  مثل: P1234.pdf
 * سیستم ابتدا بخش قبل از اولین _ یا . را به عنوان شناسه استخراج می‌کند
 */
export function extractIdentifierFromFileName(fileName: string): string {
  // حذف پسوند
  const nameWithoutExt = path.basename(fileName, path.extname(fileName))
  // استخراج بخش اول (قبل از _ یا -)
  const identifier = nameWithoutExt.split(/[_\-]/)[0].trim()
  return identifier
}

/**
 * بررسی سایز فایل (حداکثر 5MB)
 */
export function validateFileSize(file: File, maxSizeMB: number = 5): boolean {
  return file.size <= maxSizeMB * 1024 * 1024
}
```

#### دستورات:

```bash
mkdir -p lib

cat > lib/upload.ts << 'UPLOAD_EOF'
# [محتوای بالا]
UPLOAD_EOF
```

#### کامیت:
```bash
git add .
git commit -m "feat(payroll): add file upload utility with identifier extraction"
```

---

### تسک 4.2: API بارگذاری تکی فیش حقوقی

#### محتوای فایل `apps/payroll/app/api/payslips/upload/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@etebar/auth'
import { prisma } from '@etebar/database'
import { saveUploadedFile, validateFileSize } from '@/lib/upload'

// POST /api/payslips/upload — بارگذاری تکی فیش
export async function POST(req: NextRequest) {
  const session = await getServerSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!['ADMIN', 'FINANCIAL_MANAGER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await req.formData()
  const personnelId = formData.get('personnelId') as string
  const month = parseInt(formData.get('month') as string)
  const year = parseInt(formData.get('year') as string)
  const file = formData.get('file') as File

  // --- Validation ---
  if (!personnelId || !month || !year || !file) {
    return NextResponse.json(
      { error: 'فیلدهای personnelId، month، year و file الزامی هستند' },
      { status: 400 }
    )
  }

  if (month < 1 || month > 12) {
    return NextResponse.json({ error: 'ماه باید بین ۱ تا ۱۲ باشد' }, { status: 400 })
  }

  if (!validateFileSize(file)) {
    return NextResponse.json(
      { error: 'حجم فایل نباید بیشتر از ۵ مگابایت باشد' },
      { status: 400 }
    )
  }

  // --- بررسی وجود پرسنل و دسترسی ---
  const personnel = await prisma.personnel.findUnique({
    where: { id: personnelId },
    include: {
      contract: { select: { id: true, financialManagerId: true } },
    },
  })

  if (!personnel) {
    return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })
  }

  if (
    session.user.role === 'FINANCIAL_MANAGER' &&
    personnel.contract.financialManagerId !== session.user.id
  ) {
    return NextResponse.json(
      { error: 'شما دسترسی به پرسنل این پیمان ندارید' },
      { status: 403 }
    )
  }

  // --- بررسی تکراری نبودن فیش برای همین ماه/سال ---
  const existingPayslip = await prisma.payslip.findUnique({
    where: {
      personnelId_month_year: { personnelId, month, year },
    },
  })

  if (existingPayslip) {
    return NextResponse.json(
      { error: `فیش حقوقی ${year}/${month} برای این پرسنل قبلاً بارگذاری شده است` },
      { status: 409 }
    )
  }

  // --- ذخیره فایل ---
  try {
    const uploadResult = await saveUploadedFile(
      file,
      personnel.contract.id,
      year,
      month
    )

    // --- ذخیره رکورد در دیتابیس ---
    const payslip = await prisma.payslip.create({
      data: {
        personnelId,
        month,
        year,
        fileUrl: uploadResult.filePath,
        fileType: uploadResult.fileType,
        uploadedById: session.user.id,
        uploadType: 'single',
        status: 'success',
      },
      include: {
        personnel: {
          select: { firstName: true, lastName: true, personnelCode: true },
        },
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: 'فیش حقوقی با موفقیت بارگذاری شد',
        payslip,
      },
      { status: 201 }
    )
  } catch (error: any) {
    return NextResponse.json(
      { error: `خطا در بارگذاری فایل: ${error.message}` },
      { status: 500 }
    )
  }
}
```

#### دستورات:

```bash
mkdir -p app/api/payslips/upload

cat > app/api/payslips/upload/route.ts << 'ROUTE_EOF'
# [محتوای بالا]
ROUTE_EOF
```

#### چک‌لیست:
- [ ] Validation: فیلدهای الزامی، محدوده ماه، سایز فایل
- [ ] بررسی وجود پرسنل و دسترسی مدیر مالی
- [ ] بررسی تکراری نبودن فیش (unique بر اساس personnelId + month + year)
- [ ] ذخیره فایل فیزیکی + رکورد دیتابیس
- [ ] Type check بدون خطا

#### کامیت:
```bash
git add .
git commit -m "feat(payroll): add single payslip upload API"
```

#### گزارش:
✅ تسک 4.2 انجام شد: API بارگذاری تکی فیش حقوقی
  - فرایند: انتخاب پرسنل → انتخاب ماه → آپلود فایل (تصویر/PDF)
  - Validation کامل + بررسی تکراری بودن
  - ذخیره‌سازی فایل + ثبت رکورد
💾 کامیت: feat(payroll): add single payslip upload API
⏭️ تسک بعدی: API بارگذاری دسته‌ای


---

### تسک 4.3: API بارگذاری دسته‌ای (Bulk Upload)

> **منبع:** پروپوزال — «آپلود یکجای فایل‌ها با نام‌گذاری بر اساس شناسه مشترک (کد پرسنلی یا کد ملی) ← تخصیص خودکار به پرسنل مربوطه» + «نمایش وضعیت بارگذاری (موفق / ناموفق / تخصیص‌نیافته)»

#### محتوای فایل `apps/payroll/app/api/payslips/bulk-upload/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@etebar/auth'
import { prisma } from '@etebar/database'
import {
  saveUploadedFile,
  extractIdentifierFromFileName,
  validateFileSize,
} from '@/lib/upload'

interface BulkUploadDetail {
  fileName: string
  status: 'success' | 'failed' | 'unassigned'
  message?: string
  personnelName?: string
}

// POST /api/payslips/bulk-upload
export async function POST(req: NextRequest) {
  const session = await getServerSession()

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!['ADMIN', 'FINANCIAL_MANAGER'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await req.formData()
  const contractId = formData.get('contractId') as string
  const month = parseInt(formData.get('month') as string)
  const year = parseInt(formData.get('year') as string)
  const files = formData.getAll('files') as File[]

  // --- Validation ---
  if (!contractId || !month || !year || files.length === 0) {
    return NextResponse.json(
      { error: 'فیلدهای contractId، month، year و حداقل یک فایل الزامی هستند' },
      { status: 400 }
    )
  }

  if (month < 1 || month > 12) {
    return NextResponse.json({ error: 'ماه باید بین ۱ تا ۱۲ باشد' }, { status: 400 })
  }

  // --- بررسی دسترسی به پیمان ---
  const contract = await prisma.contract.findUnique({
    where: { id: contractId },
  })

  if (!contract) {
    return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })
  }

  if (
    session.user.role
ادامه کد **Bulk Upload API**:

```typescript
    session.user.role === 'FINANCIAL_MANAGER' &&
    contract.financialManagerId !== session.user.id
  ) {
    return NextResponse.json(
      { error: 'شما دسترسی به این پیمان ندارید' },
      { status: 403 }
    )
  }

  const results: BulkUploadDetail[] = []

  // گرفتن لیست پرسنل پیمان
  const personnelList = await prisma.personnel.findMany({
    where: { contractId },
    select: {
      id: true,
      nationalCode: true,
      personnelCode: true,
      firstName: true,
      lastName: true,
    },
  })

  for (const file of files) {
    try {
      if (!validateFileSize(file)) {
        results.push({
          fileName: file.name,
          status: 'failed',
          message: 'حجم فایل بیش از حد مجاز است',
        })
        continue
      }

      const identifier = extractIdentifierFromFileName(file.name)

      const personnel = personnelList.find(
        (p) =>
          p.nationalCode === identifier ||
          p.personnelCode === identifier
      )

      if (!personnel) {
        results.push({
          fileName: file.name,
          status: 'unassigned',
          message: 'پرسنلی با این شناسه یافت نشد',
        })
        continue
      }

      const existing = await prisma.payslip.findUnique({
        where: {
          personnelId_month_year: {
            personnelId: personnel.id,
            month,
            year,
          },
        },
      })

      if (existing) {
        results.push({
          fileName: file.name,
          status: 'failed',
          message: 'فیش این ماه قبلاً ثبت شده است',
        })
        continue
      }

      const uploadResult = await saveUploadedFile(
        file,
        contractId,
        year,
        month
      )

      await prisma.payslip.create({
        data: {
          personnelId: personnel.id,
          month,
          year,
          fileUrl: uploadResult.filePath,
          fileType: uploadResult.fileType,
          uploadedById: session.user.id,
          uploadType: 'bulk',
          status: 'success',
        },
      })

      results.push({
        fileName: file.name,
        status: 'success',
        personnelName: `${personnel.firstName} ${personnel.lastName}`,
      })
    } catch (error: any) {
      results.push({
        fileName: file.name,
        status: 'failed',
        message: error.message,
      })
    }
  }

  const summary = {
    total: results.length,
    success: results.filter((r) => r.status === 'success').length,
    failed: results.filter((r) => r.status === 'failed').length,
    unassigned: results.filter((r) => r.status === 'unassigned').length,
  }

  return NextResponse.json({
    summary,
    details: results,
  })
}
```

### دستورات ایجاد فایل

```bash
mkdir -p app/api/payslips/bulk-upload

cat > app/api/payslips/bulk-upload/route.ts << 'EOF'
# کد بالا
EOF
```

### چک‌لیست
- [ ] استخراج شناسه از نام فایل (کدملی یا کدپرسنلی)
- [ ] تطبیق خودکار با پرسنل
- [ ] جلوگیری از ثبت فیش تکراری
- [ ] ثبت نتیجه برای هر فایل
- [ ] خروجی summary + details

### کامیت

```bash
git add .
git commit -m "feat(payroll): implement bulk payslip upload with auto personnel matching"
```

گزارش:

✅ تسک 4.3 انجام شد: **Bulk Upload فیش حقوقی**  
- استخراج شناسه از نام فایل  
- تخصیص خودکار به پرسنل  
- ثبت وضعیت: success / failed / unassigned  
