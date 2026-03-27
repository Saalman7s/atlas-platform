# فاز 5 — بخش 4+5: آپلود فیش و احراز هویت پرسنل (OTP)

## پیش‌نیاز
✅ فایل‌های `PHASE_05_01.md` و `PHASE_05_02.md` کامل شده باشند  
✅ مدل `Payslip` و `OTP` در schema موجود باشند

---

## بخش 4: API آپلود فیش حقوقی

### تسک 4.1: ایجاد lib/upload.ts (helper آپلود فایل)

**فایل:** `core/apps/payroll/lib/upload.ts`

```typescript
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

const UPLOAD_DIR = process.env.UPLOAD_DIR || '/app/uploads/payslips'
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB

export function validateFileSize(file: File): boolean {
  return file.size <= MAX_FILE_SIZE
}

export function getFileType(file: File): 'image' | 'pdf' {
  if (file.type === 'application/pdf') return 'pdf'
  return 'image'
}

/**
 * استخراج شناسه پرسنل از نام فایل
 * قواعد نام‌گذاری: {شناسه}.pdf یا {شناسه}_xxx.pdf یا {شناسه}-xxx.pdf
 * شناسه = کد ملی (10 رقم) یا کد پرسنلی
 */
export function extractIdentifierFromFileName(fileName: string): string {
  const nameWithoutExt = path.parse(fileName).name
  // استخراج اولین بخش قبل از _ یا - یا فضا
  const match = nameWithoutExt.match(/^([^_\-\s]+)/)
  return match ? match[1] : nameWithoutExt
}

export interface UploadResult {
  filePath: string
  fileType: 'image' | 'pdf'
}

export async function saveUploadedFile(
  file: File,
  contractId: string,
  year: number,
  month: number
): Promise<UploadResult> {
  const fileType = getFileType(file)
  const ext = fileType === 'pdf' ? '.pdf' : path.extname(file.name) || '.jpg'

  const dir = path.join(UPLOAD_DIR, contractId, String(year), String(month).padStart(2, '0'))
  await mkdir(dir, { recursive: true })

  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`
  const filePath = path.join(dir, fileName)

  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(filePath, buffer)

  return { filePath, fileType }
}
```

**دستورات:**
```bash
cat > core/apps/payroll/lib/upload.ts << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add core/apps/payroll/lib/upload.ts
git commit -m "feat(payroll): add file upload helper"
```

---

### تسک 4.2: API آپلود تکی فیش

**فایل:** `core/apps/payroll/app/api/payslips/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'
import { saveUploadedFile, validateFileSize, getFileType } from '@/lib/upload'

// GET /api/payslips?personnelId=xxx&year=1403&month=6
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const personnelId = searchParams.get('personnelId')
  const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined
  const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : undefined

  const payslips = await prisma.payslip.findMany({
    where: {
      ...(personnelId && { personnelId }),
      ...(year && { year }),
      ...(month && { month }),
    },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, nationalCode: true } },
      uploadedBy: { select: { id: true, name: true } },
    },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  })

  return NextResponse.json({ success: true, data: payslips })
}

// POST /api/payslips  (multipart/form-data)
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await req.formData()
  const personnelId = formData.get('personnelId') as string
  const month = parseInt(formData.get('month') as string)
  const year = parseInt(formData.get('year') as string)
  const file = formData.get('file') as File | null

  if (!personnelId || !month || !year || !file) {
    return NextResponse.json({ error: 'personnelId، month، year و file الزامی هستند' }, { status: 400 })
  }

  if (month < 1 || month > 12) {
    return NextResponse.json({ error: 'ماه باید بین ۱ تا ۱۲ باشد' }, { status: 400 })
  }

  if (!validateFileSize(file)) {
    return NextResponse.json({ error: 'حجم فایل بیش از 10 مگابایت است' }, { status: 400 })
  }

  const personnel = await prisma.payrollPersonnel.findUnique({
    where: { id: personnelId },
    select: { id: true, contractId: true },
  })
  if (!personnel) return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })

  // بررسی تکراری نبودن
  const existing = await prisma.payslip.findUnique({
    where: { personnelId_month_year: { personnelId, month, year } },
  })
  if (existing) {
    return NextResponse.json({ error: 'فیش این ماه قبلاً ثبت شده است' }, { status: 409 })
  }

  const uploadResult = await saveUploadedFile(file, personnel.contractId, year, month)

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
  })

  return NextResponse.json({ success: true, data: payslip }, { status: 201 })
}
```

**دستورات:**
```bash
mkdir -p app/api/payslips
cat > app/api/payslips/route.ts << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add app/api/payslips/
git commit -m "feat(payroll): add payslip single upload API"
```

---

### تسک 4.3: API آپلود دسته‌ای فیش

**فایل:** `core/apps/payroll/app/api/payslips/bulk-upload/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'
import { saveUploadedFile, validateFileSize, extractIdentifierFromFileName } from '@/lib/upload'

