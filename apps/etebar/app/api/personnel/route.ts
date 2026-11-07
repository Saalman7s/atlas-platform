import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { personnelFormSchema } from '@/lib/validations/personnel'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { buildPersonFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { PersonnelStatus, EmploymentType } from '@/lib/db'
import { attendanceFilterWhere, rosterFilterWhere } from '@/lib/personnel/roster-display'
import { identityFilterWhere } from '@/lib/personnel/identity-display'
import { getIdentityStatus, type IdentitySnapshotPersonnel } from '@/lib/identity/status'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

function serializePersonnel(item: {
  monthlyLimit: { toString(): string }
  currentDebt: { toString(): string }
  creditRequests?: { status: string; monthlyLimit: { toString(): string } }[]
} & Record<string, unknown>): Record<string, unknown> {
  // آخرین CreditRequest (بر اساس ترتیب createdAt desc)
  const latestCredit = item.creditRequests?.[0] ?? null
  const creditStatus = latestCredit?.status ?? null
  // monthlyLimit از APPROVED می‌آید (اگر APPROVED باشد) وگرنه از Personnel
  const monthlyLimit = latestCredit?.status === 'APPROVED'
    ? toDecimalString(latestCredit.monthlyLimit)
    : toDecimalString(item.monthlyLimit)
  const { creditRequests: _cr, ...rest } = item
  return {
    ...rest,
    monthlyLimit,
    currentDebt: toDecimalString(item.currentDebt),
    creditStatus,
    identityStatus: getIdentityStatus(item as unknown as IdentitySnapshotPersonnel),
  }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  // کارت ETB-M5 (API_AUTHZ_PERSONNEL) — این لیست کد ملی/موبایل همه‌ی پرسنل را برمی‌گرداند؛ فقط مدیریت
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const search = req.nextUrl.searchParams.get('search') ?? ''
  const page = parseInt(req.nextUrl.searchParams.get('page') ?? '1')
  const limit = parseInt(req.nextUrl.searchParams.get('limit') ?? '20')
  const status = req.nextUrl.searchParams.get('status') ?? ''
  const department = req.nextUrl.searchParams.get('department') ?? ''
  const employmentType = req.nextUrl.searchParams.get('employmentType') ?? ''
  const roster = req.nextUrl.searchParams.get('roster')
  const attendance = req.nextUrl.searchParams.get('attendance')
  const identity = req.nextUrl.searchParams.get('identity')

  const where = {
    ...(organizationId ? { organizationId } : {}),
    deletedAt: null,
    ...(mergeSearchOr(buildPersonFieldsOr(search)) ?? {}),
    ...(status && Object.values(PersonnelStatus).includes(status as PersonnelStatus) ? { status: status as PersonnelStatus } : {}),
    ...(department ? { department: { contains: department, mode: 'insensitive' as const } } : {}),
    ...(employmentType && Object.values(EmploymentType).includes(employmentType as EmploymentType) ? { employmentType: employmentType as EmploymentType } : {}),
    ...rosterFilterWhere(roster),
    ...attendanceFilterWhere(attendance),
    ...identityFilterWhere(identity),
  }

  const [items, total] = await Promise.all([
  db.personnel.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    include: {
      creditRequests: {
        select: { status: true, monthlyLimit: true },
        take: 1,
        orderBy: { createdAt: 'desc' },
      },
    },
  }),
  db.personnel.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items: items.map(serializePersonnel),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}


export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  // کارت ETB-M5 (API_AUTHZ_PERSONNEL) — این route پیش از این بدون چک نقش بود (هر کاربر واردشده
  // می‌توانست پرسنل بسازد) و اگر session سازمان نداشت، بی‌قید به اولین سازمان موجود در دیتابیس
  // می‌افتاد؛ هر دو رفتار حذف شد.
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = personnelFormSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data

  // Validate that createdById user exists if session.user.id is present
  let createdById: string | null = null
  const userExists = await db.user.findUnique({ where: { id: user.id }, select: { id: true } })
  if (userExists) {
    createdById = user.id
  }

  let created
  try {
    created = await db.personnel.create({
      data: {
        organizationId,
        personnelCode: data.personnelCode || null,
        nationalCode: data.nationalCode || null,
        firstName: data.firstName,
        lastName: data.lastName,
        fatherName: data.fatherName || null,
        birthDate: data.birthDate ? new Date(data.birthDate) : null,
        gender: data.gender || null,
        mobile: data.mobile || null,
        phone: data.phone || null,
        email: data.email || null,
        position: data.position || null,
        employmentType: data.employmentType || null,
        employmentDate: data.employmentDate ? new Date(data.employmentDate) : null,
        permanentType: data.permanentType || null,
        employmentStatus: data.employmentStatus || 'ACTIVE',
        workCity: data.workCity || null,
        pxdCode: data.pxdCode || null,
        bankName: data.bankName || null,
        bankAccount: data.bankAccount || null,
        cardNumber: data.cardNumber || null,
        shebaNumber: data.shebaNumber || null,
        address: data.address || null,
        postalCode: data.postalCode || null,
        city: data.city || null,
        province: data.province || null,
        status: data.status || 'ACTIVE',
        // پرسنل ساخته‌شده توسط مدیر = عضو تأییدشده — LISTED برای گیت رُستر، APPROVED برای مقاومت در برابر
        // import بعدی که rosterStatus را به REMOVED بازنویسی می‌کند (registrationApprovalStatus هرگز
        // توسط roster import عوض نمی‌شود). cast لازم است چون @prisma/etebar-client هنوز بازتولید نشده.
        rosterStatus: 'LISTED',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ...({ registrationApprovalStatus: 'APPROVED' } as any),
        createdById,
      },
    })
  } catch (error: unknown) {
    // ETB-M15-03: P2002 → ۴۰۹ با پیام فارسی خوانا (mobile اضافه شد)
    if (error && typeof error === 'object' && 'code' in error && (error as { code: unknown }).code === 'P2002') {
      const target = (error as { meta?: { target?: unknown } }).meta?.target
      const fields = Array.isArray(target) ? target : typeof target === 'string' ? [target] : []
      if (fields.some((f) => String(f).includes('mobile'))) return jsonError('این شماره موبایل برای فرد دیگری در همین سازمان ثبت شده', 409)
      if (fields.some((f) => String(f).includes('nationalCode'))) return jsonError('این کد ملی برای فرد دیگری در همین سازمان ثبت شده', 409)
      if (fields.some((f) => String(f).includes('personnelCode'))) return jsonError('این کد پرسنلی برای فرد دیگری در همین سازمان ثبت شده', 409)
      return jsonError('اطلاعات تکراری است', 409)
    }
    // Handle foreign key constraint violation
    if (error && typeof error === 'object' && 'code' in error && (error as { code: unknown }).code === 'P2003') {
      const field = (error as { meta?: { field_name?: unknown } }).meta?.field_name
      if (field === 'organizationId') return jsonError('سازمان معتبر نیست', 400)
      if (field === 'organizationalUnitId') return jsonError('واحد سازمانی معتبر نیست', 400)
      return jsonError('خطا در ارتباط با داده‌های مرتبط', 400)
    }
    console.error('Error creating personnel:', error)
    return jsonError('خطا در ایجاد پرسنل', 500)
  }

  return NextResponse.json({ success: true, data: serializePersonnel(created) }, { status: 201 })
}
