import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { creditFormSchema, creditRequestSchema } from '@/lib/validations/credit'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

function serialize(item: Record<string, unknown> & { currentDebt: any; monthlyLimit: any }) {
  return { ...item, currentDebt: toDecimalString(item.currentDebt), monthlyLimit: toDecimalString(item.monthlyLimit) }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = parseInt(sp.get('page') ?? '1')
  const limit = parseInt(sp.get('limit') ?? '20')
  const status = sp.get('status') ?? ''
  const search = sp.get('search') ?? ''
  const noIntroduction = sp.get('noIntroduction') === 'true'
  const personnelId = sp.get('personnelId') ?? ''

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(status ? { status: status as any } : {}),
    ...(noIntroduction ? { introductions: { none: {} } } : {}),
    ...(personnelId && personnelId !== '__none__' ? { personnelId } : personnelId === '__none__' ? { id: '' } : {}),
    ...(search ? { OR: [
      { personnel: { firstName: { contains: search, mode: 'insensitive' as const } } },
      { personnel: { lastName: { contains: search, mode: 'insensitive' as const } } },
      { personnel: { personnelCode: { contains: search, mode: 'insensitive' as const } } },
      { personnel: { nationalCode: { contains: search, mode: 'insensitive' as const } } },
    ]} : {}),
  }

  const [items, total] = await Promise.all([
    db.creditRequest.findMany({
      where,
      include: {
        personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true, department: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.creditRequest.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items: items.map(serialize),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنه درخواست نامعتبر است', 400) }

  const isFullAccess = FULL_ACCESS_ROLES.includes(user.role)

  // ── تعیین organizationId ───────────────────────────────────
  // برای نقش‌های مدیریتی: از session یا از Personnel
  // برای PERSONNEL: از Personnel خود پرسنل
  let organizationId: string | null = user.organizationId ?? null

  if (isFullAccess) {
    // SUPER_ADMIN ممکن است organizationId در session نداشته باشد؛
    // در این صورت از Personnel انتخاب‌شده می‌گیریم
    if (!organizationId) {
      const reqData = body as { personnelId?: string }
      if (!reqData?.personnelId) return jsonError('پرسنل انتخاب نشده', 422)
      const personnel = await db.personnel.findUnique({
        where: { id: reqData.personnelId },
        select: { organizationId: true },
      })
      if (!personnel) return jsonError('پرسنل یافت نشد', 404)
      organizationId = personnel.organizationId
    }

    // validate فرم کامل
    const parsed = creditFormSchema.safeParse(body)
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

    const data = parsed.data
    try {
      const created = await db.creditRequest.create({
        data: {
          organizationId: organizationId!,
          personnelId: data.personnelId,
          currentDebt: data.currentDebt,
          remainingInst: data.remainingInst,
          monthlyLimit: data.monthlyLimit,
          reviewNote: data.reviewNote || null,
          createdById: user.id,
        },
      })
      return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
    } catch (err) {
      console.error('[POST /api/credits]', err)
      return jsonError('خطا در ثبت اعتبار — لطفاً دوباره تلاش کنید', 500)
    }
  }

  // ── کاربر عادی (PERSONNEL, SUPPLIER, ...) ─────────────────
  // فقط درخواست ثبت می‌کند؛ مقادیر مالی توسط اپراتور پر می‌شود
  const parsed = creditRequestSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data

  // اگه organizationId در session نیست، از Personnel می‌گیریم
  if (!organizationId) {
    const personnel = await db.personnel.findUnique({
      where: { id: data.personnelId },
      select: { organizationId: true },
    })
    if (!personnel) return jsonError('پرسنل یافت نشد', 404)
    organizationId = personnel.organizationId
  }

  try {
    const created = await db.creditRequest.create({
      data: {
        organizationId: organizationId!,
        personnelId: data.personnelId,
        currentDebt: 0,
        remainingInst: 0,
        monthlyLimit: 1, // placeholder — اپراتور بعداً ویرایش می‌کند
        reviewNote: data.reviewNote || null,
        createdById: user.id,
      },
    })
    return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/credits]', err)
    return jsonError('خطا در ثبت درخواست — لطفاً دوباره تلاش کنید', 500)
  }
}
