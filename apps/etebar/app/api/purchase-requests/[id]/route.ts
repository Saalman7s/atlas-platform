import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { getCreditSummary } from '@/lib/utils/credit-calc'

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
      introduction: { 
        select: { 
          id: true, 
          introNumber: true, 
          status: true, 
          expiryDate: true, 
          issueDate: true,
          monthlyLimit: true,
        } 
      },
      createdBy: { select: { id: true, name: true } },
      termsSetBy: { select: { id: true, name: true } },
      completedBy: { select: { id: true, name: true } },
      rejectedBy: { select: { id: true, name: true } },
    },
  })
  if (!item) return jsonError('درخواست یافت نشد', 404)

  // محاسبه اطلاعات اعتبار پرسنل
  const creditInfo = await getCreditSummary(item.personnelId)

  return NextResponse.json({
    success: true,
    data: {
      ...item,
      totalAmount: item.totalAmount?.toString() ?? null,
      downPayment: item.downPayment?.toString() ?? null,
      installmentValue: item.installmentValue?.toString() ?? null,
      monthAmount: item.monthAmount?.toString() ?? null,
      serviceFee: item.serviceFee?.toString() ?? null,
      introduction: item.introduction ? {
        ...item.introduction,
        monthlyLimit: item.introduction.monthlyLimit.toString(),
      } : null,
      creditInfo,
    },
  })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)
  const { id } = await params

  const item = await db.purchaseRequest.findUnique({ where: { id } })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (!['PENDING', 'REJECTED'].includes(item.status)) {
    return jsonError('فقط درخواست‌های در انتظار یا رد شده قابل حذف هستند', 400)
  }

  await db.purchaseRequest.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
