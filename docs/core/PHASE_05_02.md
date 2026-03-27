# فاز 5 — بخش 2+3: API Routes پیمان‌ها و پرسنل

## پیش‌نیاز
✅ فایل `PHASE_05_01.md` کامل شده باشد  
✅ Migration `add_payroll_models` اجرا شده باشد  
✅ مدل‌های `PayrollContract`، `PayrollPersonnel`، `Payslip`، `OTP` در schema موجود باشند

## ⚠️ نکات فنی مهم این فایل

### pattern صحیح API route در payroll
```ts
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'
// یا: import { db } from '@/lib/db'  ← هر دو یکی هستند
```

### Roles موجود برای Authorization
- `SUPER_ADMIN`, `ADMIN` ← مدیریت کامل
- `ORGANIZATION_ADMIN` ← مدیریت سازمان خود
- `OPERATOR` ← عملیات روزمره
- `PERSONNEL` ← فقط مشاهده فیش خودش (از طریق OTP، نه NextAuth)

> **`FINANCIAL_MANAGER` وجود ندارد.** نقش مدیر مالی با `ORGANIZATION_ADMIN` یا `ADMIN` پوشش داده می‌شود.

### Helpers موجود در `lib/api-helpers.ts` (کپی از etebar اگر لازم شد)
```ts
export function jsonError(message: string, status = 400) { ... }
export async function requireSession() { ... }  // session.user یا null
export function getOrgFilter(user) { ... }       // برای multi-tenant
```

---

## بخش 2: API Routes پیمان‌ها (PayrollContract)

### تسک 2.1: API لیست و ایجاد پیمان

**فایل:** `core/apps/payroll/app/api/payroll-contracts/route.ts`

> نکته: مسیر `payroll-contracts` است نه `contracts` — تا با API احتمالی etebar تداخل نداشته باشد

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const where =
    session.user.role === 'ORGANIZATION_ADMIN'
      ? { managerUserId: session.user.id }
      : {}

  const contracts = await prisma.payrollContract.findMany({
    where,
    include: {
      managerUser: { select: { name: true, email: true } },
      _count: { select: { personnel: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ success: true, data: contracts })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { name, city, startDate, endDate, managerUserId } = body

  if (!name || !city || !startDate) {
    return NextResponse.json({ error: 'name، city و startDate الزامی هستند' }, { status: 400 })
  }

  const contract = await prisma.payrollContract.create({
    data: {
      name,
      city,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      managerUserId: managerUserId || null,
    },
  })

  return NextResponse.json({ success: true, data: contract }, { status: 201 })
}
```

**دستورات:**
```bash
cd core/apps/payroll
mkdir -p app/api/payroll-contracts
cat > app/api/payroll-contracts/route.ts << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add app/api/payroll-contracts/
git commit -m "feat(payroll): add payroll-contracts list and create API"
```

---

### تسک 2.2: API ویرایش پیمان

**فایل:** `core/apps/payroll/app/api/payroll-contracts/[id]/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const contract = await prisma.payrollContract.findUnique({
    where: { id },
    include: {
      managerUser: { select: { id: true, name: true, email: true } },
      _count: { select: { personnel: true } },
    },
  })

  if (!contract) return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })
  return NextResponse.json({ success: true, data: contract })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()

  const contract = await prisma.payrollContract.update({
    where: { id },
    data: {
      ...(body.name && { name: body.name }),
      ...(body.city && { city: body.city }),
      ...(body.startDate && { startDate: new Date(body.startDate) }),
      ...(body.endDate !== undefined && { endDate: body.endDate ? new Date(body.endDate) : null }),
      ...(body.managerUserId !== undefined && { managerUserId: body.managerUserId }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
    },
  })

  return NextResponse.json({ success: true, data: contract })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  await prisma.payrollContract.update({
    where: { id },
    data: { isActive: false },
  })

  return NextResponse.json({ success: true })
}
```

> ⚠️ **نکته Next.js 15+**: `params` در route handlers یک `Promise` است — باید `await params` شود.

**دستورات:**
```bash
mkdir -p "app/api/payroll-contracts/[id]"
cat > "app/api/payroll-contracts/[id]/route.ts" << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add "app/api/payroll-contracts/[id]/"
git commit -m "feat(payroll): add payroll-contract get/update/deactivate API"
```

---

## بخش 3: API Routes پرسنل (PayrollPersonnel)

### تسک 3.1: API لیست و ایجاد پرسنل

**فایل:** `core/apps/payroll/app/api/payroll-personnel/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'

