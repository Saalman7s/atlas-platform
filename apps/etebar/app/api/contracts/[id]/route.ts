import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { updateContractSchema } from '@/lib/validations/contract'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

function serialize(item: Record<string, unknown> & { fixedFee: any; variableRate: any; advertisingFee: any; maxMonthlyCredit: any }) {
  return {
    ...item,
    fixedFee: toDecimalString(item.fixedFee),
    variableRate: toDecimalString(item.variableRate),
    advertisingFee: toDecimalString(item.advertisingFee),
    maxMonthlyCredit: toDecimalString(item.maxMonthlyCredit),
  }
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.contract.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: { supplier: true },
  })
  if (!item) return jsonError('قرارداد یافت نشد', 404)
  return NextResponse.json({ success: true, data: serialize(item) })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = updateContractSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.contract.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('قرارداد یافت نشد', 404)

  const updated = await db.contract.update({
    where: { id },
    data: {
      ...parsed.data,
      startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : undefined,
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : undefined,
    },
  })

  return NextResponse.json({ success: true, data: serialize(updated) })
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.contract.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('قرارداد یافت نشد', 404)
  await db.contract.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
