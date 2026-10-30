import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { getCreditSummary } from '@/lib/utils/credit-calc'

/**
 * GET /api/personnel/me/credit-summary
 * دریافت خلاصه اعتبار پرسنل فعلی (از session)
 */
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (await isCreditLocked(user)) return creditModuleDisabledResponse()

  // پیدا کردن پرسنل از طریق email/phone
  const personnelRecord = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
    select: { id: true },
  })

  if (!personnelRecord) {
    return jsonError('اطلاعات پرسنلی شما یافت نشد', 404)
  }

  try {
    const summary = await getCreditSummary(personnelRecord.id)
    
    return NextResponse.json({
      success: true,
      data: {
        personnelId: personnelRecord.id,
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
