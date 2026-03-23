import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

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

  const organizationId = requireOrganizationId(user)
  const { id } = await params

  const supplier = await db.supplier.findFirst({ where: { id, organizationId: organizationId ?? undefined } })
  if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)

  return NextResponse.json({
    success: true,
    data: { ...supplier, commissionRate: toDecimalString(supplier.commissionRate) },
  })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  const { id } = await params

  const parsed = updateSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const supplier = await db.supplier.findFirst({ where: { id, organizationId: organizationId ?? undefined } })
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
  const organizationId = requireOrganizationId(user)
  const { id } = await params

  const supplier = await db.supplier.findFirst({ where: { id, organizationId: organizationId ?? undefined } })
  if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)

  await db.supplier.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
