import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const schema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'PAID', 'PENDING']),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)
  const { id } = await params
  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError('داده نامعتبر', 422)

  const item = await db.expense.findFirst({ where: { id, ...(organizationId ? { organizationId } : {}) } })
  if (!item) return jsonError('هزینه یافت نشد', 404)

  const updated = await db.expense.update({
    where: { id },
    data: {
      status: parsed.data.status,
      approvedById: parsed.data.status === 'APPROVED' || parsed.data.status === 'PAID' ? user.id : null,
      approvedAt: parsed.data.status === 'APPROVED' || parsed.data.status === 'PAID' ? new Date() : null,
    },
  })

  return NextResponse.json({ success: true, data: { ...updated, amount: toDecimalString(updated.amount) } })
}