interface BulkDetail {
  fileName: string
  status: 'success' | 'failed' | 'unassigned'
  message?: string
  personnelName?: string
}

// POST /api/payslips/bulk-upload  (multipart/form-data)
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await req.formData()
  const contractId = formData.get('contractId') as string
  const month = parseInt(formData.get('month') as string)
  const year = parseInt(formData.get('year') as string)
  const files = formData.getAll('files') as File[]

  if (!contractId || !month || !year || files.length === 0) {
    return NextResponse.json(
      { error: 'contractId، month، year و حداقل یک فایل الزامی هستند' },
      { status: 400 }
    )
  }

  if (month < 1 || month > 12) {
    return NextResponse.json({ error: 'ماه باید بین ۱ تا ۱۲ باشد' }, { status: 400 })
  }

  const contract = await prisma.payrollContract.findUnique({ where: { id: contractId } })
  if (!contract) return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })

  if (
    session.user.role === 'ORGANIZATION_ADMIN' &&
    contract.managerUserId !== session.user.id
  ) {
    return NextResponse.json({ error: 'شما دسترسی به این پیمان ندارید' }, { status: 403 })
  }

  // لیست پرسنل پیمان برای تطبیق
  const personnelList = await prisma.payrollPersonnel.findMany({
    where: { contractId, isActive: true },
    select: { id: true, nationalCode: true, personnelCode: true, firstName: true, lastName: true },
  })

  const results: BulkDetail[] = []

  for (const file of files) {
    try {
      if (!validateFileSize(file)) {
        results.push({ fileName: file.name, status: 'failed', message: 'حجم فایل بیش از 10 مگابایت است' })
        continue
      }

      const identifier = extractIdentifierFromFileName(file.name)
      const personnel = personnelList.find(
        (p) => p.nationalCode === identifier || p.personnelCode === identifier
      )

      if (!personnel) {
        results.push({ fileName: file.name, status: 'unassigned', message: 'پرسنلی با این شناسه یافت نشد' })
        continue
      }

      const existing = await prisma.payslip.findUnique({
        where: { personnelId_month_year: { personnelId: personnel.id, month, year } },
      })
      if (existing) {
        results.push({ fileName: file.name, status: 'failed', message: 'فیش این ماه قبلاً ثبت شده است' })
        continue
      }

      const uploadResult = await saveUploadedFile(file, contractId, year, month)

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
    } catch (err: unknown) {
      results.push({
        fileName: file.name,
        status: 'failed',
        message: err instanceof Error ? err.message : 'خطای ناشناخته',
      })
    }
  }

  return NextResponse.json({
    success: true,
    summary: {
      total: results.length,
      success: results.filter((r) => r.status === 'success').length,
      failed: results.filter((r) => r.status === 'failed').length,
      unassigned: results.filter((r) => r.status === 'unassigned').length,
    },
    details: results,
  })
}
```

**دستورات:**
```bash
mkdir -p app/api/payslips/bulk-upload
cat > app/api/payslips/bulk-upload/route.ts << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add app/api/payslips/bulk-upload/
git commit -m "feat(payroll): add bulk payslip upload with auto personnel matching"
```

---

## بخش 5: احراز هویت پرسنل با OTP

> پرسنل با **شماره موبایل و OTP** وارد می‌شوند — نه از طریق NextAuth.  
> یک JWT مجزا (کوکی `personnel_token`) برای session پرسنل استفاده می‌شود.

### تسک 5.1: lib/auth-personnel.ts (helper احراز هویت پرسنل)

**فایل:** `core/apps/payroll/lib/auth-personnel.ts`

```typescript
import { NextRequest } from 'next/server'
import { jwtVerify, SignJWT } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret-key'
)

