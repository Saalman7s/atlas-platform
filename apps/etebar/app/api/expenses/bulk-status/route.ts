import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { EXPENSE_STATUS_TRANSITIONS } from '@/lib/constants/expense'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const bulkStatusSchema = z.object({
  ids: z.array(z.string()).min(1),
  status: z.enum(['APPROVED', 'REJECTED', 'PAID', 'PENDING']),
})

export async function PATCH(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const parsed = bulkStatusSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
  const { ids, status } = parsed.data

  const items = await db.expense.findMany({
    where: { id: { in: ids }, ...(organizationId ? { organizationId } : {}) },
    select: { id: true, status: true },
  })

  // فقط مواردی که transition مجاز است اجرا می‌شوند — بقیه skip می‌شوند (نه خطا)
  const eligibleIds = items
    .filter((item) => (EXPENSE_STATUS_TRANSITIONS[item.status] ?? []).includes(status))
    .map((item) => item.id)

  if (eligibleIds.length > 0) {
    await db.expense.updateMany({
      where: { id: { in: eligibleIds } },
      data: {
        status,
        approvedById: status === 'APPROVED' || status === 'PAID' ? user.id : null,
        approvedAt: status === 'APPROVED' || status === 'PAID' ? new Date() : null,
      },
    })
  }

  return NextResponse.json({
    success: true,
    data: { updated: eligibleIds.length, skipped: ids.length - eligibleIds.length },
  })
}
