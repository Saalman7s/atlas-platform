import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { introductionRequestReviewSchema } from '@/lib/validations/introduction-request'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  const { id } = await params
  const organizationId = getOrgFilter(user)

  const item = await db.purchaseRequest.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true, organizationalUnitId: true } },
      supplier: { select: { id: true, name: true, code: true } },
      createdBy: { select: { id: true, name: true } },
      termsSetBy: { select: { id: true, name: true } },
      completedBy: { select: { id: true, name: true } },
      rejectedBy: { select: { id: true, name: true } },
    },
  })
  if (!item) return jsonError('درخواست یافت نشد', 404)

  return NextResponse.json({
    success: true,
    data: item,
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)
  const { id } = await params

  const parsed = introductionRequestReviewSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.purchaseRequest.findUnique({ where: { id } })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (['COMPLETED', 'REJECTED', 'CANCELLED'].includes(item.status)) return jsonError('وضعیت فعلی قابل تغییر نیست', 400)

  const updated = await db.purchaseRequest.update({
    where: { id },
    data: {
      status: parsed.data.status as any,
      rejectionNote: parsed.data.rejectionNote || null,
    },
  })
  return NextResponse.json({ success: true, data: updated })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)
  const { id } = await params

  const item = await db.purchaseRequest.findUnique({ where: { id } })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (!['PENDING', 'REJECTED', 'CANCELLED'].includes(item.status)) {
    return jsonError('فقط درخواست‌های در انتظار، رد شده یا لغو شده قابل حذف هستند', 400)
  }

  await db.purchaseRequest.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
