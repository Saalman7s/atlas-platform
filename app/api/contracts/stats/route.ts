import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const [total, active, facilitation, advertising] = await Promise.all([
    db.contract.count({ where: { organizationId } }),
    db.contract.count({ where: { organizationId, status: 'ACTIVE' } }),
    db.contract.count({ where: { organizationId, type: 'FACILITATION' } }),
    db.contract.count({ where: { organizationId, type: 'ADVERTISING' } }),
  ])

  return NextResponse.json({ success: true, data: { total, active, facilitation, advertising } })
}
