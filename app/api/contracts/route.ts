import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createContractSchema } from '@/lib/validations/contract'
import { jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

function serialize(item: Record<string, unknown> & { fixedFee: any; variableRate: any; advertisingFee: any; maxMonthlyCredit: any }) {
  return {
    ...item,
    fixedFee: toDecimalString(item.fixedFee),
    variableRate: toDecimalString(item.variableRate),
    advertisingFee: toDecimalString(item.advertisingFee),
    maxMonthlyCredit: toDecimalString(item.maxMonthlyCredit),
  }
}

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const items = await db.contract.findMany({
    where: { organizationId },
    include: { supplier: { select: { id: true, name: true, code: true } } },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ success: true, data: items.map(serialize) })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = createContractSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const created = await db.contract.create({
    data: {
      organizationId,
      supplierId: data.supplierId,
      contractNumber: data.contractNumber,
      title: data.title,
      type: data.type,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      fixedFee: data.fixedFee,
      variableRate: data.variableRate,
      advertisingFee: data.advertisingFee,
      maxMonthlyCredit: data.maxMonthlyCredit,
      description: data.description || null,
      terms: data.terms || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
}
