import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const items = await db.contract.findMany({
    where: { ...(organizationId ? { organizationId } : {}), status: 'ACTIVE' },
    include: { supplier: { select: { name: true, code: true } } },
    orderBy: { endDate: 'asc' },
  })

  return NextResponse.json({
    success: true,
    data: items.map((item) => ({
      id: item.id,
      contractNumber: item.contractNumber,
      title: item.title,
      type: item.type,
      supplier: item.supplier,
      fixedFee: toDecimalString(item.fixedFee),
      variableRate: toDecimalString(item.variableRate),
      advertisingFee: toDecimalString(item.advertisingFee),
      maxMonthlyCredit: toDecimalString(item.maxMonthlyCredit),
      startDate: item.startDate.toISOString(),
      endDate: item.endDate.toISOString(),
    })),
  })
}
