import { NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'

/**
 * GET /api/shares/identity-batch/current — دستهٔ در حال اجرای این سازمان (اگر باشد)، برای ادامهٔ
 * خودکار «استعلام دسته‌ای» بعد از باز کردن دوباره صفحه (SHAREHOLDER_REGISTER.md §۵.۴).
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('لطفاً ابتدا سازمان فعال را انتخاب کنید', 400)

  const batch = await db.identityBatch.findFirst({
    where: { organizationId, status: 'RUNNING' },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({
    success: true,
    data: batch
      ? { id: batch.id, status: batch.status, total: batch.total, processed: batch.processed, verified: batch.verified, failed: batch.failed, providerCalls: batch.providerCalls }
      : null,
  })
}
