import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { sendShareholderReminderSMS } from '@/lib/shares/remind-sms'

/**
 * POST /api/personnel/[id]/identity/remind-sms — پیامک یادآوری تب «نیازمند اصلاح»
 * (SHAREHOLDER_REGISTER.md §۵.۲)، دکمهٔ اختیاری مدیر؛ نیاز به قالب SMS.ir.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = getOrgFilter(user)
  const { id } = await params
  const personnel = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!personnel) return jsonError('پرسنل یافت نشد', 404)
  if (!personnel.mobile) return jsonError('این پرسنل شمارهٔ موبایل ثبت‌شده ندارد', 400)

  const result = await sendShareholderReminderSMS(personnel.mobile)
  if (!result.success) return jsonError(result.error ?? 'ارسال پیامک ناموفق بود', 502)

  return NextResponse.json({ success: true })
}
