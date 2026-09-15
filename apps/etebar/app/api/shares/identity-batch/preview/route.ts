import { NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { previewIdentityBatch } from '@/lib/shares/identity-batch'

/** POST /api/shares/identity-batch/preview — پیش‌نمایش استعلام دسته‌ای (SHAREHOLDER_REGISTER.md §۵.۴) */
export async function POST() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('لطفاً ابتدا سازمان فعال را انتخاب کنید', 400)

  const preview = await previewIdentityBatch(organizationId)
  return NextResponse.json({ success: true, data: preview })
}