export interface PersonnelSession {
  personnelId: string
  mobile: string
  role: 'PERSONNEL'
}

export async function getPersonnelSession(
  req: NextRequest
): Promise<PersonnelSession | null> {
  const token = req.cookies.get('personnel_token')?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as PersonnelSession
  } catch {
    return null
  }
}

export async function createPersonnelToken(data: PersonnelSession): Promise<string> {
  return new SignJWT({ ...data })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .sign(JWT_SECRET)
}
```

> **نکته:** `jose` در node_modules روت وجود دارد (next-auth از آن استفاده می‌کند).

**دستورات:**
```bash
cat > core/apps/payroll/lib/auth-personnel.ts << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add core/apps/payroll/lib/auth-personnel.ts
git commit -m "feat(payroll): add personnel JWT auth helper"
```

---

### تسک 5.2: API ارسال OTP

**فایل:** `core/apps/payroll/app/api/auth/otp/send/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { mobile } = body

  if (!mobile || !/^09\d{9}$/.test(mobile)) {
    return NextResponse.json({ error: 'شماره موبایل معتبر نیست (فرمت: 09xxxxxxxxx)' }, { status: 400 })
  }

  const personnel = await prisma.payrollPersonnel.findUnique({ where: { mobile } })
  if (!personnel) {
    return NextResponse.json({ error: 'پرسنلی با این شماره موبایل یافت نشد' }, { status: 404 })
  }
  if (!personnel.isActive) {
    return NextResponse.json({ error: 'حساب کاربری غیرفعال است' }, { status: 403 })
  }

  // محدودیت: حداکثر ۳ درخواست در ۱۰ دقیقه
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
  const recentCount = await prisma.oTP.count({
    where: { mobile, createdAt: { gte: tenMinutesAgo } },
  })
  if (recentCount >= 3) {
    return NextResponse.json(
      { error: 'تعداد درخواست بیش از حد. لطفاً ۱۰ دقیقه صبر کنید' },
      { status: 429 }
    )
  }

  const code = generateOTP()
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 دقیقه

  await prisma.oTP.create({ data: { mobile, code, expiresAt } })

  // TODO: ارسال پیامک واقعی — فعلاً در log
  console.log(`[OTP] کد ${code} برای شماره ${mobile}`)

  return NextResponse.json({
    success: true,
    message: 'کد تأیید ارسال شد',
    expiresIn: 300,
  })
}
```

**دستورات:**
```bash
mkdir -p "app/api/auth/otp/send"
cat > "app/api/auth/otp/send/route.ts" << 'EOF'
[کد بالا]
EOF
```

> ⚠️ مسیر `app/api/auth/otp/send/route.ts` — این **داخل** پوشه `app/api/auth/` قرار می‌گیرد  
> اما `app/api/auth/[...nextauth]/route.ts` هم وجود دارد. تداخل ندارند چون مسیرهای جداگانه‌اند.

**کامیت:**
```bash
git add "app/api/auth/otp/send/"
git commit -m "feat(payroll): add OTP send API with rate limiting"
```

---

### تسک 5.3: API تأیید OTP و ورود پرسنل

**فایل:** `core/apps/payroll/app/api/auth/otp/verify/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { createPersonnelToken } from '@/lib/auth-personnel'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { mobile, code } = body

  if (!mobile || !code) {
    return NextResponse.json({ error: 'موبایل و کد تأیید الزامی هستند' }, { status: 400 })
  }

  const otp = await prisma.oTP.findFirst({
    where: {
      mobile,
      code,
      isUsed: false,
      expiresAt: { gte: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  })

  if (!otp) {
    await prisma.oTP.updateMany({
      where: { mobile, isUsed: false },
      data: { attempts: { increment: 1 } },
    })
    return NextResponse.json({ error: 'کد تأیید نامعتبر یا منقضی شده است' }, { status: 401 })
  }

  if (otp.attempts >= 3) {
    return NextResponse.json(
      { error: 'تعداد تلاش بیش از حد. کد جدید درخواست کنید' },
      { status: 429 }
    )
  }

  await prisma.oTP.update({ where: { id: otp.id }, data: { isUsed: true } })

  const personnel = await prisma.payrollPersonnel.findUnique({
    where: { mobile },
    include: { contract: { select: { id: true, name: true, city: true } } },
  })
  if (!personnel) return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })

  const token = await createPersonnelToken({
    personnelId: personnel.id,
    mobile: personnel.mobile,
    role: 'PERSONNEL',
  })

  const response = NextResponse.json({
    success: true,
    personnel: {
      id: personnel.id,
      firstName: personnel.firstName,
      lastName: personnel.lastName,
      contract: personnel.contract,
    },
  })

  response.cookies.set('personnel_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  })

  return response
}
```

**دستورات:**
```bash
mkdir -p "app/api/auth/otp/verify"
cat > "app/api/auth/otp/verify/route.ts" << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add "app/api/auth/otp/verify/"
git commit -m "feat(payroll): add OTP verification and personnel JWT login"
```

---

### تسک 5.4: API فیش‌های پرسنل (مشاهده خودش)

**فایل:** `core/apps/payroll/app/api/portal/my-payslips/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { getPersonnelSession } from '@/lib/auth-personnel'

