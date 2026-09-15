import { NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { previewIdentityBatch } from '@/lib/shares/identity-batch'

/** POST /api/shares/identity-batch — ساخت دستهٔ استعلام جدید (SHAREHOLDER_REGISTER.md §۵.۴) */
export async function POST() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('لطفاً ابتدا سازمان فعال را انتخاب کنید', 400)

  const existingRunning = await db.identityBatch.findFirst({ where: { organizationId, status: 'RUNNING' } })
  if (existingRunning) return jsonError('یک استعلام دسته‌ای دیگر در حال اجراست', 409)

  const preview = await previewIdentityBatch(organizationId)
  const total = preview.alreadyVerified === preview.candidates ? 0 : preview.candidates - preview.alreadyVerified

  const batch = await db.identityBatch.create({
    data: { organizationId, createdById: user.id, status: total > 0 ? 'RUNNING' : 'DONE', total, finishedAt: total > 0 ? null : new Date() },
  })

  return NextResponse.json({ success: true, data: { id: batch.id, status: batch.status, total: batch.total } })
}
