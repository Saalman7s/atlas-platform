import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

const SUPPLIER_ROLES = ['SUPPLIER']
const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const canDeliver = SUPPLIER_ROLES.includes(user.role) || FULL_ACCESS_ROLES.includes(user.role)
  if (!canDeliver) return jsonError('دسترسی غیرمجاز', 403)

  const { id } = await params
  const item = await db.purchaseRequest.findUnique({ where: { id } })
  if (!item) return jsonError('درخواست یافت نشد', 404)
  if (item.status !== 'PERSONNEL_CONFIRMED') {
    return jsonError('ابتدا باید پرسنل خرید را تایید کند', 400)
  }

  const updated = await db.purchaseRequest.update({
    where: { id },
    data: {
      status: 'DELIVERED',
      deliveredAt: new Date(),
      deliveredById: user.id,
    },
  })
  return NextResponse.json({ success: true, data: updated })
}