// GET /api/portal/my-payslips?year=1403
export async function GET(req: NextRequest) {
  const session = await getPersonnelSession(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear()

  const payslips = await prisma.payslip.findMany({
    where: { personnelId: session.personnelId, year },
    select: { id: true, month: true, year: true, fileType: true, createdAt: true },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  })

  return NextResponse.json({ success: true, year, data: payslips })
}
```

**فایل:** `core/apps/payroll/app/api/portal/payslip/[id]/download/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { getPersonnelSession } from '@/lib/auth-personnel'
import { readFile } from 'fs/promises'
import path from 'path'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getPersonnelSession(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const payslip = await prisma.payslip.findUnique({ where: { id } })
  if (!payslip) return NextResponse.json({ error: 'فیش یافت نشد' }, { status: 404 })

  if (payslip.personnelId !== session.personnelId) {
    return NextResponse.json({ error: 'دسترسی ندارید' }, { status: 403 })
  }

  try {
    const fileBuffer = await readFile(payslip.fileUrl)
    const ext = path.extname(payslip.fileUrl)
    const contentType = payslip.fileType === 'pdf' ? 'application/pdf' : 'image/jpeg'
    const fileName = `payslip_${payslip.year}_${payslip.month}${ext}`

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'خطا در دانلود فایل' }, { status: 500 })
  }
}
```

**دستورات:**
```bash
mkdir -p app/api/portal/my-payslips
cat > app/api/portal/my-payslips/route.ts << 'EOF'
[کد بالا]
EOF

mkdir -p "app/api/portal/payslip/[id]/download"
cat > "app/api/portal/payslip/[id]/download/route.ts" << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add app/api/portal/
git commit -m "feat(payroll): add personnel portal APIs (my-payslips, download)"
```

---

## خلاصه بخش 4+5

✅ `lib/upload.ts` — ذخیره فایل روی دیسک، استخراج شناسه از نام فایل  
✅ آپلود تکی: `POST /api/payslips`  
✅ آپلود دسته‌ای: `POST /api/payslips/bulk-upload` با auto-matching  
✅ `lib/auth-personnel.ts` — JWT مجزا برای پرسنل  
✅ ارسال OTP: `POST /api/auth/otp/send` با rate limiting  
✅ تأیید OTP: `POST /api/auth/otp/verify` با کوکی httpOnly  
✅ پرتال پرسنل: `GET /api/portal/my-payslips` + دانلود فایل  
⏭️ بخش بعدی: فایل `PHASE_05_04.md` — صفحات فرانت‌اند
