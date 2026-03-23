import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { creditFormSchema } from '@/lib/validations/credit'
import { jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

function serialize(item: Record<string, unknown> & { currentDebt: any; monthlyLimit: any }) {
  return { ...item, currentDebt: toDecimalString(item.currentDebt), monthlyLimit: toDecimalString(item.monthlyLimit) }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const status = req.nextUrl.searchParams.get('status') ?? undefined
  const items = await db.creditRequest.findMany({
    where: { organizationId, ...(status ? { status: status as any } : {}) },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true } },
      supplier: { select: { id: true, name: true, code: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ success: true, data: items.map(serialize) })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = creditFormSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const created = await db.creditRequest.create({
    data: {
      organizationId,
      personnelId: data.personnelId,
      supplierId: data.supplierId,
      currentDebt: data.currentDebt,
      remainingInst: data.remainingInst,
      monthlyLimit: data.monthlyLimit,
      reviewNote: data.reviewNote || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
}
