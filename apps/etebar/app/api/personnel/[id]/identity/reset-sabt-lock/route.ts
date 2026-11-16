import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { getSabtAhvalLockStatus, resetSabtAhvalLock } from '@/lib/identity/sabt-ahval-lock'

/**
 * POST /api/personnel/[id]/identity/reset-sabt-lock — دکمهٔ «ریست شمارنده» پنل مدیر (ETB-M24،
 * IDENTITY_VERIFICATION.md §۷.۷). همان گیت نقش کارت «احراز هویت» (`IDENTITY_ADMIN_ROLES`).
 *
 * رکورد `IdentityCheck` حذف/ویرایش نمی‌شود (ممیزی دائمی دست‌نخورده می‌ماند) — فقط یک ردیف
 * `ActivityLog` با `action: SABT_AHVAL_LOCK_RESET_ACTION` نوشته می‌شود؛ شمارش بعدی فقط ردیف‌های
 * **بعد از آخرین ریست** را می‌بیند (`sabt-ahval-lock.ts`).
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = getOrgFilter(user)
  const { id } = await params
  const personnel = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!personnel) return jsonError('پرسنل یافت نشد', 404)
  if (!personnel.nationalCode) return jsonError('این پرسنل کد ملی ثبت‌شده ندارد', 400)

  await resetSabtAhvalLock({ personnelId: personnel.id, actorUserId: user.id, actorEmail: user.email ?? '' })

  const status = await getSabtAhvalLockStatus({ nationalCode: personnel.nationalCode, personnelId: personnel.id })
  return NextResponse.json({ success: true, data: status })
}
