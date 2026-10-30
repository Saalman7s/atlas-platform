import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { creditFormSchema, creditRequestSchema } from '@/lib/validations/credit'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { buildPersonRelationOr, mergeSearchOr } from '@/lib/search/prisma-search'
import type { AtlasRole } from '@atlas/auth'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

function serialize(item: Record<string, unknown> & { currentDebt: any; monthlyLimit: any; requestedAmount?: any }) {
  return {
    ...item,
    currentDebt: toDecimalString(item.currentDebt),
    monthlyLimit: toDecimalString(item.monthlyLimit),
    requestedAmount: item.requestedAmount != null ? toDecimalString(item.requestedAmount) : null,
  }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  // فهرست کامل اعتبارات مدیریتی است — پرسنل درخواست خودش را با POST می‌سازد، نه این‌جا می‌بیند
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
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
    ...(mergeSearchOr(buildPersonRelationOr(search)) ?? {}),
  }

  const [items, total] = await Promise.all([
    db.creditRequest.findMany({
      where,
      include: {
        personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true, organizationalUnitId: true } },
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
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  // POST دوحالتی است: مدیریت فرم کامل می‌سازد، PERSONNEL فقط درخواست خودش را — محدودیت نقش
  // پایین‌تر بر اساس isFullAccess اعمال می‌شود، نه این‌جا

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنه درخواست نامعتبر است', 400) }

  const isFullAccess = FULL_ACCESS_ROLES.includes(user.role as AtlasRole)

  // ── نقش‌های مدیریتی: فرم کامل ──────────────────────────────
  if (isFullAccess) {
    const parsed = creditFormSchema.safeParse(body)
    if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
    const data = parsed.data

    // organizationId: از session یا از Personnel انتخاب‌شده (SUPER_ADMIN بدون org در session)
    let organizationId: string | null = user.organizationId ?? null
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
          currentDebt: data.currentDebt,
          remainingInst: data.remainingInst,
          monthlyLimit: data.monthlyLimit,
          reviewNote: data.reviewNote || null,
          createdById: user.id,
        },
      })
      return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
    } catch (err) {
      console.error('[POST /api/credits] admin create:', err)
      if ((err as any)?.code === 'P2003') return jsonError('نشست شما منقضی شده — لطفاً خارج شده و دوباره وارد شوید', 401)
      return jsonError('خطا در ثبت اعتبار — لطفاً دوباره تلاش کنید', 500)
    }
  }

  // ── کاربر عادی (PERSONNEL): فقط یادداشت، personnelId از phone/email ──
  const parsed = creditRequestSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  // پیدا کردن Personnel متناظر با این User (از طریق mobile = user.phone)
  const personnel = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
    select: { id: true, organizationId: true },
  })
  if (!personnel) return jsonError('رکورد پرسنلی برای حساب شما یافت نشد — با مدیریت تماس بگیرید', 404)

  try {
    const requestedAmount = (parsed.data as z.infer<typeof creditRequestSchema>).requestedAmount
    const created = await db.creditRequest.create({
      data: {
        organizationId: personnel.organizationId,
        personnelId: personnel.id,
        currentDebt: 0,
        remainingInst: 0,
        // مبلغ درخواستی پرسنل به‌عنوان مقدار اولیه‌ی سقف ماهانه — مالی می‌تواند افزایش/کاهش دهد
        monthlyLimit: requestedAmount && requestedAmount > 0 ? requestedAmount : 1,
        requestedAmount: requestedAmount && requestedAmount > 0 ? requestedAmount : null,
        reviewNote: (parsed.data as any).reviewNote || null,
        createdById: user.id,
      },
    })
    return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/credits] personnel request:', err)
    return jsonError('خطا در ثبت درخواست — لطفاً دوباره تلاش کنید', 500)
  }
}
