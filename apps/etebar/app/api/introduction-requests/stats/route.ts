import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const where = organizationId ? { organizationId } : {}

  const [total, pending, approved, rejected] = await Promise.all([
    db.introductionRequest.count({ where }),
    db.introductionRequest.count({ where: { ...where, status: 'PENDING' } }),
    db.introductionRequest.count({ where: { ...where, status: 'APPROVED' } }),
    db.introductionRequest.count({ where: { ...where, status: 'REJECTED' } }),
  ])

  return NextResponse.json({ success: true, data: { total, pending, approved, rejected } })
}
