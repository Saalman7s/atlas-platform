import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  registrationNo: z.string().optional(),
  nationalId: z.string().optional(),
  ownerName: z.string().optional(),
  category: z.string().min(1).optional(),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
  commissionRate: z.number().min(0).max(100).optional(),
  isActive: z.boolean().optional(),
})

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()

  const organizationId = getOrgFilter(user)
  const { id } = await params

  const supplier = await db.supplier.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)

  // SUPPLIER فقط پروفایل خودش را می‌بیند — نه فروشگاه‌های دیگر همان سازمان
  if (
    !FULL_ACCESS_ROLES.includes(user.role as AtlasRole) &&
    !(user.role === 'SUPPLIER' && user.phone && (supplier.mobile === user.phone || supplier.phone === user.phone))
  ) {
    return jsonError('دسترسی غیرمجاز', 403)
  }

  return NextResponse.json({
    success: true,
    data: { ...supplier, commissionRate: toDecimalString(supplier.commissionRate) },
  })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = updateSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const supplier = await db.supplier.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)

  const updated = await db.supplier.update({ where: { id }, data: parsed.data })
  return NextResponse.json({
    success: true,
    data: { ...updated, commissionRate: toDecimalString(updated.commissionRate) },
  })
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const supplier = await db.supplier.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)

  await db.supplier.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
