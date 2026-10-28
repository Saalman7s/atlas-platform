import { NextResponse } from 'next/server'
import { getOrgFilter, requireSession } from '@/lib/api-helpers'
import { db } from '@/lib/db'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET() {
  const user = await requireSession()
  if (!user) return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  // کارت ETB-M5 — قبلاً نه چک نقش و نه فیلتر سازمان داشت: جمع هزینه‌ی همه‌ی سازمان‌ها به هر کاربر واردشده برمی‌گشت
  const organizationId = getOrgFilter(user)
  const where = organizationId ? { organizationId } : {}

  const [total, totalAmountAgg, pendingCount, pendingAmountAgg, paidAmountAgg] = await Promise.all([
    db.expense.count({ where }),
    db.expense.aggregate({ where, _sum: { amount: true } }),
    db.expense.count({ where: { ...where, status: 'PENDING' } }),
    db.expense.aggregate({ where: { ...where, status: 'PENDING' }, _sum: { amount: true } }),
    db.expense.aggregate({ where: { ...where, status: 'PAID' }, _sum: { amount: true } }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      total,
      totalAmount: totalAmountAgg._sum.amount?.toString() ?? '0',
      pendingCount,
      pendingAmount: pendingAmountAgg._sum.amount?.toString() ?? '0',
      paidAmount: paidAmountAgg._sum.amount?.toString() ?? '0',
    },
  })
}
