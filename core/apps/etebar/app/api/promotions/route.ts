import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createPromotionSchema } from '@/lib/validations/promotion'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { PromotionType, PromotionChannel, PromotionStatus } from '@etebar/database'

function serialize(item: any) {
  return { ...item, budget: toDecimalString(item.budget), spentAmount: toDecimalString(item.spentAmount) }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = parseInt(sp.get('page') ?? '1')
  const limit = parseInt(sp.get('limit') ?? '10')
  const search = sp.get('search') ?? ''
  const type = sp.get('type') ?? ''
  const status = sp.get('status') ?? ''
  const channel = sp.get('channel') ?? ''
  const sortBy = sp.get('sortBy') ?? 'createdAt'
  const sortOrder = (sp.get('sortOrder') ?? 'desc') as 'asc' | 'desc'

  const where: any = {
    ...(organizationId ? { organizationId } : {}),
    ...(type ? { type: type as PromotionType } : {}),
    ...(status ? { status: status as PromotionStatus } : {}),
    ...(channel ? { channel: channel as PromotionChannel } : {}),
    ...(search ? { OR: [
      { title: { contains: search, mode: 'insensitive' as const } },
      { code: { contains: search, mode: 'insensitive' as const } },
    ]} : {}),
  }

  const [items, total] = await Promise.all([
    db.promotion.findMany({
      where,
      include: { _count: { select: { expenses: true } } },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.promotion.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: { items: items.map(serialize), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = createPromotionSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const d = parsed.data
  const created = await db.promotion.create({
    data: {
      organizationId,
      code: d.code,
      title: d.title,
      type: d.type as PromotionType,
      channel: d.channel as PromotionChannel,
      budget: d.budget,
      startDate: new Date(d.startDate),
      endDate: new Date(d.endDate),
      targetAudience: d.targetAudience || null,
      expectedROI: d.expectedROI,
      description: d.description || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
}
