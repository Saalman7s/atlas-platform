// GET /api/shifts — فهرست شیفت‌ها (ADMIN می‌بیند همه، OPERATOR فقط خودش)
// POST /api/shifts — باز کردن شیفت جدید
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '../products/_helpers'

const openShiftSchema = z.object({
  openingCash: z.number().int().min(0, 'موجودی ابتدایی نمی‌تواند منفی باشد'),
})

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = getOrgFilter(user)
  if (user.role !== 'SUPER_ADMIN' && !organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  const sp = req.nextUrl.searchParams
  const page  = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(50, Math.max(1, parseInt(sp.get('limit') ?? '20')))

  const where = {
    ...(organizationId ? { organizationId } : {}),
    // OPERATOR فقط شیفت‌های خودش را می‌بیند
    ...(user.role === 'OPERATOR' ? { openedById: user.id } : {}),
  }

  const [items, total] = await Promise.all([
    db.shift.findMany({
      where,
      include: {
        openedBy: { select: { id: true, name: true } },
        closedBy: { select: { id: true, name: true } },
      },
      orderBy: { openedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.shift.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = user.organizationId ?? null
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = openShiftSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  // قید: حداکثر یک شیفت باز همزمان برای هر اپراتور
  const existing = await db.shift.findFirst({
    where: { openedById: user.id, organizationId, status: 'OPEN' },
  })
  if (existing) return jsonError('شما یک شیفت باز دارید. ابتدا آن را ببندید.', 409)

  const shift = await db.shift.create({
    data: {
      organizationId,
      openedById: user.id,
      openingCash: parsed.data.openingCash,
    },
  })

  return NextResponse.json({ success: true, data: shift }, { status: 201 })
}
