import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const where = organizationId ? { organizationId } : {}

  const [total, pending, approved, rejected] = await Promise.all([
    db.purchaseRequest.count({ where }),
    db.purchaseRequest.count({ where: { ...where, status: 'PENDING' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'COMPLETED' } }),
    db.purchaseRequest.count({ where: { ...where, status: 'REJECTED' } }),
  ])

  return NextResponse.json({ success: true, data: { total, pending, approved, rejected } })
}
