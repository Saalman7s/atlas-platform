import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const { id } = await params
  const item = await db.expense.findUnique({ where: { id }, include: { supplier: true, contract: true } })
  if (!item) return jsonError('هزینه یافت نشد', 404)
  return NextResponse.json({ success: true, data: { ...item, amount: toDecimalString(item.amount) } })
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const { id } = await params
  await db.expense.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
