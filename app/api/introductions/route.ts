import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

const schema = z.object({
  creditRequestId: z.string().min(1),
  contractId: z.string().optional(),
  introNumber: z.string().min(1),
  monthlyLimit: z.number().min(1),
  expiryDate: z.string().min(1),
  note: z.string().optional().or(z.literal('')),
})

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const items = await db.introduction.findMany({
    where: { organizationId },
    include: { personnel: true, supplier: true, creditRequest: true },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({
    success: true,
    data: items.map((item) => ({
      ...item,
      monthlyLimit: toDecimalString(item.monthlyLimit),
      usedAmount: toDecimalString(item.usedAmount),
    })),
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const request = await db.creditRequest.findFirst({
    where: { id: parsed.data.creditRequestId, organizationId, status: 'APPROVED' },
  })
  if (!request) return jsonError('درخواست اعتبار معتبر نیست', 404)

  const created = await db.introduction.create({
    data: {
      organizationId,
      personnelId: request.personnelId,
      supplierId: request.supplierId,
      contractId: parsed.data.contractId || null,
      creditRequestId: parsed.data.creditRequestId,
      introNumber: parsed.data.introNumber,
      monthlyLimit: parsed.data.monthlyLimit,
      expiryDate: new Date(parsed.data.expiryDate),
      note: parsed.data.note || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({
    success: true,
    data: { ...created, monthlyLimit: toDecimalString(created.monthlyLimit), usedAmount: toDecimalString(created.usedAmount) },
  }, { status: 201 })
}
