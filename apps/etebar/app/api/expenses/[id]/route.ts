import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params
  // کارت ETB-M5 — قبلاً بدون چک نقش *و* بدون محدودسازی سازمان بود (هر هزینه‌ی هر سازمانی با شناسه قابل دیدن بود)
  const item = await db.expense.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) }, include: { supplier: true, contract: true } })
  if (!item) return jsonError('هزینه یافت نشد', 404)
  return NextResponse.json({ success: true, data: { ...item, amount: toDecimalString(item.amount) } })
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params
  const item = await db.expense.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('هزینه یافت نشد', 404)
  await db.expense.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
