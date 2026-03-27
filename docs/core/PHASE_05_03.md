## بخش 5: احراز هویت پرسنل با OTP و مشاهده فیش

> **منبع:** پروپوزال صفحه ۲ — «ورود پرسنل با شماره موبایل و کد OTP پیامکی» + «مشاهده و دانلود فیش حقوقی ماهانه خود» + «محدودیت تعداد درخواست OTP جهت جلوگیری از سوءاستفاده»

---

### تسک 5.1: API ارسال OTP

**هدف:** ارسال کد OTP به شماره موبایل پرسنل با محدودیت rate limiting

**فایل:** `apps/payroll/app/api/auth/otp/send/route.ts`

**محتوا:**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'

// تولید کد 6 رقمی
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// POST /api/auth/otp/send
export async function POST(req: NextRequest) {
  const { mobile } = await req.json()

  if (!mobile || !/^09\d{9}$/.test(mobile)) {
    return NextResponse.json(
      { error: 'شماره موبایل معتبر نیست' },
      { status: 400 }
    )
  }

  // بررسی وجود پرسنل با این شماره
  const personnel = await prisma.personnel.findUnique({
    where: { mobile },
  })

  if (!personnel) {
    return NextResponse.json(
      { error: 'پرسنلی با این شماره موبایل یافت نشد' },
      { status: 404 }
    )
  }

  if (!personnel.isActive) {
    return NextResponse.json(
      { error: 'حساب کاربری شما غیرفعال است' },
      { status: 403 }
    )
  }

  // بررسی محدودیت درخواست (حداکثر 3 بار در 10 دقیقه)
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
  const recentOTPs = await prisma.oTP.count({
    where: {
      mobile,
      createdAt: { gte: tenMinutesAgo },
    },
  })

  if (recentOTPs >= 3) {
    return NextResponse.json(
      { error: 'تعداد درخواست بیش از حد. لطفاً 10 دقیقه صبر کنید' },
      { status: 429 }
    )
  }

  // تولید و ذخیره OTP
  const code = generateOTP()
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 دقیقه

  await prisma.oTP.create({
    data: {
      mobile,
      code,
      expiresAt,},
  })

  // TODO: ارسال پیامک واقعی (فعلاً در لاگ)
  console.log(`[OTP] کد ${code} برای شماره ${mobile} ارسال شد`)

  return NextResponse.json({
    success: true,
    message: 'کد تأیید به شماره موبایل شما ارسال شد',
    expiresIn: 300, // ثانیه
  })
}
```

**دستورات اجرا:**

```bash
cd core/apps/payroll
mkdir -p app/api/auth/otp/send
cat > app/api/auth/otp/send/route.ts << 'EOF'
[کد بالا را کپی کن]
EOF
```

**چک‌لیست:**
- [ ] فایل ایجاد شد
- [ ] Validation شماره موبایل
- [ ] بررسی وجود و فعال بودن پرسنل
- [ ] Rate limiting (3 درخواست در 10 دقیقه)
- [ ] تولید و ذخیره OTP با انقضای 5 دقیقه

**کامیت:**
```bash
git add app/api/auth/otp/send
git commit -m "feat(payroll): add OTP send API with rate limiting"
```

**گزارش:**
✅ تسک 5.1: API ارسال OTP
💾 کامیت: feat(payroll): add OTP send API with rate limiting
⏭️ تسک بعدی: API تأیید OTP


---

### تسک 5.2: API تأیید OTP و ورود پرسنل

**هدف:** تأیید کد OTP و ایجاد session برای پرسنل

**فایل:** `apps/payroll/app/api/auth/otp/verify/route.ts`

**محتوا:**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { SignJWT } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'your-secret-key'
)

// POST /api/auth/otp/verify
export async function POST(req: NextRequest) {
  const { mobile, code } = await req.json()

  if (!mobile || !code) {
    return NextResponse.json(
      { error: 'شماره موبایل و کد تأیید الزامی است' },
      { status: 400 }
    )
  }

  // یافتن OTP معتبر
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
    // افزایش تعداد تلاش‌های ناموفق
    await prisma.oTP.updateMany({
      where: { mobile, code },
      data: { attempts: { increment: 1 } },
    })

    return NextResponse.json(
      { error: 'کد تأیید نامعتبر یا منقضی شده است' },
      { status: 401 }
    )
  }

  // بررسی تعداد تلاش‌ها
  if (otp.attempts >= 3) {
    return NextResponse.json(
      { error: 'تعداد تلاش بیش از حد. لطفاً کد جدید درخواست کنید' },
      { status: 429 }
    )
  }

  // علامت‌گذاری OTP به عنوان استفاده شده
  await prisma.oTP.update({
    where: { id: otp.id },
    data: { isUsed: true },
  })

  // یافتن پرسنل
  const personnel = await prisma.personnel.findUnique({
    where: { mobile },
    include: {
      contract: {
        select: { id: true, name: true, city: true },
      },
    },
  })

  if (!personnel) {
    return NextResponse.json(
      { error: 'پرسنل یافت نشد' },
      { status: 404 }
    )
  }

  // ایجاد JWT token
  const token = await new SignJWT({
    personnelId: personnel.id,
    mobile: personnel.mobile,
    role: 'PERSONNEL',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .sign(JWT_SECRET)

  const response = NextResponse.json({
    success: true,
    message: 'ورود موفقیت‌آمیز',
    personnel: {
      id: personnel.id,
      firstName: personnel.firstName,
      lastName: personnel.lastName,
      personnelCode: personnel.personnelCode,
      contract: personnel.contract,
    },
  })

  // تنظیم cookie
  response.cookies.set('personnel_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 روز
    path: '/',
  })

  return response
}
```

