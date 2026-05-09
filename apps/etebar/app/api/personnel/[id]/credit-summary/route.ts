import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { getCreditSummary } from '@/lib/utils/credit-calc'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

/**
 * GET /api/personnel/:id/credit-summary
 * دریافت خلاصه اعتبار پرسنل شامل سقف ماهانه و اعتبار باقیمانده
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const { id } = await params

  // بررسی دسترسی
  const hasFullAccess = FULL_ACCESS_ROLES.includes(user.role)
  
  if (!hasFullAccess && user.role === 'PERSONNEL') {
    // پرسنل فقط می‌تواند اطلاعات خودش را ببیند
    const personnelRecord = await db.personnel.findFirst({
      where: {
        id,
        OR: [
          ...(user.phone ? [{ mobile: user.phone }] : []),
          ...(user.email ? [{ email: user.email }] : []),
        ],
        deletedAt: null,
      },
    })
    if (!personnelRecord) {
      return jsonError('دسترسی غیرمجاز', 403)
    }
  }

  try {
    const summary = await getCreditSummary(id)
    
    return NextResponse.json({
      success: true,
      data: {
        personnelId: id,
        personnelName: summary.personnel.name,
        monthlyLimit: summary.monthlyLimit,
        monthlyDeduction: summary.monthlyDeduction,
        availableCredit: summary.availableCredit,
        activeInstallments: summary.activeInstallments,
      },
    })
  } catch (error: any) {
    return jsonError(error.message || 'خطا در دریافت اطلاعات اعتبار', 500)
  }
}
