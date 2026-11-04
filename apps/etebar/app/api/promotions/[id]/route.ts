import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { updatePromotionSchema } from '@/lib/validations/promotion'
import { jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { PromotionType, PromotionChannel } from '@/lib/db'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

function serialize(item: any) {
  return { ...item, budget: toDecimalString(item.budget), spentAmount: toDecimalString(item.spentAmount) }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const { id } = await params
  const item = await db.promotion.findUnique({ where: { id }, include: { _count: { select: { expenses: true } }, expenses: { orderBy: { expenseDate: 'desc' }, take: 5 } } })
  if (!item) return jsonError('تبلیغ یافت نشد', 404)
  return NextResponse.json({ success: true, data: serialize(item) })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const { id } = await params
  const parsed = updatePromotionSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const d = parsed.data
  const updated = await db.promotion.update({
    where: { id },
    data: {
      ...(d.title ? { title: d.title } : {}),
      ...(d.code ? { code: d.code } : {}),
      ...(d.type ? { type: d.type as PromotionType } : {}),
      ...(d.channel ? { channel: d.channel as PromotionChannel } : {}),
      ...(d.budget ? { budget: d.budget } : {}),
      ...(d.endDate ? { endDate: new Date(d.endDate) } : {}),
      ...(d.targetAudience !== undefined ? { targetAudience: d.targetAudience || null } : {}),
      ...(d.expectedROI !== undefined ? { expectedROI: d.expectedROI } : {}),
      ...(d.actualROI !== undefined ? { actualROI: d.actualROI } : {}),
      ...(d.description !== undefined ? { description: d.description || null } : {}),
    },
  })
  return NextResponse.json({ success: true, data: serialize(updated) })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const { id } = await params
  await db.promotion.delete({ where: { id } })
  return NextResponse.json({ success: true })
}