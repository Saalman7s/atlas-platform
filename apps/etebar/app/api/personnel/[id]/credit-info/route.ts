import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { getCreditSummary } from '@/lib/utils/credit-calc'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

/**
 * GET /api/personnel/:id/credit-info
 * دریافت اطلاعات اعتبار پرسنل (اعتبار کلی، باقیمانده، اقساط فعال) — فقط مدیریت
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireSession()
    if (!user) return jsonError('دسترسی غیرمجاز', 401)
    if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)

    const { id: personnelId } = await params
    const organizationId = getOrgFilter(user)
    // کارت ETB-M5 — قبلاً نه چک نقش و نه فیلتر سازمان داشت (و `params` بدون await، که زیر
    // Next.js ۱۶ همیشه undefined می‌داد — هم‌راستا با سایر route های personnel/[id]/* اصلاح شد)
    const personnel = await db.personnel.findFirst({
      where: { id: personnelId, ...(organizationId ? { organizationId } : {}), deletedAt: null },
      select: { id: true },
    })
    if (!personnel) return jsonError('پرسنل یافت نشد', 404)

    const creditInfo = await getCreditSummary(personnelId)

    return NextResponse.json(creditInfo)
  } catch (error) {
    console.error('Error fetching credit info:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'خطا در دریافت اطلاعات اعتبار' },
      { status: 500 }
    )
  }
}
