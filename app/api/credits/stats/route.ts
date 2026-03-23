import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const [total, pending, review, approved, rejected] = await Promise.all([
    db.creditRequest.count({ where: { ...(organizationId ? { organizationId } : {}) } }),
    db.creditRequest.count({ where: { ...(organizationId ? { organizationId } : {}), status: 'PENDING' } }),
    db.creditRequest.count({ where: { ...(organizationId ? { organizationId } : {}), status: 'FINANCIAL_REVIEW' } }),
    db.creditRequest.count({ where: { ...(organizationId ? { organizationId } : {}), status: 'APPROVED' } }),
    db.creditRequest.count({ where: { ...(organizationId ? { organizationId } : {}), status: 'REJECTED' } }),
  ])

  return NextResponse.json({ success: true, data: { total, pending, review, approved, rejected } })
}
