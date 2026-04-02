import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

const patchSchema = z.object({
  status: z.enum(['PAID', 'PARTIAL', 'OVERDUE', 'CANCELLED']),
  paidAmount: z.number().min(0).optional(),
  paidDate: z.string().optional(),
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

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.installment.findFirst({
    where: { id, ...(organizationId ? { organizationId } : {}) },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true } },
      supplier: { select: { id: true, name: true, code: true } },
    },
  })
  if (!item) return jsonError('قسط یافت نشد', 404)
  return NextResponse.json({ success: true, data: serialize(item) })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = patchSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.installment.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('قسط یافت نشد', 404)

  const updated = await db.installment.update({
    where: { id },
    data: {
      status: parsed.data.status,
      paidAmount: parsed.data.paidAmount,
      paidDate: parsed.data.paidDate ? new Date(parsed.data.paidDate) : parsed.data.status === 'PAID' ? new Date() : undefined,
    },
  })

  return NextResponse.json({ success: true, data: serialize(updated) })
}
