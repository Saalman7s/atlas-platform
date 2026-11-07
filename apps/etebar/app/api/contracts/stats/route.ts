import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const [total, active, facilitation, advertising] = await Promise.all([
    db.contract.count({ where: { ...(organizationId ? { organizationId } : {}) } }),
    db.contract.count({ where: { ...(organizationId ? { organizationId } : {}), status: 'ACTIVE' } }),
    db.contract.count({ where: { ...(organizationId ? { organizationId } : {}), type: 'FACILITATION' } }),
    db.contract.count({ where: { ...(organizationId ? { organizationId } : {}), type: 'ADVERTISING' } }),
  ])

  return NextResponse.json({ success: true, data: { total, active, facilitation, advertising } })
}
