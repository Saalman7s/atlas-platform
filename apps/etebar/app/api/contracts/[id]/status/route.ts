import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { changeStatusSchema } from '@/lib/validations/contract'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = changeStatusSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.contract.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('قرارداد یافت نشد', 404)

  const updated = await db.contract.update({ where: { id }, data: { status: parsed.data.status } })

  // ثبت سود از advertisingFee هنگام فعال‌سازی قرارداد
  if (parsed.data.status === 'ACTIVE' && item.advertisingFee && Number(item.advertisingFee) > 0) {
    const supplier = await db.supplier.findUnique({
      where: { id: item.supplierId },
      select: { name: true },
    })

    await db.revenue.create({
      data: {
        organizationId: item.organizationId,
        source: 'ADVERTISING_FEE',
        amount: item.advertisingFee,
        description: `هزینه تبلیغات قرارداد ${item.contractNumber}${supplier ? ` با ${supplier.name}` : ''}`,
      },
    })
  }

  return NextResponse.json({ success: true, data: updated })
}
