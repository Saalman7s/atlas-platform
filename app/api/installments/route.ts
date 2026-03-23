import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

const createSchema = z.object({
  personnelId: z.string().min(1),
  supplierId: z.string().min(1),
  introductionId: z.string().optional(),
  invoiceNumber: z.string().min(1),
  invoiceDate: z.string().min(1),
  totalAmount: z.number().min(1),
  downPayment: z.number().min(0).default(0),
  remainingAmount: z.number().min(0),
  installmentCount: z.number().int().min(1),
  installmentValue: z.number().min(1),
  currentMonth: z.number().int().min(1).default(1),
  pxdCode: z.string().min(1),
  description: z.string().optional().or(z.literal('')),
})

function serialize(item: any) {
  return {
    ...item,
    totalAmount: toDecimalString(item.totalAmount),
    downPayment: toDecimalString(item.downPayment),
    remainingAmount: toDecimalString(item.remainingAmount),
    installmentValue: toDecimalString(item.installmentValue),
    paidAmount: toDecimalString(item.paidAmount),
  }
}

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const items = await db.installment.findMany({
    where: { organizationId },
    include: { personnel: true, supplier: true, introduction: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ success: true, data: items.map(serialize) })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = createSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const created = await db.installment.create({
    data: {
      organizationId,
      ...parsed.data,
      invoiceDate: new Date(parsed.data.invoiceDate),
      description: parsed.data.description || null,
      createdById: user.id,
    },
  })
  return NextResponse.json({ success: true, data: serialize(created) }, { status: 201 })
}
