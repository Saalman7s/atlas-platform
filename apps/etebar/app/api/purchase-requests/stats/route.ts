import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const where = organizationId ? { organizationId } : {}

  const [total, pending, termsSet, personnelConfirmed, delivered, completed, rejected] = await Promise.all([
    db.purchaseRequest.count({ where }),
    db.purchaseRequest.count({ where: { ...where, status: 'PENDING' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'TERMS_SET' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'PERSONNEL_CONFIRMED' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'DELIVERED' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'COMPLETED' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'REJECTED' } }),
  ])

  return NextResponse.json({
    success: true,
    data: { total, pending, termsSet, personnelConfirmed, delivered, completed, rejected },
  })
}