// GET /api/payroll-personnel?contractId=xxx&search=xxx&status=active&page=1&limit=20
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const contractId = searchParams.get('contractId')
  const search = searchParams.get('search')
  const status = searchParams.get('status')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const skip = (page - 1) * limit

  // مدیر سازمان فقط پرسنل پیمان‌های خودش را می‌بیند
  let contractFilter: object = contractId ? { contractId } : {}
  if (session.user.role === 'ORGANIZATION_ADMIN') {
    const myContracts = await prisma.payrollContract.findMany({
      where: { managerUserId: session.user.id },
      select: { id: true },
    })
    const contractIds = myContracts.map((c) => c.id)
    contractFilter = { contractId: { in: contractIds } }
  }

  const statusFilter =
    status === 'active' ? { isActive: true }
    : status === 'inactive' ? { isActive: false }
    : {}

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

  const where = { ...contractFilter, ...statusFilter, ...searchFilter }

  const [personnel, total] = await Promise.all([
    prisma.payrollPersonnel.findMany({
      where,
      include: {
        contract: { select: { id: true, name: true, city: true } },
        _count: { select: { payslips: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.payrollPersonnel.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: personnel,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}

// POST /api/payroll-personnel
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { firstName, lastName, nationalCode, mobile, personnelCode, contractId, joinDate } = body

  if (!firstName || !lastName || !nationalCode || !mobile || !personnelCode || !contractId || !joinDate) {
    return NextResponse.json({ error: 'تمام فیلدها الزامی هستند' }, { status: 400 })
  }

  // مدیر سازمان فقط برای پیمان‌های خودش می‌تواند اضافه کند
  if (session.user.role === 'ORGANIZATION_ADMIN') {
    const contract = await prisma.payrollContract.findFirst({
      where: { id: contractId, managerUserId: session.user.id },
    })
    if (!contract) {
      return NextResponse.json({ error: 'شما دسترسی به این پیمان ندارید' }, { status: 403 })
    }
  }

  // بررسی تکراری نبودن
  const [existingNational, existingMobile] = await Promise.all([
    prisma.payrollPersonnel.findUnique({ where: { nationalCode } }),
    prisma.payrollPersonnel.findUnique({ where: { mobile } }),
  ])

  if (existingNational) {
    return NextResponse.json({ error: 'پرسنلی با این کد ملی قبلاً ثبت شده است' }, { status: 409 })
  }
  if (existingMobile) {
    return NextResponse.json({ error: 'پرسنلی با این شماره موبایل قبلاً ثبت شده است' }, { status: 409 })
  }

  const personnel = await prisma.payrollPersonnel.create({
    data: { firstName, lastName, nationalCode, mobile, personnelCode, contractId, joinDate: new Date(joinDate) },
    include: { contract: { select: { id: true, name: true, city: true } } },
  })

  return NextResponse.json({ success: true, data: personnel }, { status: 201 })
}
```

**دستورات:**
```bash
mkdir -p app/api/payroll-personnel
cat > app/api/payroll-personnel/route.ts << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add app/api/payroll-personnel/
git commit -m "feat(payroll): add payroll-personnel list and create API"
```

---

### تسک 3.2: API ویرایش و غیرفعال‌سازی پرسنل

**فایل:** `core/apps/payroll/app/api/payroll-personnel/[id]/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const personnel = await prisma.payrollPersonnel.findUnique({
    where: { id },
    include: {
      contract: { select: { id: true, name: true, city: true } },
      _count: { select: { payslips: true } },
    },
  })

  if (!personnel) return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })
  return NextResponse.json({ success: true, data: personnel })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()

  const personnel = await prisma.payrollPersonnel.update({
    where: { id },
    data: {
      ...(body.firstName && { firstName: body.firstName }),
      ...(body.lastName && { lastName: body.lastName }),
      ...(body.mobile && { mobile: body.mobile }),
      ...(body.personnelCode && { personnelCode: body.personnelCode }),
      ...(body.leaveDate !== undefined && { leaveDate: body.leaveDate ? new Date(body.leaveDate) : null }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
    },
  })

  return NextResponse.json({ success: true, data: personnel })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  await prisma.payrollPersonnel.update({ where: { id }, data: { isActive: false } })
  return NextResponse.json({ success: true })
}
```

**دستورات:**
```bash
mkdir -p "app/api/payroll-personnel/[id]"
cat > "app/api/payroll-personnel/[id]/route.ts" << 'EOF'
[کد بالا]
EOF
```

**کامیت:**
```bash
git add "app/api/payroll-personnel/[id]/"
git commit -m "feat(payroll): add payroll-personnel get/update/deactivate API"
```

---

## خلاصه بخش 2+3

✅ API پیمان‌ها: GET (لیست)، POST (ایجاد)، PATCH (ویرایش)، DELETE (غیرفعال)  
✅ API پرسنل: GET (لیست + جستجو + صفحه‌بندی)، POST (ایجاد)، PATCH، DELETE  
✅ Authorization با Role های واقعی schema  
✅ params با `await` گرفته می‌شود (Next.js 15+)  
⏭️ بخش بعدی: فایل `PHASE_05_03.md` — API آپلود فیش و OTP
