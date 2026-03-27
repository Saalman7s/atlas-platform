import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { PromotionStatus } from '@etebar/database'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const { id } = await params
  const body = await req.json()
  const status = body.status as PromotionStatus
  if (!status) return jsonError('وضعیت مشخص نشده', 422)
  const updated = await db.promotion.update({ where: { id }, data: { status } })
  return NextResponse.json({ success: true, data: updated })
}
