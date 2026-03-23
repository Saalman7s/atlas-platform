import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const [total, active, facilitation, advertising] = await Promise.all([
    db.contract.count({ where: { ...(organizationId ? { organizationId } : {}) } }),
    db.contract.count({ where: { ...(organizationId ? { organizationId } : {}), status: 'ACTIVE' } }),
    db.contract.count({ where: { ...(organizationId ? { organizationId } : {}), type: 'FACILITATION' } }),
    db.contract.count({ where: { ...(organizationId ? { organizationId } : {}), type: 'ADVERTISING' } }),
  ])

  return NextResponse.json({ success: true, data: { total, active, facilitation, advertising } })
}
