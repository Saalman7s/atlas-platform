import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { creditFormSchema, creditStatusChangeSchema } from '@/lib/validations/credit'
import { CREDIT_STATUS_TRANSITIONS } from '@/lib/constants/credit'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

function serialize(item: Record<string, unknown> & { currentDebt: any; monthlyLimit: any; requestedAmount?: any }) {
  return {
    ...item,
    currentDebt: toDecimalString(item.currentDebt),
    monthlyLimit: toDecimalString(item.monthlyLimit),
    requestedAmount: item.requestedAmount != null ? toDecimalString(item.requestedAmount) : null,
  }
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.creditRequest.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: { personnel: true },
  })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  return NextResponse.json({ success: true, data: serialize(item) })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = creditFormSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
  const item = await db.creditRequest.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('درخواست یافت نشد', 404)

  const { personnelId, currentDebt, remainingInst, monthlyLimit, reviewNote } = parsed.data
  const updated = await db.creditRequest.update({ where: { id }, data: { personnelId, currentDebt, remainingInst, monthlyLimit, reviewNote: reviewNote || null } })
  return NextResponse.json({ success: true, data: serialize(updated) })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = creditStatusChangeSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.creditRequest.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('درخواست یافت نشد', 404)

  const allowed = CREDIT_STATUS_TRANSITIONS[item.status] ?? []
  if (!allowed.includes(parsed.data.status)) return jsonError('تغییر وضعیت مجاز نیست', 400)

  const updated = await db.creditRequest.update({
    where: { id },
    data: {
      status: parsed.data.status,
      reviewNote: parsed.data.reason || item.reviewNote,
      approvedAt: parsed.data.status === 'APPROVED' ? new Date() : item.approvedAt,
      approvedById: parsed.data.status === 'APPROVED' ? user.id : item.approvedById,
    },
  })
  return NextResponse.json({ success: true, data: serialize(updated) })
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.creditRequest.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  await db.creditRequest.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
