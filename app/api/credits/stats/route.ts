import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const [total, pending, review, approved, rejected] = await Promise.all([
    db.creditRequest.count({ where: { organizationId } }),
    db.creditRequest.count({ where: { organizationId, status: 'PENDING' } }),
    db.creditRequest.count({ where: { organizationId, status: 'FINANCIAL_REVIEW' } }),
    db.creditRequest.count({ where: { organizationId, status: 'APPROVED' } }),
    db.creditRequest.count({ where: { organizationId, status: 'REJECTED' } }),
  ])

  return NextResponse.json({ success: true, data: { total, pending, review, approved, rejected } })
}
