import { NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'

/**
 * GET /api/settings/identity-stats — شمارندهٔ استعلام‌های احراز هویت امروز/این ماه، برای
 * تنظیمات سامانه (IDENTITY_VERIFICATION.md §۷.۷). `SKIPPED_RATE_LIMIT` حساب نمی‌شود چون
 * فراخوانی واقعی provider نداشته (بدون هزینه)؛ ردیف‌های `reusedFromId` هم حساب نمی‌شوند —
 * نتیجهٔ قبلی دوباره استفاده شده، فراخوانی پولی جدیدی نبوده («اصلاحات بعد از بازبینی فاز ۴»).
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)

  const organizationId = getOrgFilter(user)
  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const baseWhere = {
    organizationId: organizationId ?? undefined,
    outcome: { not: 'SKIPPED_RATE_LIMIT' as const },
    reusedFromId: null,
  }

  const [today, thisMonth] = await Promise.all([
    db.identityCheck.count({ where: { ...baseWhere, createdAt: { gte: startOfDay } } }),
    db.identityCheck.count({ where: { ...baseWhere, createdAt: { gte: startOfMonth } } }),
  ])

  return NextResponse.json({ success: true, data: { today, thisMonth } })
}