**دستورات اجرا:**

```bash
mkdir -p app/api/auth/otp/verify
cat > app/api/auth/otp/verify/route.ts << 'EOF'
[کد بالا را کپی کن]
EOF
```

**چک‌لیست:**
- [ ] فایل ایجاد شد
- [ ] بررسی معتبر بودن OTP (استفاده نشده، منقضی نشده)
- [ ] محدودیت 3 تلاش ناموفق
- [ ] علامت‌گذاری OTP به عنوان استفاده شده
- [ ] ایجاد JWT token و تنظیم cookie

**کامیت:**
```bash
git add app/api/auth/otp/verify
git commit -m "feat(payroll): add OTP verification and personnel login"
```

**گزارش:**
✅ تسک 5.2: API تأیید OTP و ورود پرسنل
💾 کامیت: feat(payroll): add OTP verification and personnel login
⏭️ تسک بعدی: Middleware احراز هویت پرسنل


---

### تسک 5.3: Middleware احراز هویت پرسنل

**هدف:** Helper برای بررسی احراز هویت پرسنل در API routes

**فایل:** `apps/payroll/lib/auth-personnel.ts`

**محتوا:**

```typescript
import { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'your-secret-key'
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

  if (!token) {
    return null
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as PersonnelSession
  } catch {
    return null
  }
}
```

**دستورات اجرا:**

```bash
cat > lib/auth-personnel.ts << 'EOF'
[کد بالا را کپی کن]
EOF
```

**کامیت:**
```bash
git add lib/auth-personnel.ts
git commit -m "feat(payroll): add personnel authentication helper"
```

---

### تسک 5.4: API لیست فیش‌های پرسنل

**هدف:** پرسنل فقط فیش‌های خودش را می‌بیند

**فایل:** `apps/payroll/app/api/personnel/my-payslips/route.ts`

**محتوا:**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { getPersonnelSession } from '@/lib/auth-personnel'

// GET /api/personnel/my-payslips?year=1403
export async function GET(req: NextRequest) {
  const session = await getPersonnelSession(req)

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const year = searchParams.get('year')? parseInt(searchParams.get('year')!)
    : new Date().getFullYear()

  const payslips = await prisma.payslip.findMany({
    where: {
      personnelId: session.personnelId,
      year,
    },
    select: {
      id: true,
      month: true,
      year: true,
      fileType: true,
      createdAt: true,
    },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  })

  return NextResponse.json({
    year,
    payslips,
  })
}
```

**دستورات اجرا:**

```bash
mkdir -p app/api/personnel/my-payslips
cat > app/api/personnel/my-payslips/route.ts << 'EOF'
[کد بالا را کپی کن]
EOF
```

**چک‌لیست:**
- [ ] فایل ایجاد شد
- [ ] بررسی احراز هویت پرسنل
- [ ] فیلتر بر اساس personnelId (فقط فیش‌های خودش)
- [ ] فیلتر بر اساس سال
- [ ] مرتب‌سازی نزولی

**کامیت:**
```bash
git add app/api/personnel/my-payslips
git commit -m "feat(payroll): add personnel payslips list API"
```

**گزارش:**
✅ تسک 5.4: API لیست فیش‌های پرسنل
💾 کامیت: feat(payroll): add personnel payslips list API
⏭️ تسک بعدی: API دانلود فیش


---

### تسک 5.5: API دانلود فیش توسط پرسنل

**هدف:** دانلود امن فایل فیش (فقط فیش‌های خودش)

**فایل:** `apps/payroll/app/api/personnel/payslip/[id]/download/route.ts`

**محتوا:**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { getPersonnelSession } from '@/lib/auth-personnel'
import { readFile } from 'fs/promises'
import path from 'path'

// GET /api/personnel/payslip/:id/download
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getPersonnelSession(req)

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payslip = await prisma.payslip.findUnique({
    where: { id: params.id },
    include: {
      personnel: {
        select: { id: true, firstName: true, lastName: true },
      },
    },
  })

  if (!payslip) {
    return NextResponse.json({ error: 'فیش یافت نشد' }, { status: 404 })
  }

  // بررسی مالکیت
  if (payslip.personnelId !== session.personnelId) {
    return NextResponse.json(
      { error: 'شما دسترسی به این فیش ندارید' },
      { status: 403 }
    )
  }

  try {
    const fileBuffer = await readFile(payslip.fileUrl)
    const ext = path.extname(payslip.fileUrl)
    const fileName = `payslip_${payslip.year}_${payslip.month}${ext}`

    const contentType =
      payslip.fileType === 'pdf' ? 'application/pdf' : 'image/jpeg'

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'خطا در دانلود فایل' },
      { status: 500 }
    )
  }
}
```

**دستورات اجرا:**

```bash
mkdir -p app/api/personnel/payslip/[id]/download
cat > app/api/personnel/payslip/[id]/download/route.ts << 'EOF'
[کد بالا را کپی کن]
EOF
```

**چک‌لیست:**
- [ ] فایل ایجاد شد
- [ ] بررسی احراز هویت
- [ ] بررسی مالکیت فیش (فقط فیش خودش)
- [ ] خواندن فایل از دیسک
- [ ] ارسال با Content-Type و Content-Disposition مناسب

**کامیت:**
```bash
git add app/api/personnel/payslip
git commit -m "feat(payroll): add secure payslip download for personnel"
```

**گزارش:**
✅ تسک 5.5: API دانلود امن فیش توسط پرسنل
💾 کامیت: feat(payroll): add secure payslip download for personnel
⏭️ بخش بعدی: صفحات فرانت‌اند
